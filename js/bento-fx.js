/* 纯视觉弹簧反馈：不修改任何工具数据，也不依赖按钮文字 */
(function () {
  'use strict';
  var reduceMq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  function reduced() { return !!(reduceMq && reduceMq.matches); }

  function popPane(sel) {
    if (reduced() || !Element.prototype.animate) return;
    var pane = document.querySelector(sel);
    if (pane) {
      pane.animate([
        { scale: '1 1' },
        { scale: '1.018 0.985' },
        { scale: '1 1' }
      ], { duration: 360, easing: 'cubic-bezier(.2, .8, .3, 1.2)' });
    }
  }

  function onClick(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  }

  onClick('run', function () {
    setTimeout(function () {
      var out = document.getElementById('out');
      if (out && out.value.trim()) popPane('.p-out');
    }, 40);
  });
  onClick('enc', function () { popPane('.p-in'); setTimeout(function () { popPane('.p-out'); }, 90); });
  onClick('dec', function () { popPane('.p-out'); setTimeout(function () { popPane('.p-in'); }, 90); });
  onClick('demo', function () { popPane('.p-in'); setTimeout(function () { popPane('.p-out'); }, 90); });

  var puck = document.querySelector('.swap-puck');
  if (puck) {
    puck.addEventListener('click', function () {
      popPane('.p-in');
      popPane('.p-out');
      if (reduced() || !puck.animate) return;
      puck.animate([
        { rotate: '0deg', scale: '1' },
        { rotate: '-12deg', scale: '0.9' },
        { rotate: '0deg', scale: '1' }
      ], { duration: 320, easing: 'ease-out' });
    });
  }
})();
