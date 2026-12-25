import { useState } from 'react';
import { BookOpen, Box, FileText, Globe2, Heart, Layers, Menu, Search, X } from 'lucide-react';
import { APP_VERSION, TRANSLATIONS } from '../constants';
import { Language } from '../types';
import ColonyPlan from './ColonyPlan';

interface Props {
  lang: Language;
  toggleLanguage: () => void;
  search: string;
  onSearch: (value: string) => void;
}

export default function RemoteToolbar({ lang, toggleLanguage, search, onSearch }: Props) {
  const t = TRANSLATIONS[lang];
  const [menu, setMenu] = useState(false);
  return (
    <>
      <header className="site-header">
        <div className="wrap topbar">
          <a className="brand" href="#/" onClick={() => window.scrollTo(0, 0)}>
            <Box size={29} strokeWidth={2.3} />
            <span>Universal Blueprints</span><small>v{APP_VERSION}</small>
          </a>
          <nav className={menu ? 'nav open' : 'nav'} onClick={() => setMenu(false)}>
            <a href="#/" aria-current="page" onClick={() => window.scrollTo(0, 0)}><Layers />{t.library}</a>
            <a href="#/tutorial"><BookOpen />{t.tutorial}</a>
            <a href="#/agreement"><FileText />{t.agreement}</a>
            <a href="#/sponsorship"><Heart />{t.sponsorship}</a>
          </nav>
          <button className="language" onClick={toggleLanguage} title="切换语言 / Switch language">
            <Globe2 size={16} />{lang === 'cn' ? 'EN' : '中文'}
          </button>
          <button className="icon-button mobile" aria-label={t.more} aria-expanded={menu}
            onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
        </div>
      </header>
      <section className="hero">
        <div className="wrap hero-inner">
          <ColonyPlan />
          <div className="hero-content">
            <h1>{t.title}</h1>
            <form className="search-box" role="search" onSubmit={event => {
              event.preventDefault();
              document.getElementById('browse')?.scrollIntoView();
            }}>
              <Search size={19} />
              <input aria-label={t.searchPlaceholder} value={search} placeholder={t.searchPlaceholder}
                onChange={event => onSearch(event.target.value)} />
              {search && <button type="button" aria-label={t.clear} onClick={() => onSearch('')}><X size={18} /></button>}
              <button className="primary" type="submit">{t.search}</button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
