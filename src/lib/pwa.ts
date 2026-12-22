export async function registerOfflineSupport() {
  if (!('serviceWorker' in navigator)) return;
  const host = window.location.hostname.toLowerCase();
  const previewDomain = /\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host);
  const previewLabel = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(host.split('.')[0] ?? '');
  const devLabel = /^project--.+-dev$/.test(host.split('.')[0] ?? '');
  const blockedDomain = ['lovableproject.com', 'lovableproject-dev.com', 'beta.lovable.dev'].some(d => host === d || host.endsWith(`.${d}`));
  if (!import.meta.env.PROD || window.self !== window.top || (previewDomain && (previewLabel || devLabel)) || blockedDomain || new URLSearchParams(location.search).get('sw') === 'off') {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.filter(r => [r.active, r.waiting, r.installing].some(w => w && new URL(w.scriptURL).pathname === '/sw.js')).map(r => r.unregister()));
    return;
  }
  try {
    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    const cache = await caches.open(`workbox-runtime-${registration.scope}`);
    if (!await cache.match(location.pathname)) await cache.add(location.pathname).catch(() => undefined);
  } catch { /* Online use remains available if the browser blocks offline storage. */ }
}
