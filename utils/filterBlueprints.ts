import { BlueprintListItem, FilterCounts, SortOption, TimeFilterOption } from '../types';
import { getTimeFilterCutoff, sortBlueprints } from './blueprintUtils';
import { isBuiltIn } from './tags';

export const times: TimeFilterOption[] = ['all', 'last7Days', 'last15Days', 'last30Days', 'last3Months', 'last6Months', 'lastYear'];
export const sorts: SortOption[] = ['popularity', 'newest', 'downloads', 'likes', 'featured', 'medal'];

export function filterBlueprints(items: BlueprintListItem[], search: string, tags: string[],
  sort: SortOption, time: TimeFilterOption) {
  const term = search.toLowerCase().trim();
  const selected = items.filter(item => tags.every(tag => item.tags.includes(tag))
    && (!term || item.n?.toLowerCase().includes(term) || item.a?.toLowerCase().includes(term)));
  const matchesSort = (item: BlueprintListItem) =>
    (sort !== 'featured' || item.fe === 1) && (sort !== 'medal' || item.am === 1);
  const cutoff = getTimeFilterCutoff(time);
  const inRange = cutoff ? selected.filter(item => new Date(item.dt) >= cutoff) : selected;
  const results = inRange.filter(matchesSort);
  const forTime = selected.filter(matchesSort);
  const timeCounts = {} as FilterCounts['time'];
  for (const option of times) {
    const start = getTimeFilterCutoff(option);
    timeCounts[option] = start ? forTime.filter(item => new Date(item.dt) >= start).length : forTime.length;
  }
  const counts = new Map<string, number>(tags.map(tag => [tag, 0]));
  for (const item of results) {
    for (const tag of item.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  const categories = Array.from(counts, ([name, count]) => ({ name, count }))
    .sort((a, b) => Number(isBuiltIn(b.name)) - Number(isBuiltIn(a.name)) || b.count - a.count || a.name.localeCompare(b.name));
  const filterCounts: FilterCounts = {
    categories,
    time: timeCounts,
    sort: {
      popularity: inRange.length, newest: inRange.length, downloads: inRange.length, likes: inRange.length,
      featured: inRange.filter(item => item.fe === 1).length,
      medal: inRange.filter(item => item.am === 1).length,
    },
  };
  return { results: sortBlueprints(results, sort), filterCounts };
}
