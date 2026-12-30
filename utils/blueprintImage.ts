import { REMOTE_BASE_URL } from '../constants';
import { fetchResource } from './mirrors';

function imagePath(url: string) {
  if (!url.startsWith(REMOTE_BASE_URL + 'images/')) throw new Error('Invalid image URL');
  return url.slice(REMOTE_BASE_URL.length);
}

async function readImage(response: Response) {
  const blob = await response.blob();
  // Some legacy *_minimap.png files actually contain JPEG data.
  const objectUrl = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function fetchBlueprintImage(url: string, signal: AbortSignal) {
  const kind = url.endsWith('_minimap.png') ? 'thumbnail' : 'image';
  return fetchResource(kind, imagePath(url), readImage, signal);
}

export function downloadBlueprintImage(url: string) {
  return fetchResource('download', imagePath(url), async response => {
    const blob = await readImage(response);
    // The game stores XML after IEND. Re-encoded PNGs can display but cannot be imported.
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const png = [137, 80, 78, 71, 13, 10, 26, 10];
    const end = [0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130];
    let pos = 8;
    const view = new DataView(bytes.buffer);
    while (pos + 12 <= bytes.length && !end.every((b, i) => bytes[pos + i] === b)) {
      pos += 12 + view.getUint32(pos);
    }
    const trailer = new TextDecoder().decode(bytes.subarray(pos + 12)).trim();
    if (!png.every((b, i) => bytes[i] === b) || !/^<XML_DATA>[\s\S]+<\/XML_DATA>$/.test(trailer)) {
      throw new Error('Missing blueprint data');
    }
    return blob;
  });
}
