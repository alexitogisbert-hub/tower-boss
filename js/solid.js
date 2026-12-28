// Contra qué se choca andando por tu ciudad. La huella de cada cosa se mide en su propio dibujo: lo que se ve es lo que para. Solo cuentas.
const PI = Math.PI, hyp = Math.hypot, STEP = 0.6, N = 26;

// Cajas que ocupa en el suelo lo añadido a 'b' desde el número 'from'. a: hacia dónde mira · top: lo que cuelga más arriba no estorba (toldos, copas, brazos de farola). Lo que va suelto sale en cajas sueltas
export function foot(b, from, x, z, a = PI / 4, top = 1.7) {
  const P = b.p, c = Math.cos(a), s = Math.sin(a), own = new Int16Array(N * N).fill(-1), up = [], box = [], root = i => { while (up[i] !== i) i = up[i]; return i; }, cell = v => Math.max(0, Math.min(N - 1, Math.floor(v / STEP + N / 2)));
  for (let i = from; i < P.length; i += 9) {
    if (Math.min(P[i + 1], P[i + 4], P[i + 7]) > top || Math.max(P[i + 1], P[i + 4], P[i + 7]) < 0.35) continue;
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let j = i; j < i + 9; j += 3) { const X = P[j] - x, Z = P[j + 2] - z, u = X * c - Z * s, v = X * s + Z * c; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
    let r = -1; for (let p = cell(u0); p <= cell(u1); p++) for (let q = cell(v0); q <= cell(v1); q++) { const k = p * N + q; if (own[k] < 0) { if (r < 0) { r = up.length; up.push(r); box.push([1e9, -1e9, 1e9, -1e9]); } own[k] = r; continue; } const o = root(own[k]); if (r < 0) r = o; else if (o !== r) { const A = box[r], B = box[o]; up[o] = r; box[r] = [Math.min(A[0], B[0]), Math.max(A[1], B[1]), Math.min(A[2], B[2]), Math.max(A[3], B[3])]; } }
    const B = box[r]; if (u0 < B[0]) B[0] = u0; if (u1 > B[1]) B[1] = u1; if (v0 < B[2]) B[2] = v0; if (v1 > B[3]) B[3] = v1;
  }
  return box.filter((_, i) => up[i] === i).map(([u0, u1, v0, v1]) => { const u = (u0 + u1) / 2, v = (v0 + v1) / 2, w = (u1 - u0) / 2, d = (v1 - v0) / 2; return { x: x + u * c + v * s, z: z - u * s + v * c, c, s, w, d, r: hyp(w, d) }; }).filter(o => o.r > 0.12);
}

// Cuánto se mete el círculo (x, z, rad) en la caja q (o en el círculo, si no trae lados) y hacia dónde se sale. q.o: lo redondas que son sus esquinas
const hit = { k: 0, x: 0, z: 0 };
export function dip(x, z, rad, q) {
  const X = x - q.x, Z = z - q.z; hit.k = 0; if (X * X + Z * Z > (q.r + rad) ** 2) return hit; const { c = 1, s = 0, w = 0, d = 0 } = q, m = rad + (q.w === undefined ? q.r : q.o || 0), u = X * c - Z * s, v = X * s + Z * c, a = u - Math.max(-w, Math.min(w, u)), b = v - Math.max(-d, Math.min(d, v)), l = hyp(a, b); if (l >= m) return hit;
  let p = a / l, n = b / l; hit.k = m - l; if (l < 1e-5) { const e = w - Math.abs(u), f = d - Math.abs(v); p = e < f ? Math.sign(u) || 1 : 0; n = e < f ? 0 : Math.sign(v) || 1; hit.k = m + Math.min(e, f); }
  if (q.o && Math.abs(n) > Math.abs(p)) { const e = q.e || (u < 0 ? -1 : 1); p += e * (0.25 + 0.4 * Math.min(1, Math.max(0, u * e) / (w + q.o))); const t = hyp(p, n); p /= t; n /= t; }   // el morro de un coche te echa hacia un lado: de frente tampoco te quedas clavado. e: hacia cuál, si solo hay sitio por uno
  hit.x = p * c + n * s; hit.z = n * c - p * s; return hit;
}
// Saca a 'o' de todo lo que pisa. Si no cabe en ninguna parte se queda donde estaba (was). Devuelve la normal del último choque
export function slide(o, rad, list, was) {
  let n = null, worst = 0; const near = list.filter(q => hyp(q.x - o.x, q.z - o.z) < q.r + rad + 1); for (let i = 0; i < 6; i++) { worst = 0; for (const q of near) { const h = dip(o.x, o.z, rad, q); if (h.k > 1e-4) { o.x += h.x * h.k; o.z += h.z * h.k; n = [h.x, h.z]; worst = Math.max(worst, h.k); } } if (worst < 0.01) return n; }
  if (was && near.every(q => dip(was[0], was[1], rad, q).k < 0.06)) { o.x = was[0]; o.z = was[1]; } return n;
}
