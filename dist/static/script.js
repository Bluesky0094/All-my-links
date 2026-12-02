const copyEmail = document.querySelector('[data-copy-email]');
const email = document.querySelector('.contact-list a[href^="mailto:"]');
const status = document.querySelector('[data-copy-status]');
copyEmail.hidden = false;
copyEmail.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(email.textContent.trim());
    status.textContent = 'Email copiata.';
  } catch {
    status.textContent = 'Puoi copiare l’indirizzo email qui sopra.';
  }
});

const viewer = document.querySelector('.shot-viewer');
const fullShot = viewer.querySelector('img');
const viewerDots = viewer.querySelector('.shot-dots');
let viewerGallery = null;
let opener = null;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const slideAnimations = new WeakMap();

const animationRequests = new WeakMap();
let viewerRender = 0;

function animateSlide(image, direction) {
  slideAnimations.get(image)?.cancel();
  animationRequests.delete(image);
  if (!direction || reducedMotion.matches || typeof image.animate !== 'function') return;
  const request = {};
  animationRequests.set(image, request);

  function play() {
    if (animationRequests.get(image) !== request || reducedMotion.matches ||
        image.closest('a')?.hidden || image.closest('dialog:not([open])')) return;
    slideAnimations.set(image, image.animate([
      { transform: 'translateX(' + direction * 44 + 'px)', opacity: .68 },
      { transform: 'translateX(0)', opacity: 1 }
    ], { duration: 250, easing: 'cubic-bezier(.22, .72, .24, 1)' }));
  }

  if (image.complete && image.naturalWidth) play();
  else if (typeof image.decode === 'function') {
    image.loading = 'eager';
    image.decode().then(play, () => {});
  } else image.addEventListener('load', play, { once: true });
}

function addSwipe(target, move) {
  let start = null;
  target.addEventListener('touchstart', event => {
    const touch = event.touches[0];
    start = event.touches.length === 1 ? { id: touch.identifier, x: touch.clientX, y: touch.clientY } : null;
  }, { passive: true });
  target.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  target.addEventListener('touchend', event => {
    const touch = start && Array.from(event.changedTouches).find(point => point.identifier === start.id);
    if (!touch || event.touches.length) { start = null; return; }
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    start = null;
    if (Math.abs(dx) < 38 || Math.abs(dx) < 1.4 * Math.abs(dy)) return;
    if (event.cancelable) event.preventDefault();
    move(dx < 0 ? 1 : -1);
  }, { passive: false });
}

function makeDots(container, count, select) {
  const buttons = Array.from({ length: count }, (_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Immagine ' + (index + 1) + ' di ' + count);
    button.addEventListener('click', () => select(index));
    return button;
  });
  container.replaceChildren(...buttons);
  return buttons;
}

function markCurrent(buttons, index) {
  Array.from(buttons).forEach((button, i) => {
    if (i === index) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
}

function updateViewer(direction = 0) {
  const slide = viewerGallery.slide();
  const version = ++viewerRender;
  function show() {
    if (version !== viewerRender) return;
    fullShot.src = slide.href;
    fullShot.alt = slide.querySelector('img').alt;
    animateSlide(fullShot, direction);
  }
  if (direction && !reducedMotion.matches) {
    // Leave the previous picture visible on a slow first swipe.
    const next = new Image();
    next.src = slide.href;
    if (typeof next.decode === 'function') next.decode().then(show, show);
    else show();
  } else show();
  viewer.querySelector('#shot-title').textContent = slide.dataset.caption;
  viewer.querySelector('.shot-status').textContent = slide.dataset.caption + ' · ' + (viewerGallery.index() + 1) + ' di ' + viewerGallery.count;
  markCurrent(viewerDots.children, viewerGallery.index());
}

for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const media = gallery.querySelector('.project-media');
  const slides = [...media.children];
  const controls = gallery.querySelector('.trip-controls');
  const [previous, next] = controls.querySelectorAll('button');
  const counter = controls.querySelector('span');
  const enlarge = gallery.querySelector('.enlarge-shot');
  let current = 0;
  const dots = document.createElement('div');
  dots.className = 'gallery-dots';
  dots.setAttribute('role', 'group');
  dots.setAttribute('aria-label', 'Scegli un’immagine');
  gallery.append(dots);
  const buttons = makeDots(dots, slides.length, select);
  const model = { slide: () => slides[current], index: () => current, count: slides.length, move };

  function select(index, direction = Math.sign(index - current)) {
    const nextIndex = (index + slides.length) % slides.length;
    const motion = nextIndex === current ? 0 : direction;
    slides[current].hidden = true;
    current = nextIndex;
    const slide = slides[current];
    slide.hidden = false;
    counter.textContent = enlarge ? slide.dataset.caption : gallery.dataset.gallery + ' ' + (current + 1) + ' di ' + slides.length;
    if (enlarge) enlarge.href = slide.href;
    markCurrent(buttons, current);
    if (viewerGallery === model && viewer.open) updateViewer(motion);
    else animateSlide(slide.querySelector('img'), motion);
  }
  function move(step) { select(current + step, step); }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  addSwipe(media, move);
  gallery.addEventListener('click', event => {
    const link = event.target.closest('.project-media a, .enlarge-shot');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || typeof viewer.showModal !== 'function') return;
    event.preventDefault();
    opener = link;
    viewerGallery = model;
    makeDots(viewerDots, slides.length, select);
    updateViewer();
    viewer.showModal();
  });
  controls.hidden = false;
  select(0);
}

viewer.querySelector('.shot-previous').addEventListener('click', () => viewerGallery?.move(-1));
viewer.querySelector('.shot-next').addEventListener('click', () => viewerGallery?.move(1));
addSwipe(viewer.querySelector('.shot-frame'), step => viewerGallery?.move(step));
viewer.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    viewerGallery?.move(event.key === 'ArrowLeft' ? -1 : 1);
  }
});
viewer.addEventListener('close', () => {
  viewerRender++;
  animationRequests.delete(fullShot);
  slideAnimations.get(fullShot)?.cancel();
  (opener?.hidden ? viewerGallery?.slide() : opener)?.focus({ preventScroll: true });
  viewerGallery = null;
  opener = null;
});
