import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BedDouble, Blocks, Boxes, ChevronDown, CircleEllipsis, Factory, Grid2X2, House, LayoutGrid,
  PackageOpen, RefreshCw, Rocket, Shield, SlidersHorizontal, Sprout, X, Zap,
} from 'lucide-react';
import BlueprintCard from './components/BlueprintCard';
import RemoteToolbar from './components/RemoteToolbar';
import MobileFilterSheet, { CategoryPicker, FilterSelects } from './components/MobileFilterSheet';
import BlueprintDetail from './components/BlueprintDetail';
import UserAgreementPage from './components/UserAgreementPage';
import SponsorshipPage from './components/SponsorshipPage';
import TutorialPage from './components/TutorialPage';
import { useVirtualGrid } from './hooks/useVirtualGrid';
import { useBlueprintData } from './hooks/useBlueprintData';
import { useBlueprintDetail } from './hooks/useBlueprintDetail';
import { BlueprintListItem, SortOption, TimeFilterOption, Language } from './types';
import { filterBlueprints } from './utils/filterBlueprints';
import { displayTag } from './utils/tags';
import { TRANSLATIONS } from './constants';

const defaultTime: TimeFilterOption = 'last7Days';
const compactLayout = window.matchMedia('(max-width: 620px), (max-width: 960px) and (pointer: coarse)');

const icons = new Map([
  ['BaseBlueprint', House], ['Dormitory', BedDouble], ['Workshop', Factory], ['Storage', Boxes],
  ['Other', CircleEllipsis], ['DefenseWorks', Shield], ['Power', Zap], ['Spaceship', Rocket],
  ['OdysseyDLC', Rocket], ['PlantingArea', Sprout], ['RoomModule', Grid2X2],
]);

export default function App() {
  const [lang, setLang] = useState<Language>(() => navigator.language.startsWith('zh') ? 'cn' : 'en');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortOption>('popularity');
  const [time, setTime] = useState<TimeFilterOption>(defaultTime);
  const [tags, setTags] = useState<string[]>([]);
  const [blueprint, setBlueprint] = useState<BlueprintListItem | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [compact, setCompact] = useState(compactLayout.matches);
  const categoryButton = useRef<HTMLButtonElement>(null);
  const [route, setRoute] = useState(window.location.hash);
  const grid = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const syncLayout = () => setCompact(compactLayout.matches);
    compactLayout.addEventListener('change', syncLayout);
    return () => compactLayout.removeEventListener('change', syncLayout);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'cn' ? 'zh-CN' : 'en';
  }, [lang]);
  useEffect(() => {
    const navigate = () => {
      setRoute(window.location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);

  const { blueprints, basePath, loading, error, refresh } = useBlueprintData();
  const detail = useBlueprintDetail(blueprint, basePath);
  const { results, filterCounts } = useMemo(() =>
    filterBlueprints(blueprints, search, tags, sort, time), [blueprints, search, tags, sort, time]);
  const shortcuts = tags.length ? tags : filterCounts.categories.slice(0, 6).map(tag => tag.name);
  const tutorialRoute = route.match(/^#\/tutorial(?:\/([^/]+))?\/?$/);
  const auxiliary = {
    '#/sponsorship': SponsorshipPage, '#/agreement': UserAgreementPage,
  };
  const Page = auxiliary[route as keyof typeof auxiliary];
  const layout = useVirtualGrid({
    itemCount: results.length, containerRef: grid, enabled: !Page && !tutorialRoute,
    minColumnWidth: 244, maxColumnCount: 5, gap: 18,
    cardImageAspectRatio: 1.6, cardContentHeight: 120, overscanRows: 1,
  });
  const toggleLanguage = () => setLang(lang === 'cn' ? 'en' : 'cn');
  if (tutorialRoute) return <TutorialPage lang={lang} slug={tutorialRoute[1]} toggleLanguage={toggleLanguage} />;
  if (Page) return <Page lang={lang} toggleLanguage={toggleLanguage} onBack={() => { window.location.hash = '/'; }} />;

  const toggle = (tag: string) => setTags(current =>
    current.includes(tag) ? current.filter(value => value !== tag) : [...current, tag]);
  function reset() {
    setTags([]);
    setSearch('');
    setTime(defaultTime);
    setSort('popularity');
  }
  const filterProps = { lang, counts: filterCounts, sort, time, changeSort: setSort, changeTime: setTime };
  const categoryProps = { lang, categories: filterCounts.categories, selected: tags, toggle };
  const goToResults = () => document.getElementById('browse')?.scrollIntoView();
  const closeFilters = () => {
    setShowFilters(false);
    requestAnimationFrame(goToResults);
  };

  return (
    <>
      <RemoteToolbar lang={lang} toggleLanguage={toggleLanguage} search={search} onSearch={setSearch} />
      <main className="wrap library" id="browse">
        <div className="categories">
          <div className={tags.length ? 'shortcuts has-selection' : 'shortcuts'}>
            <button aria-pressed={!tags.length} onClick={() => setTags([])}><LayoutGrid />{t.all}</button>
            {shortcuts.map(name => {
              const Icon = icons.get(name) ?? Blocks;
              return <button key={name} aria-pressed={tags.includes(name)} onClick={() => toggle(name)}>
                <Icon />{displayTag(name, lang)}{tags.includes(name) && <X />}
              </button>;
            })}
          </div>
          <button ref={categoryButton} className="more-categories" aria-expanded={showFilters}
            aria-haspopup={compact ? 'dialog' : undefined}
            aria-controls={showFilters && !compact ? 'category-panel' : undefined}
            onClick={() => setShowFilters(open => !open)}>
            <SlidersHorizontal />{compact ? t.browse : showFilters ? t.collapseCategories : t.expandCategories}<ChevronDown />
          </button>
        </div>
        {showFilters && !compact && (
          <section id="category-panel" className="category-panel" aria-label={t.category}
            onKeyDown={event => {
              if (event.key === 'Escape' && !event.defaultPrevented) {
                setShowFilters(false);
                categoryButton.current?.focus();
              }
            }}>
            <CategoryPicker {...categoryProps} />
          </section>
        )}
        <div className="row result-bar">
          <span role="status"><strong>{results.length.toLocaleString()}</strong> {t.results}</span>
          <FilterSelects {...filterProps} />
          <button className="icon-button" aria-label={t.refresh} title={t.refresh} onClick={refresh} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
        {blueprints.some(item => item.tagError) && <p className="hint">{t.tagError}</p>}
        {error && <p role="alert" className="notice">{t.error} <button onClick={refresh}>{t.refresh}</button></p>}
        {loading && !blueprints.length && <div className="skeletons" aria-label={t.refreshing}>
          {Array.from({ length: 10 }, (_, i) => <div key={i} />)}
        </div>}
        {!loading && !error && !results.length && <div className="empty">
          <PackageOpen size={34} /><p>{t.empty}</p><button onClick={reset}>{t.reset}</button>
        </div>}
        <div ref={grid} className="blueprints" style={{ height: layout.totalHeight }}>
          <div style={{ transform: `translateY(${layout.offsetTop}px)`,
            gridTemplateColumns: `repeat(${layout.columnCount}, minmax(0, 1fr))` }}>
            {results.slice(layout.startIndex, layout.endIndex).map((item, index) => {
              const position = index + layout.startIndex;
              const visible = position >= layout.visibleStartIndex && position < layout.visibleEndIndex;
              return <BlueprintCard blueprint={item} key={item.id} lang={lang} onClick={() => setBlueprint(item)}
                imagePriority={visible ? position - layout.visibleStartIndex : 100 + index} />;
            })}
          </div>
        </div>
      </main>
      <footer className="wrap footer">
        <span>{t.footer} · {t.unofficial}</span>
        <a href="#/tutorial">{t.tutorial}</a><a href="#/agreement">{t.agreement}</a><a href="#/sponsorship">{t.sponsorship}</a>
      </footer>
      {showFilters && compact && <MobileFilterSheet {...filterProps} {...categoryProps} clear={reset}
        close={closeFilters} total={results.length} />}
      {blueprint && <BlueprintDetail key={blueprint.id} blueprint={blueprint} detail={detail.data} failed={detail.failed}
        lang={lang} onClose={() => setBlueprint(null)} onCategory={tag => {
          setTags([tag]);
          setBlueprint(null);
          requestAnimationFrame(goToResults);
        }} />}
    </>
  );
}
