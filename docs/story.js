// Portada: la historia avanza con el scroll. Solo corre si <html> lleva la clase "anim" (sin movimiento reducido).
(function () {
  var root = document.documentElement;
  if (!root.classList.contains('anim')) return;
  var story = document.querySelector('.story'), stage = story.querySelector('.story-stage');
  var texts = story.querySelectorAll('.st-text'), shots = story.querySelectorAll('.st-shot');
  var imgs = story.querySelectorAll('.st-shot img'), bars = story.querySelectorAll('.st-bars b');
  var header = document.querySelector('.wbh'), n = shots.length, hdr = 65, waiting = false;
  var HOLD = 0.68; // parte de cada escena en la que no cambia nada
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(v) { return v * v * (3 - 2 * v); }
  function draw() {
    waiting = false;
    var total = story.offsetHeight - stage.offsetHeight;
    var x = clamp((hdr - story.getBoundingClientRect().top) / total) * n;
    var i = Math.min(Math.floor(x), n - 1), f = x - i;
    var t = i < n - 1 ? smooth(clamp((f - HOLD) / (1 - HOLD))) : 0;
    for (var k = 0; k < n; k++) {
      // la captura siguiente entra encima de la actual, asi no hay un punto a media luz
      shots[k].style.opacity = k <= i ? 1 : k === i + 1 ? t : 0;
      var z = clamp((x - k + 0.32) / 1.32);
      imgs[k].style.transform = 'translate3d(' + ((k % 2 ? -1 : 1) * (z - 0.5) * 1.4).toFixed(3) + '%,0,0) scale(' + (1.016 + 0.028 * z).toFixed(4) + ')';
      // los textos no se cruzan: primero sale el que habia y luego entra el nuevo
      var o = k === i ? 1 - clamp(t * 2) : k === i + 1 ? clamp(t * 2 - 1) : 0;
      texts[k].style.opacity = o;
      texts[k].style.transform = 'translateY(' + ((1 - o) * (k > i ? 14 : -14)).toFixed(1) + 'px)';
      texts[k].style.pointerEvents = o > 0.5 ? '' : 'none';
      bars[k].style.transform = 'scaleX(' + clamp(x - k).toFixed(3) + ')';
    }
  }
  function ask() { if (!waiting) { waiting = true; requestAnimationFrame(draw); } }
  function measure() {
    hdr = header ? header.offsetHeight : 0;
    root.style.setProperty('--hdr', hdr + 'px');
    ask();
  }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', measure);
  addEventListener('pageshow', measure);
  addEventListener('load', measure);
  measure();
})();
