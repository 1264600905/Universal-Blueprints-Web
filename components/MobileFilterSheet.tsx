import { useState } from 'react';
import { ArrowDownWideNarrow, CalendarDays, Check, ChevronDown, Search, X } from 'lucide-react';
import { TRANSLATIONS } from '../constants';
import { CategoryCount, Language, FilterCounts, SortOption, TimeFilterOption } from '../types';
import { sorts, times } from '../utils/filterBlueprints';
import { displayTag } from '../utils/tags';
import Dialog from './Dialog';

interface FilterProps {
  lang: Language;
  counts: FilterCounts;
  sort: SortOption;
  time: TimeFilterOption;
  changeSort: (option: SortOption) => void;
  changeTime: (option: TimeFilterOption) => void;
}

export function FilterSelects({ lang, counts, sort, time, changeSort, changeTime }: FilterProps) {
  const t = TRANSLATIONS[lang];
  const sortNames = {
    popularity: t.sortPopularity, newest: t.sortNewest, downloads: t.sortDownloads,
    likes: t.sortLikes, featured: t.sortFeatured, medal: t.sortMedal,
  };
  const timeNames = {
    all: t.timeAll, last7Days: t.time7d, last15Days: t.time15d, last30Days: t.time30d,
    last3Months: t.time3m, last6Months: t.time6m, lastYear: t.time1y,
  };
  return (
    <div className="filter-selects">
      <label><ArrowDownWideNarrow />{sortNames[sort]}<ChevronDown />
        <select aria-label={t.sort} value={sort} onChange={event => changeSort(event.target.value as SortOption)}>
          {sorts.map(key => <option key={key} value={key}>{sortNames[key]} ({counts.sort[key]})</option>)}
        </select>
      </label>
      <label><CalendarDays />{timeNames[time]}<ChevronDown />
        <select aria-label={t.timeRange} value={time} onChange={event => changeTime(event.target.value as TimeFilterOption)}>
          {times.map(key => <option key={key} value={key}>{timeNames[key]} ({counts.time[key]})</option>)}
        </select>
      </label>
    </div>
  );
}

interface CategoryProps {
  lang: Language;
  categories: CategoryCount[];
  selected: string[];
  toggle: (tag: string) => void;
}

interface SheetProps extends FilterProps, CategoryProps {
  clear: () => void;
  close: () => void;
  total: number;
}

export function CategoryPicker({ lang, categories, selected, toggle }: CategoryProps) {
  const t = TRANSLATIONS[lang];
  const [search, setSearch] = useState('');
  const term = search.toLowerCase().trim();
  const matches = categories.filter(({ name }) => selected.includes(name) || [name, displayTag(name, 'cn'), displayTag(name, 'en')]
    .some(label => label.toLowerCase().includes(term)));
  return (
    <>
      <div className="category-tools">
        <label className="input-field"><Search size={17} />
          <input type="search" aria-label={t.findCategory} placeholder={t.findCategory} value={search}
            onChange={event => setSearch(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Escape' && search) {
                event.preventDefault();
                setSearch('');
              }
            }} />
        </label>
        <p className="hint">{t.categoryHint}</p>
      </div>
      <div className="tag-grid">
        {matches.map(({ name, count }) => (
          <button key={name} aria-pressed={selected.includes(name)} onClick={() => toggle(name)}>
            {selected.includes(name) && <Check size={15} />}
            <span>{displayTag(name, lang)}</span><small>{count}</small>
          </button>
        ))}
        {!matches.length && <p className="hint">{t.noMatch}</p>}
      </div>
    </>
  );
}

export default function MobileFilterSheet(props: SheetProps) {
  const { lang, clear, close, total } = props;
  const t = TRANSLATIONS[lang];
  const [resetKey, setResetKey] = useState(0);
  return (
    <Dialog label={t.category} className="sheet" onClose={close}>
      <section>
        <div className="row"><h2>{t.category}</h2><button aria-label={t.close} className="icon-button" onClick={close}><X /></button></div>
        <div className="sheet-controls"><FilterSelects {...props} /></div>
        <CategoryPicker key={resetKey} {...props} />
        <div className="row sheet-actions">
          <button onClick={() => { setResetKey(key => key + 1); clear(); }}>{t.reset}</button>
          <button className="primary" onClick={close}>{t.applyFilters} ({total})</button>
        </div>
      </section>
    </Dialog>
  );
}
