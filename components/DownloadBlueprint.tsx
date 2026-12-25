import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { TRANSLATIONS } from '../constants';
import { BlueprintListItem, Language } from '../types';
import { saveFile } from '../utils/saveFile';

interface Props {
  blueprint: BlueprintListItem;
  lang: Language;
  compact?: boolean;
}

export default function DownloadBlueprint({ blueprint, lang, compact }: Props) {
  const t = TRANSLATIONS[lang];
  const [downloading, setDownloading] = useState(false);

  async function download() {
    setDownloading(true);
    try {
      // Preserve the embedded blueprint data by saving the full PNG byte for byte.
      const response = await fetch(blueprint.imageMain);
      if (!response.ok) throw new Error(response.statusText);
      saveFile(await response.blob(), blueprint.n + '.png');
    } catch {
      window.alert(t.failed);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <button className={compact ? 'save-blueprint icon-button' : 'primary'}
      onClick={download} title={t.download} aria-label={t.download} disabled={downloading}>
      {downloading ? <Loader2 size={17} className="animate-spin" /> : <Download size={17} />}
      {!compact && t.download}
    </button>
  );
}
