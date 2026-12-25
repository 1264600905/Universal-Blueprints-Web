import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, Maximize2, Search, ThumbsUp, X } from 'lucide-react';
import { BlueprintListItem, BlueprintDetailData, Language, ModInfo } from '../types';
import { TRANSLATIONS } from '../constants';
import { formatBlueprintDate } from '../utils/blueprintUtils';
import { displayTag } from '../utils/tags';
import DownloadBlueprint from './DownloadBlueprint';
import BlueprintImageViewer from './BlueprintImageViewer';
import Dialog from './Dialog';

interface Props {
  blueprint: BlueprintListItem;
  detail?: BlueprintDetailData;
  failed: boolean;
  onClose: () => void;
  onCategory: (tag: string) => void;
  lang: Language;
}

function ModPanel({ blueprint, detail, failed, lang }: Pick<Props, 'blueprint' | 'detail' | 'failed' | 'lang'>) {
  const t = TRANSLATIONS[lang];
  const [showAll, setShowAll] = useState(false);
  const [search, setSearch] = useState('');
  const all = detail?.allMods;
  const main: ModInfo[] = detail?.mods.length ? detail.mods : blueprint.m.map(packageId =>
    all?.find(mod => mod.packageId.toLowerCase() === packageId.toLowerCase()) ?? { name: packageId, packageId });
  const term = search.trim().toLowerCase();
  const mods = showAll ? (all ?? []).filter(mod =>
    mod.name.toLowerCase().includes(term) || mod.packageId.toLowerCase().includes(term)) : main;
  function emptyMessage() {
    if (failed) return t.failedToLoad;
    if (!detail) return t.loadingDetails;
    if (!showAll) return t.noMods;
    if (!all) return t.missingList;
    return all.length ? t.noMatch : t.emptyList;
  }
  return (
    <section className="mod-panel">
      <div role="tablist" aria-label={t.modsCount} onKeyDown={event => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        setShowAll(!showAll);
        event.currentTarget.querySelectorAll('button')[showAll ? 0 : 1].focus();
      }}>
        <button id="main-tab" role="tab" aria-selected={!showAll} aria-controls="mod-list"
          tabIndex={showAll ? -1 : 0} onClick={() => setShowAll(false)}>{t.reqMods} <small>{main.length}</small></button>
        <button id="all-tab" role="tab" aria-selected={showAll} aria-controls="mod-list"
          tabIndex={showAll ? 0 : -1} onClick={() => setShowAll(true)}>{t.allMods} <small>{all?.length ?? '—'}</small></button>
      </div>
      <div id="mod-list" role="tabpanel" aria-labelledby={showAll ? 'all-tab' : 'main-tab'}>
        {showAll && !!all?.length && <>
          <p className="hint">{t.modHint}</p>
          <label className="input-field">
            <Search size={16} /><input type="search" aria-label={t.findMod} value={search}
              placeholder={t.findMod} onChange={event => setSearch(event.target.value)} />
          </label>
        </>}
        {(!detail && !failed) || !mods.length ? <p role="status" className="hint">{emptyMessage()}</p> :
          <ul className="mods" key={showAll ? 'all' : 'main'}>
            {mods.map(mod => {
              const name = <span>{mod.name}</span>;
              return <li key={mod.packageId}>
                {showAll && mod.order != null && <code>{mod.order}</code>}
                {mod.steamWorkshopId ?
                  <a target="_blank" rel="noopener noreferrer" title={t.workshop}
                    href={`https://steamcommunity.com/sharedfiles/filedetails/?id=${mod.steamWorkshopId}`}>
                    {name}<ExternalLink size={15} />
                  </a> : name}
              </li>;
            })}
          </ul>}
      </div>
    </section>
  );
}

export default function BlueprintDetail({ blueprint, detail, failed, lang, onClose, onCategory }: Props) {
  const t = TRANSLATIONS[lang];
  const [copied, setCopied] = useState(false);
  async function copyId() {
    try {
      await navigator.clipboard.writeText(blueprint.id);
      setCopied(true);
    } catch {
      window.prompt(t.copyId, blueprint.id);
    }
  }

  return (
    <Dialog label={blueprint.n} className="detail" onClose={onClose}>
      <div className="detail-layout">
        <button className="close-detail icon-button" aria-label={t.close} onClick={onClose}><X /></button>
        <BlueprintImageViewer src={blueprint.imageMain} alt={blueprint.n} lang={lang} />
        <section className="info">
          <div className="detail-scroll">
            <h2>{blueprint.n}</h2>
            <p className="author">{blueprint.a === 'Unknown' ? t.unknown : blueprint.a} · {t.version} {blueprint.v}</p>
            <div className="detail-tags">
              {blueprint.tags.map(tag => <button key={tag} onClick={() => onCategory(tag)}>{displayTag(tag, lang)}</button>)}
            </div>
            <div className="detail-stats">
              <span title={t.dimensions}><Maximize2 />{blueprint.w} × {blueprint.h}</span>
              <span title={t.likes}><ThumbsUp />{blueprint.s_l}</span>
              <span title={t.downloads}><Download />{blueprint.s_dl}</span>
            </div>
            <p className="description">{failed ? t.failedToLoad : detail ? detail.description || t.noDescription : t.loadingDetails}</p>
            {detail?.referenceUrl && <a className="reference" href={detail.referenceUrl}
              target="_blank" rel="noopener noreferrer">{detail.referenceUrlName} <ExternalLink size={15} /></a>}
            <ModPanel blueprint={blueprint} detail={detail} failed={failed} lang={lang} />
            <p className="hint">{t.uploaded} {formatBlueprintDate(blueprint.dt, lang)} · {t.updated} {formatBlueprintDate(blueprint.ut || blueprint.dt, lang)}</p>
            <p className="blueprint-id">{t.blueprintId} <code>{blueprint.id}</code></p>
          </div>
          <div className="detail-actions">
            <button onClick={copyId}>{copied ? <Check /> : <Copy />}{copied ? t.copied : t.copyId}</button>
            <DownloadBlueprint blueprint={blueprint} lang={lang} />
          </div>
        </section>
      </div>
    </Dialog>
  );
}
