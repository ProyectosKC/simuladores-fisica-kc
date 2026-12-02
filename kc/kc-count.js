/* Contador de visitas (GoatCounter: gratuito, sin cookies, sin datos personales).
   Solo cuenta cuando el sitio está publicado en su propia dirección (Netlify o GitHub Pages). */
(function () {
  var CODE = "simuladoresfisicakc";
  var host = location.hostname;
  if (!/^https?:$/.test(location.protocol)) return;
  if (!/(\.netlify\.app|\.github\.io)$/i.test(host)) return;
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.setAttribute("data-goatcounter", "https://" + CODE + ".goatcounter.com/count");
  document.head.appendChild(s);
  var box = document.getElementById("kc-visitas"), n = document.getElementById("kc-visitas-n");
  if (!box || !n || !window.fetch) return;
  fetch("https://" + CODE + ".goatcounter.com/counter/TOTAL.json")
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) { if (d && d.count) { n.textContent = String(d.count).replace(/,/g, "."); box.hidden = false; } })
    .catch(function () {});
})();
