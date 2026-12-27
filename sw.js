// A biblioteca privada e suas respostas de API nunca são gravadas em cache aqui.
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || request.mode !== 'navigate') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname !== new URL(self.registration.scope).pathname) return
  event.respondWith(fetch(request).catch(() => new Response(
    '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Biblioteca do Bruno</title><body style="font:18px system-ui;padding:8%;color:#113e37"><h1>Biblioteca do Bruno</h1><p>Confira a conexão com a internet para abrir sua biblioteca.</p><a href="./">Tentar novamente</a></body></html>',
    {status:503,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}}
  )))
})
