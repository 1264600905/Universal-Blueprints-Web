import DownloadBlueprint from './DownloadBlueprint';
import React, { useEffect, useRef, useState } from 'react';
import { ThumbsUp, Download, AlertCircle, Layers, UserRound, Expand } from 'lucide-react';
import { BlueprintListItem, Language } from '../types';
import { TRANSLATIONS } from '../constants';
import { resolveAssetUrl } from '../utils/blueprintUtils';
import { getCachedImageObjectUrl, ImageRequest, requestImage } from '../utils/imageLoadQueue';

interface BlueprintCardProps {
  blueprint: BlueprintListItem;
  onClick: () => void;
  lang: Language;
  imagePriority?: number;
}

type ImageStage = 'minimap' | 'main';

const getImageUrl = (blueprint: BlueprintListItem, stage: ImageStage) =>
  stage === 'main' ? blueprint.imageMain : blueprint.imageMinimap;

const BlueprintCard: React.FC<BlueprintCardProps> = ({ blueprint, onClick, lang, imagePriority = 0 }) => {
  const [imageStage, setImageStage] = useState<ImageStage>('minimap');
  const [imageObjectUrl, setImageObjectUrl] = useState<string | null>(() => getCachedImageObjectUrl(blueprint.imageMinimap));
  const [imageLoading, setImageLoading] = useState(() => !getCachedImageObjectUrl(blueprint.imageMinimap));
  const [imageMissing, setImageMissing] = useState(false);
  const imageRequestRef = useRef<ImageRequest | null>(null);
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    let active = true;
    const imageUrl = getImageUrl(blueprint, imageStage);
    const cachedObjectUrl = getCachedImageObjectUrl(imageUrl);

    setImageMissing(false);
    setImageObjectUrl(cachedObjectUrl);
    setImageLoading(!cachedObjectUrl);

    if (cachedObjectUrl) return () => { active = false; };

    const request = requestImage(imageUrl, imagePriority);
    imageRequestRef.current = request;
    request.promise
      .then(objectUrl => {
        if (!active) return;
        setImageObjectUrl(objectUrl);
        setImageLoading(false);
      })
      .catch(error => {
        if (!active || (error instanceof DOMException && error.name === 'AbortError')) return;
        if (imageStage === 'minimap') {
          setImageStage('main');
        } else {
          setImageLoading(false);
          setImageMissing(true);
        }
      });

    return () => {
      active = false;
      if (imageRequestRef.current === request) imageRequestRef.current = null;
      request.cancel();
    };
  }, [blueprint, imageStage]);

  // Scrolling changes priority, not the image URL. Reprioritize the existing
  // queue entry instead of cancelling and restarting the network request.
  useEffect(() => {
    imageRequestRef.current?.setPriority(imagePriority);
  }, [imagePriority]);

  return (
    <article className="card">
      <button className="card-open" onClick={onClick} aria-label={blueprint.n}>
        <div className="thumbnail">
          {imageObjectUrl && !imageMissing && <div className="image-fill" style={{ backgroundImage: 'url(' + imageObjectUrl + ')' }} />}
          {imageMissing ? <span className="missing"><AlertCircle size={19} />{t.imageMissing}</span> :
            <img src={imageObjectUrl ?? undefined} alt="" decoding="async"
              onError={() => imageStage === 'minimap' ? setImageStage('main') : setImageMissing(true)}
              style={{ opacity: imageLoading ? 0 : 1 }} />}
          <span className="mod-count" title={t.reqMods}><Layers size={13} />{blueprint.m.length}</span>
          <span className="awards">
            {!!blueprint.fe && <img src={resolveAssetUrl('/Featured.png')} alt={t.featured} />}
            {!!blueprint.am && <img src={resolveAssetUrl('/Medal.png')} alt={t.medal} />}
          </span>
        </div>
        <div className="card-text">
          <strong title={blueprint.n}>{blueprint.n}</strong>
          <div className="byline">
            <UserRound size={14} /><span>{blueprint.a === 'Unknown' ? t.unknown : blueprint.a}</span>
            <Expand size={13} />{blueprint.w} × {blueprint.h}
          </div>
          <div className="stats">
            <span title={t.likes}><ThumbsUp />{blueprint.s_l}</span>
            <span title={t.downloads}><Download />{blueprint.s_dl}</span>
            {blueprint.rating !== null && <small>{Math.round(blueprint.rating)}%</small>}
          </div>
        </div>
      </button>
      <DownloadBlueprint blueprint={blueprint} lang={lang} compact />
    </article>
  );
};

export default BlueprintCard;
