/* Contador de visitas y tiempo de uso (GoatCounter: gratuito, sin cookies, sin datos personales).
   Solo funciona cuando el sitio está publicado en su propia dirección (GitHub Pages o Netlify).
   - Páginas vistas: las registra count.js en el panel de GoatCounter.
   - "visita": un evento por sesión del navegador (aunque se recorran varias páginas).
   - "tiempo-5min": un evento por cada 5 minutos con la página visible. */
(function () {
  var CODE = "simuladoresfisicakc";
  var BASE = "https://" + CODE + ".goatcounter.com";
  var STEP = 300; // segundos por evento de tiempo
  if (!/^https?:$/.test(location.protocol)) return;
  if (!/(\.netlify\.app|\.github\.io)$/i.test(location.hostname)) return;

  var inShell = window.parent !== window && window.name === "kc-shell";
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.setAttribute("data-goatcounter", BASE + "/count");
  s.setAttribute("data-goatcounter-settings", '{"allow_frame": true}');
  document.head.appendChild(s);

  var queue = [];
  function send(name) {
    queue.push(name);
    flush();
  }
  function flush() {
    if (!window.goatcounter || !window.goatcounter.count) { setTimeout(flush, 1000); return; }
    while (queue.length) {
      var n = queue.shift();
      try { window.goatcounter.count({ path: n, title: n, event: true, no_session: true }); } catch (e) {}
    }
  }
  function store(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

  if (!inShell) {
    if (!store("kc-visita")) { store("kc-visita", "1"); send("visita"); }
    var acc = parseFloat(store("kc-tiempo") || "0") || 0, last = Date.now();
    setInterval(function () {
      var now = Date.now(), dt = (now - last) / 1000;
      last = now;
      if (document.visibilityState !== "visible" || dt > 30) return;
      acc += dt;
      while (acc >= STEP) { acc -= STEP; send("tiempo-5min"); }
      store("kc-tiempo", String(acc));
    }, 5000);
  }

  var box = document.getElementById("kc-visitas");
  if (!box || !window.fetch) return;
  function get(path) {
    return fetch(BASE + "/counter/" + path + ".json")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { return d && d.count ? parseInt(String(d.count).replace(/[^0-9]/g, ""), 10) || 0 : 0; })
      .catch(function () { return 0; });
  }
  Promise.all([get("visita"), get("tiempo-5min")]).then(function (r) {
    var v = r[0], t = r[1];
    if (!v && !t) return;
    var horas = (t * STEP) / 3600;
    document.getElementById("kc-visitas-n").textContent = v.toLocaleString("es-CL");
    document.getElementById("kc-horas-n").textContent = horas.toLocaleString("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    box.hidden = false;
  });
})();
