import { requestImage } from '../utils/imageLoadQueue';
import { useEffect, useRef, useState } from 'react';
import { Maximize, Minimize, ZoomIn, ZoomOut, X } from 'lucide-react';
import { Language } from '../types';
import { REMOTE_BASE_URL, TRANSLATIONS } from '../constants';
import Dialog from './Dialog';

interface Props {
  src: string;
  alt: string;
  lang: Language;
  fullscreen?: boolean;
  onClose?: () => void;
}

export default function BlueprintImageViewer({ src, alt, lang, fullscreen, onClose }: Props) {
  const t = TRANSLATIONS[lang];
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [expanded, setExpanded] = useState(false);
  const [missing, setMissing] = useState(false);
  const remote = src.startsWith(REMOTE_BASE_URL);
  const [preview, setPreview] = useState<string>();
  useEffect(() => {
    setMissing(false);
    if (!remote) return; // Tutorial images remain local.
    setPreview(undefined);
    const request = requestImage(src, 10000);
    let active = true;
    request.promise.then(url => {
      if (active) setPreview(url);
    }, () => {
      if (active) setMissing(true);
    });
    return () => {
      active = false;
      request.cancel();
    };
  }, [src, remote]);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const zoom = (amount: number) => setScale(value => Math.min(6, Math.max(0.5, value + amount)));
  const reset = () => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  };
  return (
    <div className="viewer">
      <div className="image-stage" style={{ touchAction: fullscreen || scale > 1 ? 'none' : 'pan-y' }}
        onWheel={event => zoom(event.deltaY > 0 ? -0.12 : 0.12)}
        onPointerDown={event => {
          if (event.pointerType === 'touch' && !fullscreen && scale <= 1) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX - position.x, y: event.clientY - position.y };
        }}
        onPointerMove={event => {
          if (drag.current) setPosition({ x: event.clientX - drag.current.x, y: event.clientY - drag.current.y });
        }}
        onLostPointerCapture={() => { drag.current = null; }}
        onDoubleClick={() => scale === 1 ? zoom(1) : reset()}>
        {missing ? <span>{t.imageMissing}</span> :
          <img src={remote ? preview : src} alt={alt} draggable={false} onError={() => setMissing(true)}
            style={{ transform: `translate(${position.x}px, ${position.y}px) scale(${scale})` }} />}
      </div>
      <div className="image-buttons">
        <button title={t.zoomOut} aria-label={t.zoomOut} onClick={() => zoom(-0.5)}><ZoomOut /></button>
        <button title={t.fit} aria-label={t.fit} onClick={reset}><Minimize /></button>
        <button title={t.zoomIn} aria-label={t.zoomIn} onClick={() => zoom(0.5)}><ZoomIn /></button>
        {fullscreen ? <button aria-label={t.close} onClick={onClose}><X /></button> :
          <button title={t.openImage} aria-label={t.openImage} onClick={() => setExpanded(true)}><Maximize /></button>}
      </div>
      {expanded && <Dialog label={t.openImage} className="fullscreen" onClose={() => setExpanded(false)}>
        <BlueprintImageViewer src={src} alt={alt} lang={lang} fullscreen onClose={() => setExpanded(false)} />
      </Dialog>}
    </div>
  );
}
