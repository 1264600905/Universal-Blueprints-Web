import { BlueprintRaw, Language } from '../types';

const builtIns = [
  ['Dormitory', '宿舍'], ['Workshop', '车间', 'Labor'], ['Storage', '储藏室', 'Storeroom'],
  ['Animal Farm', '动物农场'], ['Planting Area', '种植区', 'Plantation'], ['Canteen', '食堂'],
  ['Recreation Area', '娱乐区'], ['Defense Works', '防御工事'], ['Power', '电力'],
  ['Medical', '医疗'], ['Research', '科研'], ['Prison', '牢房'], ['Odyssey DLC', '奥德赛DLC'],
  ['Royalty DLC', '皇权DLC'], ['Ideology DLC', '文化DLC'], ['Biotech DLC', '生物科技DLC'],
  ['Anomaly DLC', '异常DLC'], ['Base Blueprint', '基地蓝图'], ['Other', '其他'],
  ['Starter Building', '开局建筑'], ['Transport', '交通'], ['Nursery', '育儿室'],
  ['Gene Room', '基因室'], ['Deathrest Room', '死眠室'], ['Mechanoid Room', '机械室'],
  ['Beauty', '美观'], ['Practical', '实用'], ['Phased', '分阶段'], ['Anomaly Ritual', '异常仪式'],
  ['Containment Room', '收容室'], ['Hygiene', '卫生'], ['Spaceship', '飞船'],
  ['Room Module', '房间模块'], ['Kitchen', '厨房'], ['Cold Storage', '冷库'], ['Combat Position', '阵地'],
];

const names = new Map<string, string[]>();
const aliases = new Map<string, string>();
const fold = (value: string) => value.replace(/[A-Z]/g, c => c.toLowerCase());
for (const labels of builtIns) {
  const key = labels[0].replaceAll(' ', '');
  names.set(key, labels);
  for (const alias of [...labels, key]) aliases.set(fold(alias), key);
}

const hidden = new Set(['fullexport', 'wholemapexport', 'fullycompatible', 'fully compatible',
  '完全兼容', 'favorite', 'favorites', '已收藏', '收藏']);

export function readTags(raw: BlueprintRaw) {
  const structured = Array.isArray(raw.tag_ids) && raw.tag_ids.every(tag => typeof tag === 'string');
  const invalid = (raw.tag_format_version != null && ![1, 2].includes(raw.tag_format_version))
    || (!structured && (raw.tag_format_version === 2 || raw.tag_ids != null));
  if (invalid) return { tags: [], tagError: true };

  const values = structured ? raw.tag_ids! : [raw.c, ...(raw.t || '').split(/[,，]/)];
  const unique = new Set<string>();
  for (const value of values) {
    const label = value?.trim().normalize('NFC');
    if (!label) continue;
    const id = fold(label);
    if (hidden.has(id) || id.startsWith('__local_')) continue;
    unique.add(aliases.get(id) ?? label);
  }
  return { tags: [...unique], tagError: false };
}

// Use one spelling for each custom tag throughout this index, keeping the author's text.
export function normalizeTagNames(items: {tags: string[]}[]) {
  const labels = new Map<string, string>();
  for (const item of items) {
    item.tags = [...new Set(item.tags.map(tag => {
      const key = fold(tag);
      if (!labels.has(key)) labels.set(key, tag);
      return labels.get(key)!;
    }))];
  }
}

export function displayTag(tag: string, lang: Language) {
  return names.get(tag)?.[lang === 'cn' ? 1 : 0] ?? tag;
}

export const isBuiltIn = (tag: string) => names.has(tag);
