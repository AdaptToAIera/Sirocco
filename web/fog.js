const cache = new WeakMap();

export function grid(g) {
  let c = cache.get(g);
  if (!c || c.w !== g.W / 2 || c.h !== g.H / 2) {
    const w = g.W / 2;
    const h = g.H / 2;
    const n = w * h;
    const seen = new Uint8Array(n);
    const lit = new Uint8Array(n);
    let explored = "";
    if (typeof g.explored === "string") explored = g.explored;
    const nibbles = explored.length;
    const cells = nibbles * 4;
    for (let i = 0; i < cells && i < n; i++) {
      const code = explored.charCodeAt(i >> 2);
      const nibble = code < 58 ? code - 48 : code - 87;
      seen[i] = (nibble >> (3 - (i & 3))) & 1;
    }
    c = { w, h, seen, lit, revision: 0, time: -Infinity, explored, dirty: false };
    cache.set(g, c);
  }
  return c;
}

function encode(seen, n) {
  let s = "";
  let chunk = "";
  for (let i = 0; i < n; i += 4) {
    let v = 0;
    for (let j = 0; j < 4; j++) v = (v << 1) | (i + j < n ? seen[i + j] : 0);
    chunk += v.toString(16);
    if (chunk.length === 1024) {
      s += chunk;
      chunk = "";
    }
  }
  return s + chunk;
}

function radius(e) {
  if (e.build !== undefined && e.build && e.progress < 1) return 12;
  if (e.type === "scout") return 32;
  if (e.type === "hq") return 31;
  if (e.type === "outpost") return 30;
  if (e.type === "tower") return 24;
  if (e.type === "mortar") return 25;
  if (e.mobile) return 21;
  return 21;
}

function reveal(c, x, z, r) {
  const w = c.w;
  const h = c.h;
  const seen = c.seen;
  const lit = c.lit;
  const minX = Math.max(0, Math.floor((x - r) / 2));
  const maxX = Math.min(w - 1, Math.floor((x + r) / 2));
  const minZ = Math.max(0, Math.floor((z - r) / 2));
  const maxZ = Math.min(h - 1, Math.floor((z + r) / 2));
  const rr = r * r;
  for (let cz = minZ; cz <= maxZ; cz++) {
    const dz = cz * 2 + 1 - z;
    const row = cz * w;
    for (let cx = minX; cx <= maxX; cx++) {
      const dx = cx * 2 + 1 - x;
      if (dx * dx + dz * dz <= rr) {
        const i = row + cx;
        lit[i] = 1;
        if (!seen[i]) c.dirty = true;
        seen[i] = 1;
      }
    }
  }
}

export function scan(g, force = false) {
  const c = grid(g);
  if (!force && g.time - c.time < 0.16) return c;
  c.time = g.time;
  c.dirty = false;
  c.lit.fill(0);
  const list = g.list;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.team === 0 && e.hp > 0) reveal(c, e.x, e.z, radius(e));
  }
  const sites = g.sites;
  for (let i = 0; i < sites.length; i++) {
    const s = sites[i];
    if (s.claimed) reveal(c, s.x, s.z, 19);
  }
  if (g.war) {
    let enemyBase = false;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.team === 1 && e.hp > 0 && (e.type === 'hq' || e.type === 'factory' || e.type === 'barracks' || e.type === 'academy')) {
        enemyBase = true;
        break;
      }
    }
    if (!enemyBase) {
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (e.team === 1 && e.hp > 0) reveal(c, e.x, e.z, 7);
      }
    }
  }
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.team === 2 && e.hp > 0 && e.progress >= 1) reveal(c, e.x, e.z, 19);
  }
  if (c.dirty) {
    c.explored = encode(c.seen, c.seen.length);
    g.explored = c.explored;
  }
  c.revision++;
  return c;
}

export function visible(g, p) {
  const c = grid(g);
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return false;
  if (p.x < 0 || p.z < 0 || p.x >= g.W || p.z >= g.H) return false;
  return c.lit[(p.z >> 1) * c.w + (p.x >> 1)] === 1;
}

export function known(g, p) {
  const c = grid(g);
  if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return false;
  if (p.x < 0 || p.z < 0 || p.x >= g.W || p.z >= g.H) return false;
  return c.seen[(p.z >> 1) * c.w + (p.x >> 1)] === 1;
}
