import {grid} from './fog.js';

const caches = new WeakMap();
const PETROL = [5, 24, 31];
const VEIL = [12, 27, 36];

function makeCache(g) {
  const state = {canvas: null, ctx: null, image: null, revision: -1, w: 0, h: 0};
  caches.set(g, state);
  return state;
}

function refresh(g, state) {
  const data = grid(g);
  const w = data.w;
  const h = data.h;
  if (!w || !h || !data.seen || !data.lit) return null;

  if (data.revision === state.revision && state.canvas && state.w === w && state.h === h) {
    return state.canvas;
  }

  if (!state.canvas) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    state.canvas = document.createElement('canvas');
    state.ctx = state.canvas.getContext('2d');
    if (!state.ctx) return null;
  }

  if (state.canvas.width !== w || state.canvas.height !== h || !state.image) {
    state.canvas.width = w;
    state.canvas.height = h;
    state.image = state.ctx.createImageData(w, h);
  }
  const pixels = state.image?.data;
  if (!pixels) return null;

  const seen = data.seen;
  const lit = data.lit;
  const count = w * h;

  for (let i = 0; i < count; i++) {
    const p = i * 4;
    if (lit[i]) {
      pixels[p + 3] = 0;
      continue;
    }

    const contour = ((i % w) + ((i / w) | 0)) & 1;
    if (seen[i]) {
      pixels[p] = VEIL[0];
      pixels[p + 1] = VEIL[1];
      pixels[p + 2] = VEIL[2];
      pixels[p + 3] = 125;
    } else {
      pixels[p] = PETROL[0] + contour;
      pixels[p + 1] = PETROL[1] + contour;
      pixels[p + 2] = PETROL[2] + contour;
      pixels[p + 3] = 244;
    }
  }

  state.ctx.putImageData(state.image, 0, 0);
  state.revision = data.revision;
  state.w = w;
  state.h = h;
  return state.canvas;
}

export function fogWorld(view, g, c) {
  const state = caches.get(g) || makeCache(g);
  const canvas = refresh(g, state);
  const w = view.w, h = view.h, s = h / view.size;
  const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), sp = Math.sin(view.pitch);
  const dx = view.focus.x, dz = view.focus.z;
  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.transform(s * cy, s * sp * sy, -s * sy, s * sp * cy,
    w / 2 - s * (cy * dx - sy * dz), h / 2 - s * sp * (sy * dx + cy * dz));
  if (canvas) c.drawImage(canvas, 0, 0, g.W, g.H);
  c.fillStyle = 'rgba(5,24,31,0.945)';
  c.fillRect(-900, -900, g.W + 1800, 900);
  c.fillRect(-900, g.H, g.W + 1800, 900);
  c.fillRect(-900, 0, 900, g.H);
  c.fillRect(g.W, 0, 900, g.H);
  c.restore();
}

export function fogMap(g, c) {
  const state = caches.get(g) || makeCache(g);
  const canvas = refresh(g, state);
  const w = g.W, h = g.H;
  c.save();
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  if (canvas) c.drawImage(canvas, 0, 0, w, h);
  c.restore();
}
