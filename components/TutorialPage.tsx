import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CircleHelp, CloudDownload, ExternalLink, Globe2, Layers, Loader2, Map, Maximize2, ScanLine } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeSanitize from 'rehype-sanitize';
import { resolvePublicAssetUrl, TRANSLATIONS } from '../constants';
import { Language } from '../types';
import BlueprintImageViewer from './BlueprintImageViewer';
import Dialog from './Dialog';

const tutorialHome = '#/tutorial';
const tutorialUrl = (slug: string) => `${tutorialHome}/${slug}`;
const tutorials = [
  {
    slug: 'remote-library', document: 'RemoteLibrary', icon: CloudDownload,
    cn: { title: '远程蓝图与模组配置', description: '浏览游戏内远程库，从网站下载蓝图，并补齐缺失的模组。' },
    en: { title: 'Remote blueprints and mod setup', description: 'Browse the in-game library, import a website download, and install missing mods.' },
  },
  {
    slug: 'placement', document: 'PlacementGuide', icon: Layers,
    cn: { title: '蓝图放置与投影', description: '用镜像和锚点对齐布局，设置投影颜色，替换家具和建筑。' },
    en: { title: 'Placement and projections', description: 'Align layouts, configure projections, and substitute furniture or buildings.' },
  },
  {
    slug: 'export', document: 'ExportGuide', icon: ScanLine,
    cn: { title: '蓝图导出详细指南', description: '选择矩形或活动区，筛选要写入蓝图的内容。' },
    en: { title: 'Blueprint export guide', description: 'Choose a rectangle or allowed area and select which contents to export.' },
  },
  {
    slug: 'whole-map', document: 'WholeMapGuide', icon: Map,
    cn: { title: '全图导出与地图恢复', description: '制作粉色角标的整图蓝图，并在目标地图中恢复基地。' },
    en: { title: 'Whole-map export and recovery', description: 'Make a pink-badged snapshot and rebuild your colony on a replacement map.' },
  },
  {
    slug: 'faq', document: 'FAQ', icon: CircleHelp,
    cn: { title: '常见问题', description: '查询角标、投影显示、快速放置和导入失败等问题。' },
    en: { title: 'Frequently asked questions', description: 'Look up corner badges, hidden projections, Quick Place, and import errors.' },
  },
];

type Tutorial = typeof tutorials[number];

function resolveTutorialImage(source: string, lang: Language) {
  if (/^images\/(?:[\w-]+\/)*[\w-]+\.(?:jpg|jpeg|png|webp)$/i.test(source)) {
    return resolvePublicAssetUrl(`tutorials/${source}`);
  }
  if (!/^[\w-]+$/.test(source)) return;
  const suffix = lang === 'cn' ? '_zh-CN' : source === 'ExportExample' ? '_en' : '';
  return resolvePublicAssetUrl(`tutorials/images/${source}${suffix}.png`);
}

function TutorialArticle({ tutorial, lang }: { tutorial: Tutorial; lang: Language }) {
  const [content, setContent] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [image, setImage] = useState<{ src: string; alt: string }>();
  const imageLabel = TRANSLATIONS[lang].openImage;

  useEffect(() => {
    const controller = new AbortController();
    const locale = lang === 'cn' ? 'zh-CN' : 'en';
    fetch(resolvePublicAssetUrl(`tutorials/${tutorial.document}_${locale}.md`), {
      signal: controller.signal,
    })
      .then(response => {
        if (!response.ok || response.headers.get('Content-Type')?.includes('text/html')) {
          throw new Error('Tutorial unavailable');
        }
        return response.text();
      })
      .then(markdown => {
        if (!controller.signal.aborted) setContent(markdown.replace(/^\s*# [^\r\n]+\r?\n/, '').trim());
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [tutorial, lang]);

  if (failed) return <p role="alert" className="tutorial-status">{lang === 'cn' ? '教程加载失败，请刷新后重试。' : 'Could not load this guide. Refresh the page to try again.'}</p>;
  if (content === undefined) return <p role="status" className="tutorial-status"><Loader2 className="animate-spin" size={18} />{lang === 'cn' ? '正在加载教程…' : 'Loading guide…'}</p>;

  return (
    <article className="agreement-content tutorial-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
          p: ({ node, children }) => {
            const child = node?.children.length === 1 ? node.children[0] : undefined;
            if (child?.type !== 'element' || child.tagName !== 'img') return <p>{children}</p>;
            const alt = child.properties.alt;
            return <figure>{children}{typeof alt === 'string' && alt && <figcaption>{alt}</figcaption>}</figure>;
          },
          img: ({ src, alt = '' }) => {
            const imageUrl = typeof src === 'string' ? resolveTutorialImage(src, lang) : undefined;
            if (!imageUrl) return null;
            return <button type="button" className="tutorial-figure-button" aria-label={alt ? `${imageLabel} – ${alt}` : imageLabel}
              onClick={() => setImage({ src: imageUrl, alt })}>
              <img src={imageUrl} alt={alt} loading="lazy" decoding="async" />
              <Maximize2 size={16} aria-hidden="true" />
            </button>;
          },
          a: ({ href, children }) => /^https?:\/\//i.test(href ?? '') ? (
            <a href={href} target="_blank" rel="noopener noreferrer">{children}<ExternalLink className="tutorial-external" size={13} aria-hidden="true" /></a>
          ) : <a href={href}>{children}</a>,
        }}
      >
        {content}
      </ReactMarkdown>
      {image && <Dialog label={imageLabel} className="fullscreen" onClose={() => setImage(undefined)}>
        <BlueprintImageViewer src={image.src} alt={image.alt} lang={lang} fullscreen onClose={() => setImage(undefined)} />
      </Dialog>}
    </article>
  );
}

export default function TutorialPage({ lang, slug, toggleLanguage }: {
  lang: Language;
  slug?: string;
  toggleLanguage: () => void;
}) {
  const tutorial = tutorials.find(item => item.slug === slug);
  const isChinese = lang === 'cn';
  const directoryTitle = isChinese ? '使用教程' : 'Blueprint guides';
  const languageLabel = isChinese ? 'English' : '中文';

  return (
    <>
      <header className="site-header tutorial-header">
        <div className="tutorial-wrap tutorial-topbar">
          <a href="#/" className="tutorial-back"><ArrowLeft size={17} />{isChinese ? '返回蓝图库' : 'Back to library'}</a>
          <a href={tutorialHome} className="brand tutorial-brand"><BookOpen size={20} /><span>Universal Blueprints</span></a>
          <button type="button" className="language" onClick={toggleLanguage}><Globe2 size={16} />{languageLabel}</button>
        </div>
      </header>
      {tutorial ? (
        <main className="tutorial-wrap tutorial-layout">
          <nav className="tutorial-sidebar" aria-label={directoryTitle}>
            <a className="tutorial-side-home" href={tutorialHome}>{directoryTitle}</a>
            {tutorials.map(({ slug: itemSlug, icon: Icon, [lang]: item }) => (
              <a href={tutorialUrl(itemSlug)} key={itemSlug} aria-current={slug === itemSlug ? 'page' : undefined}>
                <Icon size={17} aria-hidden="true" />{item.title}
              </a>
            ))}
          </nav>
          <div className="tutorial-reading">
            <a href={tutorialHome} className="tutorial-back tutorial-breadcrumb"><ArrowLeft size={15} />{isChinese ? '全部教程' : 'All guides'}</a>
            <h1>{tutorial[lang].title}</h1>
            <TutorialArticle key={`${tutorial.slug}-${lang}`} tutorial={tutorial} lang={lang} />
          </div>
        </main>
      ) : (
        <main className="tutorial-wrap tutorial-directory">
          <div className="tutorial-hero">
            <img src={resolvePublicAssetUrl('tutorials/images/whole-map/restored-colony.jpg')} alt="" fetchPriority="high" />
            <div>
              <h1>{directoryTitle}</h1>
              <p>{isChinese ? '从下载第一张蓝图，到放置、制作和恢复自己的基地。' : 'Download a blueprint, put it to work, or export and restore a colony of your own.'}</p>
            </div>
          </div>
          {slug && <p role="status" className="tutorial-status">{isChinese ? '找不到这篇教程，请从下方选择。' : 'This guide was not found. Choose a guide below.'}</p>}
          <nav className="tutorial-grid" aria-label={directoryTitle}>
            {tutorials.map(({ slug: itemSlug, icon: Icon, [lang]: item }) => (
              <a className="tutorial-card" href={tutorialUrl(itemSlug)} key={itemSlug}>
                <span className="tutorial-card-icon"><Icon size={23} aria-hidden="true" /></span>
                <span><strong>{item.title}</strong><span className="tutorial-card-description">{item.description}</span></span>
                <ArrowRight className="tutorial-card-arrow" size={19} aria-hidden="true" />
              </a>
            ))}
          </nav>
        </main>
      )}
    </>
  );
}
