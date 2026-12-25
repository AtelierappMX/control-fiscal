/* Guarda el programa (no los datos) para abrir sin internet. Sube el número al publicar cambios. */
const CAJA = 'control-fiscal-v2';
const ARCHIVOS = ['./', 'index.html', 'estilo.css', 'icono.svg', 'icono-180.png', 'icono-192.png', 'icono-512.png', 'manifest.webmanifest', ...['tasas', 'calculos', 'xml', 'excel', 'conexion', 'datos', 'nube', 'ejemplo', 'aprende', 'app'].map(x => 'js/' + x + '.js')];
self.addEventListener('install', e => e.waitUntil(caches.open(CAJA).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('control-fiscal-') && k !== CAJA).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
