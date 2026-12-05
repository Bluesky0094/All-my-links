(() => {
  const intro = document.querySelector('#inizio');
  const services = document.querySelector('#servizi');
  const sites = document.querySelector('#siti');
  const panels = [intro, services, sites];
  const stage = document.querySelector('main');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let active;
  let animations = [];
  let sequence = 0;
  let pauseMotion = false;
  try { pauseMotion = localStorage.getItem('sc-motion-paused') === 'true'; } catch {}

  window.addEventListener('sc-motion-change', event => { pauseMotion = event.detail; });
  window.addEventListener('storage', event => {
    if (event.key === 'sc-motion-paused') pauseMotion = event.newValue === 'true';
  });

  function showPanel() {
    const hash = location.hash;
    const oldSections = ['#profilo', '#design', '#video', '#web', '#tech', '#turismo', '#esperienze', '#progetti', '#contatti'];
    if (oldSections.includes(hash)) {
      location.replace('profilo.html' + hash);
      return;
    }
    const next = hash === '#competenze' ? services : panels.find(panel => '#' + panel.id === hash) || intro;
    if (next === active) return;
    const previous = active;
    active = next;
    const version = ++sequence;
    for (const animation of animations) animation.cancel();
    animations = [];
    stage.classList.remove('in-motion');
    for (const panel of panels) {
      panel.classList.remove('departing');
      panel.hidden = panel !== next;
      panel.inert = panel !== next;
    }
    if (!previous) return;
    next.querySelector('h1, h2').focus({preventScroll: true});
    window.scrollTo(0, 0);
    if (reduced.matches || pauseMotion || !next.animate) return;

    const direction = panels.indexOf(next) > panels.indexOf(previous) ? -1 : 1;
    previous.hidden = false;
    previous.classList.add('departing');
    stage.classList.add('in-motion');
    const slide = (panel, from, to) => panel.animate([
      {transform: 'translateX(' + from + '%)'},
      {transform: 'translateX(' + to + '%)'}
    ], {duration: 530, easing: 'cubic-bezier(.25,.76,.24,1)', fill: 'both'});
    animations = [slide(previous, 0, 105 * direction), slide(next, -105 * direction, 0)];
    Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (version !== sequence) return;
      previous.hidden = true;
      previous.classList.remove('departing');
      stage.classList.remove('in-motion');
      for (const animation of animations) animation.cancel();
      animations = [];
    });
  }

  window.addEventListener('hashchange', showPanel);
  showPanel();
})();

const demo = document.querySelector('#demo');
const form = demo.querySelector('form');
const statusLine = form.querySelector('[role=status]');
const submit = form.querySelector('[type=submit]');
const local = ['localhost','127.0.0.1'].includes(location.hostname);
let widget;
document.querySelector('#request-demo').addEventListener('click', event => {
  event.preventDefault();
  demo.showModal();
  if (local) {
    statusLine.textContent = 'Anteprima locale. Nessuna email verrà inviata.';
    return;
  }
  if (widget !== undefined || document.querySelector('#turnstile-loader')) return;
  submit.disabled = true;
  const script = document.createElement('script');
  script.id = 'turnstile-loader';
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.onload = () => {
    widget = turnstile.render('#verification', {
      sitekey:'0x4AAAAAAGhbMEZzp4LDjDoe', action:'demo', size:'flexible',
      callback: () => { submit.disabled = false; },
      'expired-callback': () => { submit.disabled = true; },
      'error-callback': () => { statusLine.textContent = 'Verifica non riuscita. Riprova.'; }
    });
  };
  script.onerror = () => {
    script.remove();
    statusLine.textContent = 'Verifica non disponibile. Riapri il modulo o usa il link Email a fondo pagina.';
  };
  document.head.append(script);
});
demo.querySelector('[type="button"]').onclick = () => demo.close();
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (local || submit.disabled || widget === undefined) return;
  submit.disabled = true;
  statusLine.textContent = 'Invio in corso…';
  const {nome,email,messaggio} = Object.fromEntries(new FormData(form));
  try {
    const response = await fetch('https://api.madebysc.com/demo', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({nome:nome.trim(),email,messaggio,token:turnstile.getResponse(widget)})
    });
    if (response.status !== 204) throw new Error();
    form.reset();
    statusLine.textContent = 'Richiesta inviata. Ti risponderò via email.';
  } catch {
    statusLine.textContent = 'Invio non confermato. Riprova o usa il link Email a fondo pagina.';
  } finally { turnstile.reset(widget); }
});
