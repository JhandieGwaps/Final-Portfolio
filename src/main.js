// Entry point. Styles are linked from index.html so they load without a flash.

const root = document.documentElement;
const $ = (id) => document.getElementById(id);

/* ---------------------------------------------------------------
   Problem counter
---------------------------------------------------------------- */
function initProblemCounter() {
  const out = $('n');
  const msg = $('msg');
  const meter = $('mf');
  let count = 3;

  function render() {
    out.textContent = count;
    msg.textContent =
      count === 0 ? 'All solved. Suspicious.'
      : count <= 5 ? 'Manageable.'
      : count <= 10 ? 'Getting heavy.'
      : 'Send coffee.';
    meter.style.width = Math.min(100, count * 8) + '%';
  }

  $('solve').onclick = () => { count = Math.max(0, count - 1); render(); };
  $('add').onclick = () => { count++; render(); };
  render();
}

/* ---------------------------------------------------------------
   Certificate lightbox
---------------------------------------------------------------- */
function initCertificateDialog() {
  const dialog = $('dlg');
  const dialogImg = $('dimg');

  document.querySelectorAll('.proj').forEach((card) => {
    card.onclick = () => {
      const img = card.querySelector('img');
      dialogImg.src = img.src;
      dialogImg.alt = img.alt;
      dialog.showModal();
    };
  });

  $('x').onclick = () => dialog.close();
  dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
}

/* ---------------------------------------------------------------
   Dark / light theme toggle (remembers the choice)
---------------------------------------------------------------- */
function initTheme() {
  const button = $('theme');

  function setTheme(theme, save) {
    root.setAttribute('data-theme', theme);
    button.setAttribute('aria-label', 'Switch to ' + (theme === 'dark' ? 'light' : 'dark') + ' mode');
    if (save) {
      try { localStorage.setItem('theme', theme); } catch (e) { /* storage unavailable */ }
    }
  }

  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) { /* storage unavailable */ }

  setTheme(
    saved || (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
  );

  button.onclick = () => {
    setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark', true);
  };
}

/* ---------------------------------------------------------------
   Scroll reveal + active nav link
---------------------------------------------------------------- */
function initScrollEffects() {
  document.querySelectorAll('.sec,.facts,.quote').forEach((el) => el.classList.add('rv'));

  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.rv').forEach((el) => el.classList.add('in'));
    return;
  }

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.rv').forEach((el) => revealObserver.observe(el));

  const links = {};
  document.querySelectorAll('nav a').forEach((a) => {
    links[a.getAttribute('href').slice(1)] = a;
  });

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        Object.values(links).forEach((l) => l.classList.remove('on'));
        if (links[entry.target.id]) links[entry.target.id].classList.add('on');
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px' });

  Object.keys(links).forEach((id) => {
    const section = $(id);
    if (section) sectionObserver.observe(section);
  });
}

/* ---------------------------------------------------------------
   Scroll progress bar + back-to-top button
---------------------------------------------------------------- */
function initScrollUI() {
  const bar = $('pg');
  const topBtn = $('top');

  addEventListener('scroll', () => {
    const h = document.documentElement;
    const max = h.scrollHeight - innerHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    topBtn.classList.toggle('show', h.scrollTop > 600);
  }, { passive: true });

  topBtn.onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------------------------------------------------------------
   Intro splash screen + barking robot dog
---------------------------------------------------------------- */
function initIntro() {
  const intro = $('intro');
  if (!intro) return;

  // --- splash open / close ---
  root.classList.add('lock');
  const goBtn = $('go');
  goBtn.focus({ preventScroll: true });

  function openSite() {
    intro.classList.add('out');
    root.classList.remove('lock');
    scrollTo(0, 0);
  }

  goBtn.onclick = openSite;
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !intro.classList.contains('out')) openSite();
  });

  // --- bark sound (Web Audio) ---
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let pending = false;
  const dog = document.querySelector('.i-dog');
  const dogImg = $('iimg');
  const bubble = dog.querySelector('.say');

  function bark(t) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(190, t + 0.16);
    filter.type = 'bandpass';
    filter.Q.value = 2.2;
    filter.frequency.setValueAtTime(950, t);
    filter.frequency.exponentialRampToValueAtTime(500, t + 0.16);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.7, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);

    // short noise burst for the "snap" of the bark
    const len = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);

    const noise = ctx.createBufferSource();
    const noiseFilter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();
    noise.buffer = buffer;
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 1500;
    noiseGain.gain.value = 0.3;
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(t);
  }

  function schedule() {
    const t = ctx.currentTime + 0.05;
    bark(t);
    bark(t + 0.36);
    bark(t + 0.72);

    dogImg.classList.remove('bk');
    void dogImg.offsetWidth; // restart the CSS animation
    dogImg.classList.add('bk');

    bubble.classList.add('on');
    setTimeout(() => bubble.classList.remove('on'), 1500);
  }

  function woof() {
    if (!AudioCtx || pending) return;
    pending = true;
    try {
      if (!ctx) ctx = new AudioCtx();
      ctx.resume().then(() => {
        schedule();
        setTimeout(() => { pending = false; }, 1500);
      });
    } catch (e) {
      pending = false;
    }
  }

  dog.onclick = woof;
  dog.style.cursor = 'pointer';

  // Try to bark automatically; if the browser blocks audio, wait for the first interaction.
  if (AudioCtx) {
    setTimeout(() => {
      try { ctx = ctx || new AudioCtx(); } catch (e) { return; }
      if (ctx.state === 'running') {
        woof();
      } else {
        const onFirstInput = () => {
          removeEventListener('pointerdown', onFirstInput);
          removeEventListener('keydown', onFirstInput);
          woof();
        };
        addEventListener('pointerdown', onFirstInput);
        addEventListener('keydown', onFirstInput);
      }
    }, 1300);
  }
}

initProblemCounter();
initCertificateDialog();
initTheme();
initScrollEffects();
initScrollUI();
initIntro();
