import { BlueprintRaw, BlueprintDerived, SortOption, TimeFilterOption, Language } from '../types';

import { readTags } from './tags';

export const getTimeFilterCutoff = (option: TimeFilterOption, now: Date = new Date()): Date | null => {
  const d = new Date(now.getTime());
  switch (option) {
    case 'last7Days': d.setDate(d.getDate() - 7); return d;
    case 'last15Days': d.setDate(d.getDate() - 15); return d;
    case 'last30Days': d.setDate(d.getDate() - 30); return d;
    case 'last3Months': d.setMonth(d.getMonth() - 3); return d;
    case 'last6Months': d.setMonth(d.getMonth() - 6); return d;
    case 'lastYear': d.setFullYear(d.getFullYear() - 1); return d;
    case 'all':
    default:
      return null;
  }
};

export const getLikeRatio = (likes: number, dislikes: number): number => {
  const totalVotes = likes + dislikes;
  if (totalVotes === 0) return 0;
  if (totalVotes < 3) return 0.5;
  return likes / totalVotes;
};

export const calculatePopularityScore = (likes: number, dislikes: number, downloads: number): number => {
  const likeDiff = likes - dislikes;
  const ratioBonus = getLikeRatio(likes, dislikes) * 20;
  const downloadScore = downloads * 0.1;
  return likeDiff + ratioBonus + downloadScore;
};

export const parseBlueprintData = (raw: BlueprintRaw, basePath: string = './'): BlueprintDerived => {
  // Path Logic: blueprints/test_v1.xml -> images/test_v1.png
  // Remove 'blueprints/' prefix and '.xml' suffix
  const cleanPath = raw.p.replace(/^blueprints\//, '').replace(/\.xml$/, '');
  
  const imageMain = `${basePath}images/${cleanPath}.png`;
  const imageMinimap = `${basePath}images/${cleanPath}_minimap.png`;

  // Rating Logic
  const totalVotes = raw.s_l + raw.s_d;
  let rating: number | null = null;
  if (totalVotes > 5) {
    rating = (raw.s_l / totalVotes) * 100;
  }

  const popularityScore = calculatePopularityScore(raw.s_l, raw.s_d, raw.s_dl);

  return {
    ...raw,
    ...readTags(raw),
    m: Array.isArray(raw.m) ? raw.m : [],
    imageMain,
    imageMinimap,
    rating,
    popularityScore,
  };
};

export const sortBlueprints = (blueprints: BlueprintDerived[], sortBy: SortOption): BlueprintDerived[] => {
  return [...blueprints].sort((a, b) => {
    switch (sortBy) {
      case 'newest':
        return new Date(b.dt).getTime() - new Date(a.dt).getTime();
      case 'downloads':
        return b.s_dl - a.s_dl;
      case 'likes':
        return (b.s_l + getLikeRatio(b.s_l, b.s_d) * 10) - (a.s_l + getLikeRatio(a.s_l, a.s_d) * 10);
      case 'popularity':
      default:
        return b.popularityScore - a.popularityScore;
    }
  });
};

export const buildXmlUrl = (raw: BlueprintRaw, basePath: string = './'): string => {
  // If raw.p is like 'blueprints/xxx.xml', construct the URL based on basePath or REMOTE_BASE_URL
  if (basePath.startsWith('http')) {
    return `${basePath}${raw.p}`;
  }
  return `${basePath}${raw.p}`;
};

export const formatBlueprintDate = (dt: string, lang: Language): string => {
  try {
    const date = new Date(dt);
    if (isNaN(date.getTime())) return dt;
    return date.toLocaleDateString(lang === 'cn' ? 'zh-CN' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dt;
  }
};

export const resolveAssetUrl = (path: string): string => {
  if (path.startsWith('http')) return path;
  // Use import.meta.env.BASE_URL for static assets
  const base = import.meta.env.BASE_URL;
  return path.startsWith('/') ? `${base}${path.slice(1)}` : `${base}${path}`;
};
