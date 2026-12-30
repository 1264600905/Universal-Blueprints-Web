import { BlueprintDetailData, ModInfo } from '../types';

const field = (node: Element, key: string) => node.querySelector(`:scope > ${key}`)?.textContent?.trim() ?? '';

function workshopId(value: string) {
  if (!/^\d+$/.test(value)) return;
  const id = value.replace(/^0+/, '');
  if (id && (id.length < 20 || (id.length === 20 && id <= '18446744073709551615'))) return id;
}

function modList(node: Element | null): ModInfo[] {
  const mods = new Map<string, ModInfo>();
  for (const row of Array.from(node?.children ?? [])) {
    if (row.tagName !== 'mod') continue;
    const packageId = field(row, 'packageId');
    const key = packageId.toLowerCase();
    if (!key || mods.has(key)) continue;
    const order = field(row, 'modorder');
    mods.set(key, {
      packageId, name: field(row, 'name') || packageId,
      order: /^\d+$/.test(order) ? Number(order) : undefined,
      steamWorkshopId: workshopId(field(row, 'steamWorkshopId')),
    });
  }
  return [...mods.values()];
}

export const parseXmlDetail = (xmlString: string): BlueprintDetailData => {
  const doc = new DOMParser().parseFromString(xmlString, 'text/xml');
  if (doc.documentElement.tagName !== 'PrefabDef' || doc.querySelector('parsererror')) throw new Error('XML parsing failed');
  const extra = doc.querySelector('extraInfo');
  const mods = modList(extra?.querySelector(':scope > modPackages') ?? null);
  const order = extra?.querySelector(':scope > modLoadOrder');
  const allMods = order ? modList(order).sort((a, b) =>
    (a.order ?? Infinity) - (b.order ?? Infinity)) : null;
  const byId = new Map(allMods?.map(mod => [mod.packageId.toLowerCase(), mod]));
  for (const mod of mods) {
    const match = byId.get(mod.packageId.toLowerCase());
    if (!match) continue;
    mod.steamWorkshopId ??= match.steamWorkshopId;
    if (mod.name === mod.packageId) mod.name = match.name;
    if (match.name === match.packageId) match.name = mod.name;
  }

  const url = extra?.querySelector(':scope > url');
  const link = url?.textContent?.trim() ?? '';
  return {
    description: extra ? field(extra, 'description') : '',
    mods, allMods,
    referenceUrl: /^https?:\/\//i.test(link) ? link : '',
    referenceUrlName: url?.getAttribute('name') || url?.getAttribute('Name') || link,
  };
};
