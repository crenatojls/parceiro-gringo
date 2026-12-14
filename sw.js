// Service worker do Parceiro Gringo
// Mude a versão abaixo sempre que atualizar o index.html, para o celular pegar a versão nova.
const VERSAO = "parceiro-gringo-v1";
const ARQUIVOS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "apple-touch-icon.png"
];
// Só guardamos os arquivos do próprio app e o Tailwind. As traduções (APIs) sempre vão direto à internet.
const CDN_OK = ["cdn.tailwindcss.com"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(ARQUIVOS); }));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (nomes) {
      return Promise.all(nomes.filter(function (n) { return n !== VERSAO; })
        .map(function (n) { return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const mesmoSite = url.origin === self.location.origin;
  if (!mesmoSite && CDN_OK.indexOf(url.hostname) === -1) return; // APIs de tradução etc.: não mexe

  // Página: tenta a internet primeiro; sem internet, usa a cópia guardada.
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then(function (resp) {
        const copia = resp.clone();
        caches.open(VERSAO).then(function (c) { c.put("index.html", copia); });
        return resp;
      }).catch(function () {
        return caches.match("index.html").then(function (r) { return r || caches.match("./"); });
      })
    );
    return;
  }

  // Demais arquivos do app e Tailwind: usa o guardado e atualiza por trás.
  e.respondWith(
    caches.match(req).then(function (guardado) {
      const rede = fetch(req).then(function (resp) {
        if (resp && (resp.ok || resp.type === "opaque")) {
          const copia = resp.clone();
          caches.open(VERSAO).then(function (c) { c.put(req, copia); });
        }
        return resp;
      }).catch(function () { return guardado; });
      return guardado || rede;
    })
  );
});
