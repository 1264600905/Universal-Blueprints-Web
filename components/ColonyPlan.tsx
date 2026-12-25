import { useEffect, useRef } from 'react';

type Point = [number, number];

// A drafting view in grid coordinates. All roof and facade details share one projection.
function drawPlan(ctx: CanvasRenderingContext2D) {
  const ink = '#83b9cacc';
  const guide = '#6596aa55';
  const amber = '#ffb266';
  const project = (x: number, y: number, z = 0): Point => [380 + (x - y) * 16, 55 + (x + y) * 6.5 - z * 14];

  function path(points: Point[], stroke = ink, fill?: string, lineWidth = 0.9) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  function box(x: number, y: number, w: number, d: number, h: number, base = 0, light = false) {
    const level = base + h;
    const a = project(x, y, level);
    const b = project(x + w, y, level);
    const c = project(x + w, y + d, level);
    const e = project(x, y + d, level);
    const foot = project(x + w, y + d, base);
    path([b, c, foot, project(x + w, y, base)], ink, '#142938');
    path([e, c, foot, project(x, y + d, base)], ink, '#213e50');
    path([a, b, c, e], light ? amber : ink, light ? '#965c35' : '#274b60');
  }

  function building(x: number, y: number, w: number, d: number, h: number) {
    box(x, y, w, d, h);
    for (let i = 0.3; i < w; i += 0.9) {
      path([project(x + i, y + d, 0), project(x + i, y + d, h)], guide);
      path([project(x + i, y + d, h - 1.1), project(x + i + 0.46, y + d, h - 1.1)], amber, undefined, 3);
    }
    for (let i = 0.4; i < d; i += 1.1) {
      path([project(x + w, y + i, 0), project(x + w, y + i, h)], ink);
    }
    box(x - 0.1, y - 0.1, w + 0.2, d + 0.2, 0.18, h);
    for (let i = 0.3; i < w; i += 0.45) {
      path([project(x + i, y, h + 0.2), project(x + i, y + d, h + 0.2)], guide);
    }
    box(x + 0.35, y + 0.4, w / 3, d / 2, 0.4, h + 0.2);
    box(x + 0.45, y + 0.5, 0.6, 0.6, 0.12, h + 0.6, true);
  }

  for (let i = -28; i < 39; i++) {
    path([project(i, -25), project(i, 36)], guide, undefined, 0.55);
    path([project(-25, i), project(36, i)], guide, undefined, 0.55);
  }
  ctx.setLineDash([5, 5]);
  for (const i of [-2, 5, 15, 24]) {
    path([project(i, -24), project(i, 30)], '#8ab5be77');
    path([project(-25, i), project(36, i)], '#8ab5be77');
  }
  ctx.setLineDash([]);
  for (const [x, y] of [[-1, 8], [0, 10], [1, 12], [0, 14], [2, 14], [2, 16], [11, -3], [12, -4], [15, -3], [16, -2], [17, 0]]) {
    const [sx, sy] = project(x, y);
    const size = 10 + (x + y) % 4 * 2;
    for (let j = 0; j < 3; j++) {
      const top = sy - size * (1 + j * 0.5);
      const width = size * (0.7 - 0.13 * j);
      path([[sx, top], [sx + width, top + size], [sx, top + size + 3], [sx - width, top + size]], '#5b899c', '#17303f');
    }
  }
  box(0, 0, 15, 13, 0.28, -0.28);
  building(0.4, 0.5, 5, 3, 2.2);
  building(6, 0.4, 4, 4.4, 3.4);
  const mast = (z: number, offset: number) => project(7 + offset, 2.5, z);
  for (let i = 0; i < 4; i++) {
    const a = 0.54 - i * 0.11;
    const z = 3.6 + i * 0.95;
    path([mast(z, -a), mast(z + 0.95, a - 0.11), mast(z + 0.95, -a + 0.11), mast(z, a)]);
    path([mast(z, -a), mast(z + 0.95, -a + 0.11)]);
    path([mast(z, a), mast(z + 0.95, a - 0.11)]);
  }
  path([mast(7.35, 0), mast(8, 0)], amber, undefined, 2);
  building(11, 0.7, 3.6, 4, 2);
  building(0.5, 4.2, 3.8, 5.5, 2.8);
  building(5, 5.1, 5, 4.7, 1.7);
  building(11, 5.5, 3.5, 4.2, 2.7);
  for (let i = 0; i < 4; i++) box(0.8 + i * 1.5, 10.5, 1.15, 1.8, 0.5);
  for (let i = 0; i < 3; i++) box(7.2 + i * 0.65, 10.4, 0.5, 0.6, 0.65, 0, i === 1);
  box(11.5, 10.7, 1.9, 1.3, 1.1);
  ctx.setLineDash([2, 4]);
  path([project(-1, -1), project(16, -1), project(16, 14), project(-1, 14), project(-1, -1)], amber);
  ctx.setLineDash([]);
  for (const point of [project(-1, 14), project(16, -1), project(-1, -1), project(16, 14)]) {
    const [x, y] = point;
    path([[x - 5, y], [x + 5, y]], amber, undefined, 1.5);
    path([[x, y - 5], [x, y + 5]], amber, undefined, 1.5);
  }
}

export default function ColonyPlan() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 780, 260);
    drawPlan(ctx);
  }, []);
  return <canvas className="colony-plan" ref={ref} width={1560} height={520} aria-hidden="true" />;
}
