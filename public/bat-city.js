const watch = document.querySelector('#watch');
const player = document.querySelector('#player');
const video = player.querySelector('video');
const fallback = player.querySelector('p');
const main = document.querySelector('main');
const stage = document.querySelector('.stage');
const slides = Array.from(stage.querySelectorAll('img'));
const info = document.querySelector('#info');
const dots = Array.from(main.querySelectorAll('.dot'));
// Extend the same poster behind its edges on unusually shaped screens.
slides.forEach(img => {
  const backdrop = () => img.parentElement.style.setProperty('--art', 'url("' + img.currentSrc + '")');
  img.addEventListener('load', backdrop);
  if (img.complete) backdrop();
});
let index = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function schedule() {
  main.classList.toggle('holding', reducedMotion.matches || document.hidden || player.open || info.open || watch.matches(':focus-visible'));
}
function show(at) {
  index = (at + slides.length) % slides.length;
  slides.forEach((slide,i) => {
    slide.setAttribute('aria-hidden',i !== index);
    if (i === index) dots[i].setAttribute('aria-current','true');
    else dots[i].removeAttribute('aria-current');
  });
  schedule();
}
dots.forEach((dot,i) => {
  dot.onclick = () => show(i);
  dot.onanimationend = () => { if (i === index) show(i+1) };
});
reducedMotion.addEventListener('change',schedule);
document.addEventListener('visibilitychange',schedule);
document.addEventListener('keydown',e => {
  if (player.open || info.open) return;
  if (e.key === 'ArrowLeft') show(index-1);
  if (e.key === 'ArrowRight') show(index+1);
});
let down;
stage.onpointerdown = e => { down = watch.contains(e.target) ? undefined : e.clientX };
stage.onpointercancel = () => { down = undefined };
stage.onpointerup = e => {
  if (down === undefined) return;
  const dx = e.clientX - down;
  down = undefined;
  if (Math.abs(dx) > 45) show(index + (dx < 0 ? 1 : -1));
};
for (const event of ['focus','blur']) watch.addEventListener(event,schedule);
show(index);
function panel(title,copy) {
  info.querySelector('h2').textContent = title;
  info.querySelector('p').textContent = copy;
  info.showModal();
  schedule();
}
document.querySelector('#about').onclick = () => panel('Grand Theft Acorn: Bat City',
  'Cool Dude is a flying squirrel with a family to feed. His first job? Dig a half-empty bottle of Arctic Slime out of the BowieMart dumpster and bring it to Big Trashie for ten acorns.');
info.onclose = schedule;
video.addEventListener('error', () => { fallback.hidden = false });
watch.onclick = () => {
  fallback.hidden = !video.error;
  player.showModal();
  schedule();
  if (video.currentTime) video.currentTime = 0;
  video.play().catch(error => {
    if (player.open && error.name === 'NotSupportedError') fallback.hidden = false;
  });
};
player.querySelector('.close').onclick = () => player.close();
player.onclick = event => {
  if (event.target === player) player.close();
};
player.onclose = () => {
  video.pause();
  video.currentTime = 0;
  watch.focus();
  schedule();
};
