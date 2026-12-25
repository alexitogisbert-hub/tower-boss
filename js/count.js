// Contadores anónimos con Vercel Web Analytics: sin cookies ni datos de nadie, solo cuántas visitas llegan a cada paso.
// El plan gratuito no admite eventos propios, así que cada paso se apunta como una página visitada (/juega, /termina…), una vez por visita.
// Vercel da a cada proyecto una ruta propia para el contador; build.mjs la deja en INSIGHTS. Si no la hay, vale la de siempre.
const CONF = typeof INSIGHTS === 'undefined' ? {} : INSIGHTS, abs = u => /^(https?:\/)?\//.test(u) ? u : '/' + u;
const LIVE = globalThis.location?.hostname === 'towerboss.vercel.app', done = new Set();
export function count(step) {
  if (!LIVE || done.has(step)) return; done.add(step);
  if (!window.va) { window.va = (...a) => (window.vaq ||= []).push(a); const s = document.createElement('script'); s.src = abs(CONF.scriptSrc || '_vercel/insights/script.js'); s.defer = true; s.dataset.disableAutoTrack = '1'; for (const k of ['viewEndpoint', 'eventEndpoint', 'sessionEndpoint']) if (CONF[k]) s.dataset[k] = abs(CONF[k]); document.head.append(s); }
  window.va('pageview', { route: '/' + step, path: '/' + step });
}
