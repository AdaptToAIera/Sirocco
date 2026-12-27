export function initSites(g) {
  const C = { x: 30, z: 65 };
  const E = { x: 184, z: 35 };
  const preferred = {
    1: [[37, 55], [53, 75], [82, 38], [145, 91]],
    2: [[35, 75], [55, 55], [91, 105], [151, 55]],
    3: [[40, 42], [50, 88], [84, 72], [145, 25]],
    4: [[34, 58], [56, 72], [96, 46], [134, 112]],
    5: [[42, 38], [48, 92], [88, 118], [149, 75]]
  };
  const kinds = g.level % 2 ? ["salvage", "spring", "salvage", "spring"] : ["spring", "salvage", "spring", "salvage"];
  const sites = [];
  const used = [];
  const radius = 5;
  const gates = g.gates || [];
  const level = Math.max(1, Math.min(5, g.level || 1));

  const blocked = (x, z, o, pad) => o && Math.hypot(x - o.x, z - o.z) < radius + pad;

  const clear = (x, z, nearIndex) => {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (x < radius + 1 || x > 216 - radius - 1 || z < radius + 1 || z > 156 - radius - 1) return false;
    const d = Math.hypot(x - C.x, z - C.z);
    if (nearIndex < 2) {
      if (d < 24 || d > 46) return false;
    } else {
      if (d < 46) return false;
      if (x < 80 || x > 155) return false;
      if (nearIndex === 2 && z > 78) return false;
      if (nearIndex === 3 && z < 78) return false;
    }
    if (Math.hypot(x - E.x, z - E.z) < radius + 8) return false;
    for (const u of g.list || []) {
      if (blocked(x, z, u, 2.5)) return false;
      if ((u.type === "hq" || u.type === "base" || u.type === "building") && blocked(x, z, u, 5)) return false;
    }
    for (const o of g.rocks || []) if (Math.hypot(x - o.x, z - o.z) < radius + (o.r || 0) + 1) return false;
    for (const f of g.fields || []) if (blocked(x, z, f, 2)) return false;
    for (const q of g.posts || []) if (blocked(x, z, q, 2)) return false;
    for (const q of gates) {
      if (blocked(x, z, q, 4)) return false;
      if (level === 5 && Math.hypot(x - q.x, z - q.z) < 8 + radius) return false;
    }
    for (const s of used) if (Math.hypot(x - s.x, z - s.z) < radius * 2 + 2) return false;
    return true;
  };

  const take = (x, z, kind) => {
    if (!clear(x, z, used.length)) return false;
    const s = {
      x,
      z,
      r: radius,
      radius,
      kind,
      color: kind === "salvage" ? "golden" : "blue",
      progress: 0,
      claimed: false,
      contested: false
    };
    sites.push(s);
    used.push(s);
    return true;
  };

  const search = (index, kind) => {
    const p = (preferred[level] || preferred[1])[index];
    if (take(p[0], p[1], kind)) return;

    const near = index < 2;
    const center = near ? C : { x: 110, z: 65 };
    const baseAngle = Math.atan2(p[1] - center.z, p[0] - center.x);
    const baseRadius = Math.hypot(p[0] - center.x, p[1] - center.z);

    for (let ring = 1; ring <= 18; ring++) {
      const dr = ring * 2;
      for (let k = 0; k < 32; k++) {
        const a = baseAngle + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 16;
        const r = near
          ? Math.max(24, Math.min(46, baseRadius + dr))
          : Math.max(0, baseRadius + dr);
        const x = center.x + Math.cos(a) * r;
        const z = center.z + Math.sin(a) * r;
        if (take(x, z, kind)) return;
      }
    }

    for (let dz = -12; dz <= 12; dz += 2) {
      for (let dx = -12; dx <= 12; dx += 2) {
        if (take(p[0] + dx, p[1] + dz, kind)) return;
      }
    }

    for (let z = radius + 1; z <= 156 - radius - 1; z += 2) {
      for (let x = radius + 1; x <= 216 - radius - 1; x += 2) {
        if (take(x, z, kind)) return;
      }
    }
  };

  for (let i = 0; i < 4; i++) search(i, kinds[i]);
  g.sites = sites;
}
export function tickSites(g, dt) {
  if (!g.sites) initSites(g);
  const units = g.list || [];
  const combat = ["scout", "tank", "mortar", "rifle", "saboteur", "lancer"];
  for (const s of g.sites) {
    if (s.claimed) continue;
    if (typeof s.progress !== "number" || !Number.isFinite(s.progress)) s.progress = 0;
    s.progress = Math.max(0, Math.min(1, s.progress));
    const friendly = units.some(u =>
      u.team === 0 && u.hp > 0 && u.mobile !== false &&
      combat.includes(u.type) &&
      Math.hypot(u.x - s.x, u.z - s.z) <= 5);
    const hostile = units.some(u =>
      u.team === 1 && u.hp > 0 && u.mobile !== false &&
      combat.includes(u.type) &&
      Math.hypot(u.x - s.x, u.z - s.z) <= 5);
    s.contested = friendly && hostile;
    if (s.contested) continue;
    if (!friendly) {
      s.progress = 0;
      continue;
    }
    s.progress=Math.min(1,s.progress+dt/4);
    if (s.progress < 1 - 1e-9) continue;
    s.claimed = true;
    s.progress = 1;
    if (s.kind === "salvage") {
      g.credits += 350;
      g.emit("salvage", s);
    } else {
      g.cooldown = 0;
      for (const u of units) {
        if (u.team === 0 && u.hp > 0 && u.mobile !== false &&
            Math.hypot(u.x - s.x, u.z - s.z) <= 14) {
          u.hp = Math.min(u.max, u.hp + 180);
        }
      }
      g.emit("spring", s);
    }
  }
}
