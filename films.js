// The app's screens in motion. Each .shot holds a still picture; its film lies on top once it has loaded.
// A film plays when it can be seen, once, and stays on its last frame. One button per group: Pause, Play again.
// Nothing plays by itself for people who asked their device for less motion or less data.
(function () {
  var groups = document.querySelectorAll('[data-films]');
  if (!groups.length || !('IntersectionObserver' in window)) return;
  var words = {en: ['Pause', 'Play', 'Play again'], de: ['Pause', 'Abspielen', 'Noch einmal'], pl: ['Pauza', 'Odtwórz', 'Jeszcze raz'], nl: ['Pauze', 'Afspelen', 'Nog een keer']}[document.documentElement.lang.slice(0, 2)] || ['Pause', 'Play', 'Play again'];
  var icons = ['<path d="M4 2.500v11M12 2.500v11" stroke-width="3"/>', '<path d="M4.500 2.500v11l8.500-5.500z" fill="currentColor"/>', '<path d="M3 3v4h4M3.400 7A5.500 5.500 0 1 1 2.700 9.500"/>'];
  var quiet = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);

  groups.forEach(function (box) {
    var how = box.getAttribute('data-films');   // together, in turn, or each by itself
    var films = [].map.call(box.querySelectorAll('.shot'), function (shot) { return {shot: shot, seen: false, ready: false, done: false, video: null}; });
    var held = !!quiet, asked = false;           // held: waiting for a tap on the button
    var button = document.createElement('button');
    button.type = 'button'; button.className = 'films-button';
    (box.hasAttribute('data-inside') ? box : box.parentNode).insertBefore(button, box.hasAttribute('data-inside') ? null : box.nextSibling);
    button.hidden = !quiet;

    function label() {
      var all = films.every(function (f) { return f.done; });
      var on = films.some(function (f) { return f.video && !f.video.paused && !f.done; });
      // between two films of a group nothing moves for a moment; that is not a pause
      if (!on && !all && !held && films.some(function (f) { return f.seen && !f.done; })) return;
      var n = on ? 0 : held && !all ? 1 : 2;
      if (button.dataset.n !== String(n)) {
        button.dataset.n = n;
        button.innerHTML = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[n] + '</svg>' + words[n];
      }
      button.hidden = false;
    }
    function load(f) {
      if (f.video) return;
      var img = f.shot.querySelector('img'), v = f.video = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.playsInline = true; v.preload = 'auto'; v.tabIndex = -1;
      v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.setAttribute('aria-hidden', 'true'); v.disableRemotePlayback = true;
      v.src = img.getAttribute('src').replace('/screens/', '/films/').replace(/[^\/]+\.webp/, f.shot.getAttribute('data-film') + '.mp4');
      v.addEventListener('canplay', function () { if (f.ready) return; f.ready = true; go(); });
      v.addEventListener('playing', function () { v.classList.add('on'); label(); });
      v.addEventListener('loadeddata', function () { if (!quiet) v.classList.add('on'); });
      v.addEventListener('pause', label);
      v.addEventListener('timeupdate', function () { if (how === 'turn') go(); });
      v.addEventListener('ended', function () { f.done = true; label(); go(); });
      v.addEventListener('error', function () { v.remove(); f.done = f.ready = f.failed = true; if (films.every(function (x) { return x.failed; })) button.remove(); });
      f.shot.appendChild(v);
    }
    function play(f) {
      if (!f.video || !f.video.paused || f.video.ended || f.failed) return;
      var p = f.video.play();
      // a phone that saves power does not start films by itself: the still picture stays, and the button starts it
      if (p) p.catch(function (e) { if (e && e.name === 'AbortError') return; if (!asked) f.video.classList.remove('on'); held = true; label(); });
    }
    function go() {
      if (held) return;
      var open = films.filter(function (f) { return !f.done && !f.failed; });
      if (how === 'together') {
        if (open.length && open.every(function (f) { return f.ready; }) && open.some(function (f) { return f.seen; })) open.forEach(play);
        return;
      }
      for (var i = 0; i < films.length; i++) {
        var f = films[i];
        if (f.done || f.failed || !f.seen) continue;
        if (f.ready) play(f);
        // in turn: the next one starts just before this one ends
        if (how === 'turn' && !(f.ready && f.video.duration - f.video.currentTime < 1.300)) break;
      }
    }
    button.onclick = function () {
      asked = true;
      if (button.dataset.n === '0') { held = true; films.forEach(function (f) { if (f.video) f.video.pause(); }); label(); return; }
      if (button.dataset.n === '2') films.forEach(function (f) { if (f.failed || !f.video) return; f.done = false; f.video.pause(); f.video.currentTime = 0; });
      held = false; films.forEach(load); go();
    };
    var near = new IntersectionObserver(function (list) {
      if (!list.some(function (e) { return e.isIntersecting; })) return;
      near.disconnect(); if (!quiet) films.forEach(load);
    }, {rootMargin: '900px 300px'});
    var seen = new IntersectionObserver(function (list) {
      list.forEach(function (e) {
        films.forEach(function (f) {
          if (f.shot !== e.target) return;
          f.seen = e.intersectionRatio > .45 || (e.intersectionRatio > .25 && e.intersectionRect.height > innerHeight * .6);
          if (e.intersectionRatio < .15 && f.video && !f.done) f.video.pause();
        });
      });
      go();
    }, {threshold: [0, .15, .3, .46, .7, .95]});
    films.forEach(function (f) { near.observe(f.shot); seen.observe(f.shot); });
    if (quiet) { button.dataset.n = ''; label(); }
  });
})();
