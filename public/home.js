// COOL DUDE homepage: Cool Dude talks when tapped, and the arcade section lists
// the newest games. The page works without either.
(function () {
  'use strict';

  var LINES = ['Hey! I’m Cool Dude.', 'Wanna play a game?', 'Got any acorns?', 'See you in Bat City!'];
  var dude = document.getElementById('dude');
  var bubble = document.getElementById('bubble');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var next = 0;
  var timer = null;

  dude.addEventListener('click', function () {
    bubble.textContent = LINES[next];
    next = (next + 1) % LINES.length;
    clearInterval(timer);
    dude.classList.remove('is-open');
    if (calm.matches) return;
    var flaps = 0;
    dude.classList.add('is-open');
    timer = setInterval(function () {
      dude.classList.toggle('is-open');
      if (++flaps >= 7) { clearInterval(timer); dude.classList.remove('is-open'); }
    }, 120);
  });

  var COLORS = ['var(--cd-violet)', '#b3246f', '#3547bd'];
  fetch('/api/games').then(function (r) { return r.json(); }).then(function (games) {
    if (!Array.isArray(games)) return;
    var list = document.getElementById('games');
    var makeTile = list.firstElementChild;
    games.slice(0, 3).forEach(function (game, i) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.className = 'cab';
      a.href = '/arcade#' + encodeURIComponent(game.slug);
      a.style.setProperty('--cab', COLORS[i]);
      if (game.thumbUrl) {
        var img = document.createElement('img');
        img.src = game.thumbUrl;
        img.alt = '';
        a.appendChild(img);
      } else {
        var icon = document.createElement('span');
        icon.className = 'cab-icon';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = '▶\uFE0E';
        a.appendChild(icon);
      }
      var name = document.createElement('span');
      name.className = 'cab-name';
      name.textContent = game.title;
      var go = document.createElement('span');
      go.className = 'cab-go';
      go.textContent = 'Play';
      a.append(name, go);
      li.appendChild(a);
      list.insertBefore(li, makeTile);
    });
  }).catch(function () {});
})();
