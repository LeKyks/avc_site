const photos = [
  "./image Lorette/Capture d'écran 2024-01-29 203438.png",
  "./image Lorette/Capture d'écran 2024-02-03 144413.png",
  "./image Lorette/Capture d'écran 2024-02-18 212856.png",
  "./image Lorette/Capture d'écran 2024-06-11 202425.png",
  "./image Lorette/Capture d'écran 2024-08-20 221330.png",
  "./image Lorette/Capture d'écran 2024-08-20 221423.png",
  "./image Lorette/WhatsApp Image 2026-12-06 at 13.25.33.jpeg",
  "./image Lorette/WhatsApp Image 2026-12-06 at 13.26.42 (1).jpeg",
  "./image Lorette/WhatsApp Image 2026-12-06 at 13.26.42.jpeg"

];
const nightFlashPhoto = "./image Lorette/WhatsApp Image 2026-12-06 at 13.25.33.jpeg";
const words = ['LORETTE', 'joyeux', '6 DÉCEMBRE', '♥', 'anniversaire', '✷', 'YEAH', '✿', '♡', '✦', 'youpi !', '✳', 'LORETTE', '♥','tu','vas','reussir','tes','exams'];
const nightWords = ['LORETTE', 'minuit', '06 • 12', '☾', 'caca', '✝', 'grinch', '☽', 'syphilis', '✶', 'ricrac', '✳'];
const viewport = document.querySelector('#viewport');
const world = document.querySelector('#world');
const decorations = document.querySelector('#decorations');
const effects = document.querySelector('#effects');
const portalPhoto = document.querySelector('#portal-photo');
const status = document.querySelector('#status');
const themeColor = document.querySelector('meta[name="theme-color"]');
const motionToggle = document.querySelector('#motion-toggle');
const soundToggle = document.querySelector('#sound-toggle');
const controls = document.querySelector('.controls');
const zoomJoke = document.querySelector('#zoom-joke');
const wishDialog = document.querySelector('#wish-dialog');
const wish = document.querySelector('#wish');
const wishStatus = document.querySelector('#wish-status');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let paused = reducedMotion.matches;
let scale = Math.min(1, Math.max(.45, window.innerWidth / 1450));
let x = window.innerWidth / 2 - 1400 * scale;
let y = window.innerHeight / 2 - 1050 * scale;
const pointers = new Map();
let pinch = null;
let moved = false;
let dimension = 0;
let springAnimation = null;
let jokeAnimation = null;
let jokeTimer = null;
let nightFlashTimer = null;
let audioContext = null;
let audioVolume = null;
let soundTimer = null;
let soundEnabled = false;
let noteIndex = 0;
const random = (min, max) => min + Math.random() * (max - min);
const pick = (items) => items[Math.floor(Math.random() * items.length)];
const minimumScale = () => Math.min(2.4, Math.max(innerWidth / 2800, innerHeight / 2200) * .65);

function render() {
  scale = Math.max(scale, minimumScale());
  const width = 2800 * scale;
  const height = 2200 * scale;
  const visibleX = Math.min(64, innerWidth / 2, width / 2);
  const visibleY = Math.min(64, innerHeight / 2, height / 2);
  x = Math.max(visibleX - width, Math.min(innerWidth - visibleX, x));
  y = Math.max(visibleY - height, Math.min(innerHeight - visibleY, y));
  world.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
}

function fillWorld() {
  decorations.replaceChildren();
  for (let i = 0; i < 50; i++) {
    const item = document.createElement('span');
    const isPhoto = i < 12;
    item.className = `decoration ${isPhoto ? 'decor-photo' : i % 3 ? 'decor-word' : 'decor-symbol'}`;
    item.style.left = `${random(80, 2600)}px`;
    item.style.top = `${random(70, 2050)}px`;
    item.style.setProperty('--angle', `${random(-40, 40)}deg`);
    item.style.setProperty('--duration', `${random(3, 9)}s`);
    item.style.setProperty('--delay', `${random(-8, 0)}s`);
    if (isPhoto) {
      item.style.setProperty('--size', `${random(100, 220)}px`);
      const image = document.createElement('img');
      image.src = photos[(i + dimension) % photos.length];
      image.alt = '';
      item.append(image);
    } else {
      item.dataset.dayText = pick(words);
      item.dataset.nightText = pick(nightWords);
      item.textContent = document.body.classList.contains('dark') ? item.dataset.nightText : item.dataset.dayText;
      item.style.fontSize = `${random(35, 125)}px`;
    }
    decorations.append(item);
  }
  portalPhoto.src = photos[dimension % photos.length];
}

function setMotion(value) {
  paused = value;
  document.body.classList.toggle('paused', paused);
  motionToggle.setAttribute('aria-pressed', String(paused));
  motionToggle.setAttribute('aria-label', paused ? 'Reprendre les animations' : 'Mettre en pause les animations');
  motionToggle.textContent = paused ? '▶' : 'Ⅱ';
  if (paused) {
    effects.replaceChildren();
    window.clearTimeout(nightFlashTimer);
    nightFlashTimer = null;
    springAnimation?.cancel();
    jokeAnimation?.cancel();
  } else if (document.body.classList.contains('dark')) {
    scheduleNightPhotoBurst();
  }
}

function playSoundtrackNote() {
  const dark = document.body.classList.contains('dark');
  const melody = dark
    ? [110, 116.54, 146.83, 130.81, 110, 164.81, 146.83, 116.54]
    : [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46, 659.25, 783.99, 987.77, 783.99, 698.46, 659.25, 587.33, 523.25];
  const now = audioContext.currentTime;
  const tone = (frequency, type, volume, duration) => {
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    envelope.gain.setValueAtTime(.001, now);
    envelope.gain.exponentialRampToValueAtTime(volume, now + .06);
    envelope.gain.exponentialRampToValueAtTime(.001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(audioVolume);
    oscillator.start(now);
    oscillator.stop(now + duration + .02);
  };
  tone(melody[noteIndex % melody.length], dark ? 'sine' : 'triangle', dark ? .28 : .18, dark ? 1.1 : .42);
  if (noteIndex % 4 === 0) {
    const bass = dark ? [55, 58.27] : [261.63, 220, 174.61, 196];
    tone(bass[Math.floor(noteIndex / 4) % bass.length], 'sine', .09, 1.8);
  }
  noteIndex++;
}

function playWhoosh() {
  if (!soundEnabled || !audioContext || audioContext.state !== 'running') return;
  const now = audioContext.currentTime;
  const duration = .32;
  const buffer = audioContext.createBuffer(1, Math.floor(audioContext.sampleRate * duration), audioContext.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const envelope = audioContext.createGain();
  source.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1100, now);
  filter.frequency.exponentialRampToValueAtTime(180, now + duration);
  envelope.gain.setValueAtTime(.001, now);
  envelope.gain.exponentialRampToValueAtTime(.55, now + .035);
  envelope.gain.exponentialRampToValueAtTime(.001, now + duration);
  source.connect(filter);
  filter.connect(envelope);
  envelope.connect(audioVolume);
  source.start(now);
  source.stop(now + duration);
}

async function toggleSound() {
  soundToggle.disabled = true;
  try {
    if (soundEnabled) {
      window.clearInterval(soundTimer);
      audioVolume.gain.setValueAtTime(0, audioContext.currentTime);
      soundEnabled = false;
      status.textContent = 'Musique et effets sonores arrêtés.';
    } else {
      if (!audioContext) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) throw new Error('AudioContext indisponible');
        const context = new AudioContext();
        const volume = context.createGain();
        volume.connect(context.destination);
        audioContext = context;
        audioVolume = volume;
      }
      await audioContext.resume();
      if (audioContext.state !== 'running') throw new Error('Le navigateur a bloqué le son');
      audioVolume.gain.setValueAtTime(.15, audioContext.currentTime);
      noteIndex = 0;
      playSoundtrackNote();
      soundTimer = window.setInterval(playSoundtrackNote, 480);
      soundEnabled = true;
      status.textContent = 'Musique et effets sonores activés.';
    }
    soundToggle.setAttribute('aria-pressed', String(soundEnabled));
    soundToggle.setAttribute('aria-label', soundEnabled ? 'Couper la musique et les effets sonores' : 'Activer la musique et les effets sonores');
    soundToggle.title = soundEnabled ? 'Couper la musique et les effets sonores' : 'Activer la musique et les effets sonores';
  } catch (error) {
    console.error('Impossible de modifier la musique :', error);
    status.textContent = 'Impossible de lancer la musique sur cet appareil.';
  } finally {
    soundToggle.disabled = false;
  }
}

function spawnEffect(clientX, clientY, photo = false) {
  if (paused) return;
  const effect = document.createElement('span');
  effect.className = photo ? 'effect effect-photo' : 'effect';
  effect.style.left = `${clientX}px`;
  effect.style.top = `${clientY}px`;
  effect.style.setProperty('--size', `${random(30, 95)}px`);
  if (photo) {
    const image = document.createElement('img');
    image.src = pick(photos);
    image.alt = '';
    effect.append(image);
  } else effect.textContent = pick(document.body.classList.contains('dark') ? nightWords : words);
  effects.append(effect);
  window.setTimeout(() => effect.remove(), 2500);
}

function spawnNightPhoto() {
  const effect = document.createElement('span');
  effect.className = 'effect effect-photo effect-night-photo';
  effect.style.left = `${random(45, innerWidth - 45)}px`;
  effect.style.top = `${random(70, innerHeight - 100)}px`;
  const image = document.createElement('img');
  image.src = nightFlashPhoto;
  image.alt = '';
  effect.append(image);
  effects.append(effect);
  window.setTimeout(() => effect.remove(), 950);
  playWhoosh();
}

function scheduleNightPhotoBurst() {
  if (paused || !document.body.classList.contains('dark')) {
    nightFlashTimer = null;
    return;
  }
  let remaining = 3;
  const flash = () => {
    if (paused || !document.body.classList.contains('dark')) {
      nightFlashTimer = null;
      return;
    }
    spawnNightPhoto();
    remaining--;
    nightFlashTimer = window.setTimeout(remaining ? flash : scheduleNightPhotoBurst, remaining ? 180 : 1800);
  };
  flash();
}

function nextDimension() {
  springAnimation?.cancel();
  if (!paused && !reducedMotion.matches) {
    const transition = document.createElement('img');
    transition.src = portalPhoto.src;
    transition.alt = '';
    transition.className = 'zoom-portal';
    document.body.append(transition);
    window.setTimeout(() => transition.remove(), 1400);
  }
  dimension++;
  document.body.dataset.dimension = String(dimension % 3);
  fillWorld();
  scale = Math.min(1, Math.max(.45, window.innerWidth / 1450));
  x = window.innerWidth / 2 - 1400 * scale;
  y = window.innerHeight / 2 - 1050 * scale;
  render();
  status.textContent = `Dimension ${dimension + 1}`;
  for (let i = 0; i < 12; i++) spawnEffect(random(0, innerWidth), random(0, innerHeight), i % 4 === 0);
}

function zoom(factor, cx = innerWidth / 2, cy = innerHeight / 2) {
  springAnimation?.cancel();
  const requestedScale = scale * factor;
  const hitBoundary = factor < 1 && requestedScale < minimumScale();
  const next = Math.max(minimumScale(), Math.min(2.4, requestedScale));
  x = cx - (cx - x) * next / scale;
  y = cy - (cy - y) * next / scale;
  scale = next;
  render();
  if (scale >= 2.4) nextDimension();
  return hitBoundary;
}

function bounceBack(startTransform, originalScale) {
  springAnimation?.cancel();
  jokeAnimation?.cancel();
  const distantTransform = world.style.transform;
  scale = Math.min(2.4, Math.max(originalScale * 1.25, .6, minimumScale()));
  x = innerWidth / 2 - 1400 * scale;
  y = innerHeight / 2 - 1050 * scale;
  render();
  const centeredTransform = world.style.transform;
  const overshootScale = scale * 1.07;
  const overshootTransform = `translate(${innerWidth / 2 - 1400 * overshootScale}px, ${innerHeight / 2 - 1050 * overshootScale}px) scale(${overshootScale})`;
  window.clearTimeout(jokeTimer);
  zoomJoke.hidden = false;
  status.textContent = `24 ans ou quoi ?! Zoom ${Math.round(scale * 100)} %.`;

  if (!paused && !reducedMotion.matches) {
    springAnimation = world.animate(
      [
        { transform: startTransform },
        { transform: distantTransform, offset: .2 },
        { transform: overshootTransform, offset: .57 },
        { transform: centeredTransform, offset: .76 },
        { transform: overshootTransform, offset: .88 },
        { transform: centeredTransform }
      ],
      { duration: 1100, easing: 'ease-out' }
    );
    jokeAnimation = zoomJoke.animate(
      [
        { opacity: 0, transform: 'translate(-50%, -50%) rotate(-18deg) scale(.2)' },
        { opacity: 0, offset: .4 },
        { opacity: 1, transform: 'translate(-50%, -50%) rotate(5deg) scale(1.12)', offset: .8 },
        { opacity: 1, transform: 'translate(-50%, -50%) rotate(-7deg) scale(1)' }
      ],
      { duration: 1100, easing: 'ease-out' }
    );
  }
  jokeTimer = window.setTimeout(() => { zoomJoke.hidden = true; }, 3500);
}

function zoomOut(cx = innerWidth / 2, cy = innerHeight / 2, factor = 1 / 1.3) {
  const originalScale = scale;
  const startTransform = world.style.transform;
  if (zoom(factor, cx, cy)) bounceBack(startTransform, originalScale);
  else status.textContent = `Zoom ${Math.round(scale * 100)} %.`;
}

viewport.addEventListener('pointerdown', (event) => {
  if (event.target.closest('button')) return;
  springAnimation?.cancel();
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pointers.size === 1) moved = false;
  if (pointers.size === 2) {
    const [first, second] = [...pointers.values()];
    const distance = Math.hypot(first.x - second.x, first.y - second.y);
    pinch = { lastDistance: distance, startScale: scale, hitBoundary: false };
    moved = true;
  }
  viewport.setPointerCapture(event.pointerId);
  viewport.classList.add('dragging');
});
viewport.addEventListener('pointermove', (event) => {
  const pointer = pointers.get(event.pointerId);
  if (!pointer) return;
  const dx = event.clientX - pointer.x;
  const dy = event.clientY - pointer.y;
  pointer.x = event.clientX;
  pointer.y = event.clientY;
  if (pinch && pointers.size === 2) {
    const [first, second] = [...pointers.values()];
    const distance = Math.hypot(first.x - second.x, first.y - second.y);
    if (pinch.lastDistance > 0) pinch.hitBoundary = zoom(distance / pinch.lastDistance, (first.x + second.x) / 2, (first.y + second.y) / 2);
    pinch.lastDistance = distance;
    return;
  }
  if (pointers.size !== 1) return;
  if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
  x += dx;
  y += dy;
  render();
});
viewport.addEventListener('pointerup', (event) => {
  if (!pointers.has(event.pointerId)) return;
  if (pinch && pointers.size === 2) {
    if (pinch.hitBoundary) bounceBack(world.style.transform, pinch.startScale);
    pinch = null;
    moved = true;
  } else if (pointers.size === 1 && !moved) {
    spawnEffect(event.clientX, event.clientY, Math.random() < .35);
  }
  pointers.delete(event.pointerId);
  if (!pointers.size) viewport.classList.remove('dragging');
});
viewport.addEventListener('pointercancel', (event) => {
  pointers.delete(event.pointerId);
  pinch = null;
  moved = true;
  if (!pointers.size) viewport.classList.remove('dragging');
});
viewport.addEventListener('wheel', (event) => {
  if (event.ctrlKey || event.deltaY === 0) return;
  event.preventDefault();
  if (event.deltaY < 0) zoom(1.12, event.clientX, event.clientY);
  else zoomOut(event.clientX, event.clientY, 1 / 1.12);
}, { passive: false });

document.querySelector('#portal').addEventListener('click', nextDimension);
document.querySelector('#dark-trigger').addEventListener('click', (event) => {
  const dark = document.body.classList.toggle('dark');
  effects.replaceChildren();
  window.clearTimeout(nightFlashTimer);
  nightFlashTimer = null;
  decorations.querySelectorAll('.decoration:not(.decor-photo)').forEach((item) => {
    item.textContent = dark ? item.dataset.nightText : item.dataset.dayText;
  });
  event.currentTarget.setAttribute('aria-pressed', String(dark));
  themeColor.content = dark ? '#050203' : '#ffb02e';
  noteIndex = 0;
  status.textContent = dark ? 'Univers sombre' : 'Univers anniversaire';
  if (dark) scheduleNightPhotoBurst();
});
document.querySelector('#wish-trigger').addEventListener('click', () => {
  wishStatus.textContent = '';
  try {
    wish.value = localStorage.getItem('lorette-wish') || '';
  } catch (error) {
    console.error('Impossible de lire le souhait :', error);
    wishStatus.textContent = "Impossible de lire le souhait enregistré sur cet appareil.";
  }
  wishDialog.showModal();
  wish.focus();
});
document.querySelector('#close-wish').addEventListener('click', () => wishDialog.close());
document.querySelector('#delete-wish').addEventListener('click', () => {
  try {
    localStorage.removeItem('lorette-wish');
    wish.value = '';
    wishStatus.textContent = 'Souhait effacé de cet appareil.';
  } catch (error) {
    console.error("Impossible d'effacer le souhait :", error);
    wishStatus.textContent = "Impossible d'effacer le souhait sur cet appareil.";
  }
});
document.querySelector('#wish-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const value = wish.value.trim();
  if (!value) {
    wishStatus.textContent = 'Écris un souhait avant de le garder.';
    wish.focus();
    return;
  }
  try {
    localStorage.setItem('lorette-wish', value);
    wishStatus.textContent = "Ton souhait est gardé sur cet appareil uniquement. Il n'a pas été envoyé.";
  } catch (error) {
    console.error('Impossible de garder le souhait :', error);
    wishStatus.textContent = "Impossible de garder le souhait sur cet appareil.";
  }
});
document.querySelector('#move-left').addEventListener('click', () => { x += 200; render(); });
document.querySelector('#move-right').addEventListener('click', () => { x -= 200; render(); });
document.querySelector('#move-up').addEventListener('click', () => { y += 200; render(); });
document.querySelector('#move-down').addEventListener('click', () => { y -= 200; render(); });
document.querySelector('#zoom-in').addEventListener('click', () => {
  const previousDimension = dimension;
  zoom(1.3);
  if (dimension === previousDimension) status.textContent = `Zoom ${Math.round(scale * 100)} %.`;
});
document.querySelector('#zoom-out').addEventListener('click', () => zoomOut());
motionToggle.addEventListener('click', () => setMotion(!paused));
soundToggle.addEventListener('click', toggleSound);
reducedMotion.addEventListener('change', (event) => setMotion(event.matches));
window.addEventListener('resize', render);
world.addEventListener('focusin', (event) => {
  if (!(event.target instanceof HTMLButtonElement) || !event.target.matches(':focus-visible')) return;
  const rect = event.target.getBoundingClientRect();
  const controlsRect = controls.getBoundingClientRect();
  const overlapsControls = rect.right > controlsRect.left && rect.left < controlsRect.right && rect.bottom > controlsRect.top && rect.top < controlsRect.bottom;
  if (rect.left < 0 || rect.right > innerWidth || rect.top < 0 || rect.bottom > innerHeight || overlapsControls) {
    x += innerWidth / 2 - (rect.left + rect.width / 2);
    y += innerHeight / 2 - (rect.top + rect.height / 2);
    render();
  }
});

window.setInterval(() => {
  if (!paused) spawnEffect(random(30, innerWidth - 30), random(30, innerHeight - 30), Math.random() < .55);
}, 3500);
fillWorld();
setMotion(paused);
render();
