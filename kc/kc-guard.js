/* Guardián de legibilidad · Simuladores de Física KC
   Revisa el contraste real entre cada texto (y cada ícono) y su fondo en el modo activo
   (claro, oscuro o alto contraste) y, si no alcanza el mínimo, aclara u oscurece el color
   del texto conservando su tono. Mínimos WCAG: claro/oscuro 4,5:1 (3:1 en letra grande),
   alto contraste 7:1 (4,5:1 en letra grande); íconos 3:1 (4,5:1 en alto contraste).
   No toca la lógica de los simuladores: solo el color con que se pinta el texto. */
(function () {
  "use strict";
  var H = document.documentElement;
  var touched = new Set();
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, HEAD: 1, TITLE: 1, OPTION: 1, CANVAS: 1, IFRAME: 1 };
  var EMOJI = /(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*️?)/u;
  var EMOJI_G = /(\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic})*️?)/gu;

  function mode() { var m = H.getAttribute("data-kc-theme"); return m === "dark" || m === "contrast" ? m : "light"; }

  // --- color utilities ---
  var cvs = document.createElement("canvas"); cvs.width = cvs.height = 1;
  var cx = cvs.getContext("2d", { willReadFrequently: true });
  function parse(str) {
    if (!str || str === "transparent") return [0, 0, 0, 0];
    var m = str.match(/^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
    if (m) { var a = m[4] == null ? 1 : (m[4].slice(-1) === "%" ? parseFloat(m[4]) / 100 : parseFloat(m[4])); return [+m[1], +m[2], +m[3], a]; }
    try { // color(srgb …), oklch, etc.: let the canvas resolve it
      cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = str; cx.fillRect(0, 0, 1, 1);
      var d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
    } catch (e) { return [0, 0, 0, 1]; }
  }
  function over(top, bot) { var a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; }
  function lum(c) {
    function ch(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * ch(c[0]) + 0.7152 * ch(c[1]) + 0.0722 * ch(c[2]);
  }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  // CSS filter: invert(1) hue-rotate(180deg) contrast(k)
  var M = (function () {
    var c = Math.cos(Math.PI), s = Math.sin(Math.PI);
    return [[0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928],
            [0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283],
            [0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072]];
  })();
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function filt(c, k) {
    var x = [1 - c[0] / 255, 1 - c[1] / 255, 1 - c[2] / 255], o = [];
    for (var i = 0; i < 3; i++) { var v = clamp(M[i][0] * x[0] + M[i][1] * x[1] + M[i][2] * x[2]); o.push(clamp(k * (v - 0.5) + 0.5) * 255); }
    o.push(1); return o;
  }
  function filterK(el) {
    var m = mode();
    if (m === "light" || H.classList.contains("kc-native")) return 0;
    if (el.closest && el.closest(".kc-keep,#kc-nav")) return 0;
    return m === "dark" ? 0.86 : 1.5;
  }
  window.__kcFilter = function (c, el) { var k = filterK(el); return k ? filt(c, k) : c; };

  // --- effective background (list of candidates when there is a gradient) ---
  function gradColors(img) {
    var out = [], re = /(rgba?\([^)]*\)|#[0-9a-f]{3,8}\b)/gi, m;
    while ((m = re.exec(img))) out.push(parse(m[1].charAt(0) === "#" ? hex(m[1]) : m[1]));
    return out;
  }
  function hex(h) { cx.fillStyle = h; return cx.fillStyle.charAt(0) === "#" ? "rgb(" + parseInt(cx.fillStyle.substr(1, 2), 16) + "," + parseInt(cx.fillStyle.substr(3, 2), 16) + "," + parseInt(cx.fillStyle.substr(5, 2), 16) + ")" : cx.fillStyle; }
  function backgrounds(el) {
    var layers = [], n = el;
    while (n && n.nodeType === 1) {
      var cs = getComputedStyle(n), bc = parse(cs.backgroundColor), img = cs.backgroundImage;
      var g = img && img !== "none" && /gradient/.test(img) ? gradColors(img).filter(function (c) { return c[3] > 0.5; }) : [];
      if (g.length) layers.push({ grad: g, base: bc });
      else if (bc[3] > 0) layers.push({ c: bc });
      if ((bc[3] >= 1) || g.length) break;
      n = n.parentElement;
    }
    var base = [[246, 248, 250, 1]];
    var hb = parse(getComputedStyle(document.body).backgroundColor);
    if (hb[3] >= 1) base = [hb];
    var cands = base;
    for (var i = layers.length - 1; i >= 0; i--) {
      var L = layers[i], next = [];
      cands.forEach(function (b) {
        if (L.grad) L.grad.forEach(function (gc) { next.push(over(gc, over(L.base, b))); });
        else next.push(over(L.c, b));
      });
      cands = next.slice(0, 8);
    }
    return cands;
  }
  function opacityOf(el) { var o = 1, n = el; while (n && n.nodeType === 1) { o *= parseFloat(getComputedStyle(n).opacity) || 0; n = n.parentElement; } return o; }

  function target(el, cs, isIcon) {
    var c = mode() === "contrast";
    var px = parseFloat(cs.fontSize) || 16, w = parseInt(cs.fontWeight, 10) || 400;
    if (el instanceof SVGElement) { var r = el.getBoundingClientRect(); if (r.height) px = Math.min(px, r.height); }
    var large = px >= 24 || (px >= 18.66 && w >= 700);
    if (isIcon) return c ? 4.5 : 3;
    return c ? (large ? 4.5 : 7) : (large ? 3 : 4.5);
  }

  function worst(fg, bgs, o, el) {
    var w = 99;
    bgs.forEach(function (b) {
      var t = over([fg[0], fg[1], fg[2], fg[3] * o], b);
      var r = ratio(window.__kcFilter(t, el), window.__kcFilter(b, el));
      if (r < w) w = r;
    });
    return w;
  }
  function mix(c, t, k) { return [c[0] + (t - c[0]) * k, c[1] + (t - c[1]) * k, c[2] + (t - c[2]) * k, 1]; }

  function fix(el, prop, isIcon) {
    var cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none") return;
    var fg = parse(prop === "fill" ? cs.fill : cs.color);
    if (prop === "color" && cs.webkitTextFillColor) { var tf = parse(cs.webkitTextFillColor); if (tf[3] > 0) fg = tf; else return; }
    if (fg[3] === 0) return;
    var o = opacityOf(el); if (o < 0.05) return;
    var bgs = backgrounds(el.closest ? (el.closest("svg") ? el.closest("svg").parentElement || el : el) : el);
    var need = target(el, cs, isIcon);
    if (worst(fg, bgs, o, el) >= need) return;
    var best = null;
    [0, 255].forEach(function (t) {
      var lo = 0, hi = 1, ok = worst(mix(fg, t, 1), bgs, o, el) >= need;
      if (!ok) { var r1 = worst(mix(fg, t, 1), bgs, o, el); if (!best || (!best.ok && r1 > best.r)) best = { c: mix(fg, t, 1), ok: false, r: r1, k: 1 }; return; }
      for (var i = 0; i < 14; i++) { var mid = (lo + hi) / 2; if (worst(mix(fg, t, mid), bgs, o, el) >= need) hi = mid; else lo = mid; }
      var k = Math.min(1, hi + 0.03);
      if (!best || !best.ok || k < best.k) best = { c: mix(fg, t, k), ok: true, k: k };
    });
    if (!best) return;
    record(el, prop);
    var v = "rgb(" + Math.round(best.c[0]) + "," + Math.round(best.c[1]) + "," + Math.round(best.c[2]) + ")";
    el.__kcSet = true;
    el.style.setProperty(prop, v, "important");
    if (prop === "color" && cs.webkitTextFillColor && parse(cs.webkitTextFillColor)[3] > 0 && cs.webkitTextFillColor !== cs.color) el.style.setProperty("-webkit-text-fill-color", v, "important");
  }

  // Trazos de diagramas (órbitas, rayos, ejes) y puntos pequeños: mínimo 3:1 (4,5:1 en alto contraste)
  function shape(el) {
    var cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return;
    var r = el.getBoundingClientRect(); if (!r.width && !r.height) return;
    var svg = el.closest("svg"), host = svg && svg.parentElement ? svg.parentElement : el;
    var o = opacityOf(el); if (o < 0.04) return;
    var need = mode() === "contrast" ? 4.5 : 3, bgs = null;
    function chk(prop, sub) {
      var c = parse(cs[prop]); if (!c[3]) return;
      var oo = o * (parseFloat(cs[sub]) || 0); if (oo < 0.04) return;
      bgs = bgs || backgrounds(host);
      if (worst(c, bgs, oo, el) >= need) return;
      var best = null;
      [0, 255].forEach(function (t) {
        for (var k = 0.1; k <= 1.001; k += 0.1) { var m = mix(c, t, k); var w = worst(m, bgs, oo, el); if (w >= need) { if (!best || k < best.k) best = { c: m, k: k }; return; } }
      });
      if (!best) { // la opacidad del trazo es demasiado baja: se sube
        var bk = null;
        [0, 255].forEach(function (t) { var m = mix(c, t, 1); var w = worst(m, bgs, 1, el); if (!bk || w > bk.w) bk = { c: m, w: w }; });
        best = bk; record(el, sub); el.style.setProperty(sub.replace(/[A-Z]/g, function (m) { return "-" + m.toLowerCase(); }), "1", "important");
      }
      record(el, prop);
      el.__kcSet = true;
      el.style.setProperty(prop, "rgb(" + Math.round(best.c[0]) + "," + Math.round(best.c[1]) + "," + Math.round(best.c[2]) + ")", "important");
    }
    if (cs.stroke !== "none" && parseFloat(cs.strokeWidth) > 0) chk("stroke", "strokeOpacity");
    else if (cs.fill !== "none" && Math.max(r.width, r.height) < 30 && !/url\(/.test(cs.fill)) chk("fill", "fillOpacity");
  }
  function record(el, prop) {
    var css = prop.replace(/[A-Z]/g, function (m) { return "-" + m.toLowerCase(); });
    if (!touched.has(el)) { el.__kcOrig = el.__kcOrig || {}; touched.add(el); }
    el.__kcOrig = el.__kcOrig || {};
    if (!(css in el.__kcOrig)) el.__kcOrig[css] = [el.style.getPropertyValue(css), el.style.getPropertyPriority(css)];
  }
  function hasText(el) {
    for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) return true;
    return false;
  }
  function wrapEmoji(root) {
    if (!root.ownerDocument && root !== document) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = w.nextNode())) {
      var p = n.parentNode;
      if (!p || p.nodeType !== 1 || SKIP[p.tagName] || p.closest("svg,textarea,select,.kc-emoji,[contenteditable]")) continue;
      if (EMOJI.test(n.nodeValue)) list.push(n);
    }
    list.forEach(function (t) {
      var parts = t.nodeValue.split(EMOJI_G), f = document.createDocumentFragment();
      parts.forEach(function (s, i) {
        if (!s) return;
        if (i % 2) { var sp = document.createElement("span"); sp.className = "kc-emoji"; sp.textContent = s; f.appendChild(sp); }
        else f.appendChild(document.createTextNode(s));
      });
      t.parentNode.replaceChild(f, t);
    });
  }

  function scan(root) {
    if (!root || root.nodeType !== 1) return;
    if (root.closest && root.closest("#kc-nav")) return;
    var els = [root].concat(Array.prototype.slice.call(root.querySelectorAll("*")));
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (SKIP[el.tagName] || el.id === "kc-nav" || (el.closest && el.closest("#kc-nav"))) continue;
      try {
        if (el instanceof SVGElement) {
          var tn = el.tagName.toLowerCase();
          if ((tn === "text" || tn === "tspan") && hasText(el)) fix(el, "fill", false);
          else if (/^(circle|ellipse|path|line|rect|polyline|polygon)$/.test(tn) && !el.closest("defs,marker,pattern,mask,clipPath,.kc-keep")) shape(el);
          else if (tn === "svg" && !el.closest("svg svg") && el.getAttribute("stroke") === "currentColor" && !hasText(el.parentElement)) fix(el, "color", true);
          continue;
        }
        if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName) || hasText(el)) fix(el, "color", false);
      } catch (e) { }
    }
  }
  function resetAll() { Array.from(touched).forEach(restore); touched.clear(); charts(); }
  // Gráficos Chart.js: color de etiquetas y grilla según el modo
  function charts() {
    var C = window.Chart; if (!C || !C.defaults) return;
    var c = mode() === "contrast";
    C.defaults.color = c ? "#000" : "#3f4c5a";
    C.defaults.borderColor = c ? "#555" : "rgba(27,42,58,.16)";
    try { Object.values(C.instances || {}).forEach(function (ch) { ch.update("none"); }); } catch (e) { }
  }

  var pending = new Set(), resets = new Set(), timer = 0, busy = false;
  function queue(n, reset) { pending.add(n); if (reset) resets.add(n); if (!timer) timer = setTimeout(flush, 150); }
  function restore(el) {
    var o = el.__kcOrig || {};
    Object.keys(o).forEach(function (p) { el.style.setProperty(p, o[p][0], o[p][1]); });
    if (o.color) el.style.removeProperty("-webkit-text-fill-color");
    el.__kcOrig = null; touched.delete(el);
  }
  function flush() {
    timer = 0; busy = true;
    var list = Array.from(pending); pending.clear();
    var rs = Array.from(resets); resets.clear();
    if (rs.length) touched.forEach(function (el) { if (rs.some(function (r) { return r === el || (r.contains && r.contains(el)); })) restore(el); });
    list = list.filter(function (n) { return n.isConnected && !list.some(function (o) { return o !== n && o.contains(n); }); });
    list.forEach(function (n) { wrapEmoji(n); scan(n); });
    mo.takeRecords(); busy = false;
  }
  var mo = new MutationObserver(function (recs) {
    if (busy) return;
    recs.forEach(function (r) {
      if (r.type === "attributes") {
        if (r.target === H) { if (r.attributeName === "data-kc-theme") { resetAll(); queue(document.body); } return; }
        if (r.attributeName === "style" && r.target.__kcSet) { r.target.__kcSet = false; return; }
        queue(r.target, true);
      } else if (r.type === "childList") { r.addedNodes.forEach(function (n) { if (n.nodeType === 1) queue(n); else if (n.parentElement) queue(n.parentElement); }); }
      else if (r.type === "characterData" && r.target.parentElement) queue(r.target.parentElement);
    });
  });
  function start() {
    if (window.__kcNoGuard) return;
    charts(); wrapEmoji(document.body); scan(document.body);
    mo.observe(H, { attributes: true, attributeFilter: ["data-kc-theme"] });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "style", "hidden", "open", "disabled", "fill", "stroke", "aria-pressed", "aria-selected"] });
    // fuentes web y gráficos tardíos
    setTimeout(function () { queue(document.body); }, 1200);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.__kcScan = function () { scan(document.body); };
  window.__kcAudit = function () {
    var out = [];
    document.body.querySelectorAll("*").forEach(function (el) {
      if (SKIP[el.tagName] || el.closest("#kc-nav")) return;
      var isSvgText = el instanceof SVGElement && /^(text|tspan)$/i.test(el.tagName);
      if (el instanceof SVGElement && !isSvgText) return;
      if (!(/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(el.tagName) || hasText(el))) return;
      var cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") return;
      var r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
      var fg = parse(isSvgText ? cs.fill : cs.color);
      if (!isSvgText && cs.webkitTextFillColor) fg = parse(cs.webkitTextFillColor);
      if (fg[3] === 0) return;
      var o = opacityOf(el); if (o < 0.05) return;
      var bgs = backgrounds(el.closest("svg") ? el.closest("svg").parentElement : el);
      var need = target(el, cs, false), w = worst(fg, bgs, o, el);
      if (w < need - 0.01) out.push({ tag: el.tagName, id: el.id, cls: String(el.className && el.className.baseVal != null ? el.className.baseVal : el.className).slice(0, 40), text: (el.value || el.textContent || "").trim().slice(0, 40), ratio: +w.toFixed(2), need: need, fg: cs.color, o: +o.toFixed(2) });
    });
    return out;
  };
})();
