/* Simuladores de Física KC: protección básica contra copia.
   Disuasión: no impide que alguien con conocimientos técnicos guarde la página. */
(function () {
  function editable(t) {
    if (!t || !t.closest) return false;
    return !!t.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], #kc-copy-ta');
  }
  var d = document;
  d.addEventListener('contextmenu', function (e) { if (!editable(e.target)) e.preventDefault(); }, true);
  d.addEventListener('selectstart', function (e) { if (!editable(e.target)) e.preventDefault(); }, true);
  d.addEventListener('dragstart', function (e) { var t = e.target; if (t && (t.tagName === 'IMG' || t.tagName === 'A' || t.tagName === 'svg')) e.preventDefault(); }, true);
  ['copy', 'cut'].forEach(function (ev) {
    d.addEventListener(ev, function (e) { if (!editable(e.target) && !editable(d.activeElement)) e.preventDefault(); }, true);
  });
  d.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (mod && (k === 's' || k === 'u' || k === 'p')) { e.preventDefault(); return; }
    if (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) { e.preventDefault(); return; }
    if (k === 'f12') { e.preventDefault(); return; }
    if (mod && (k === 'c' || k === 'x' || k === 'a') && !editable(e.target)) e.preventDefault();
  }, true);
  var imgs = d.getElementsByTagName('img');
  function lock() { for (var i = 0; i < imgs.length; i++) imgs[i].setAttribute('draggable', 'false'); }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', lock); else lock();
})();
