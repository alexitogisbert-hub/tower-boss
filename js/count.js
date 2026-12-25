// Contadores anónimos con Vercel Web Analytics: sin cookies ni datos de nadie, solo cuántas visitas llegan a cada paso.
// El plan gratuito no admite eventos propios, así que cada paso se apunta como una página visitada (/juega, /termina…), una vez por visita.
const LIVE = globalThis.location?.hostname === 'towerboss.vercel.app', done = new Set();
export function count(step) {
  if (!LIVE || done.has(step)) return; done.add(step);
  if (!window.va) { window.va = (...a) => (window.vaq ||= []).push(a); const s = document.createElement('script'); s.src = '/_vercel/insights/script.js'; s.defer = true; s.dataset.disableAutoTrack = '1'; document.head.append(s); }
  window.va('pageview', { route: '/' + step, path: '/' + step });
}
