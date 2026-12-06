import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

class Element {
  constructor() {
    this.listeners = {};
    this.style = { setProperty() {} };
    this.attrs = {};
    this.dataset = {};
    this.children = [];
    this.classList = {
      values: new Set(),
      add(name) { this.values.add(name); },
      remove(name) { this.values.delete(name); },
      contains(name) { return this.values.has(name); },
      toggle(name, force) {
        const enabled = force === undefined ? !this.values.has(name) : force;
        if (enabled) this.values.add(name);
        else this.values.delete(name);
        return enabled;
      }
    };
    this.animations = [];
    this.hidden = true;
  }

  addEventListener(name, callback) { this.listeners[name] = callback; }
  dispatch(name, event = {}) { return this.listeners[name]({ currentTarget: this, target: this, ...event }); }
  setAttribute(name, value) { this.attrs[name] = value; }
  append(child) { this.children.push(child); }
  replaceChildren() { this.children = []; }
  querySelectorAll() { return this.children.filter(child => !child.className.includes('decor-photo')); }
  animate(frames) { this.animations.push(frames); return { cancel() {} }; }
  setPointerCapture() {}
  closest() { return null; }
  matches() { return true; }
  getBoundingClientRect() { return { left: 0, right: 390, top: 740, bottom: 844, width: 390, height: 104 }; }
}

function setup(width = 390, height = 844) {
  const selectors = [
    '#viewport', '#world', '#decorations', '#effects', '#portal-photo', '#status',
    '#motion-toggle', '#sound-toggle', '.controls', '#zoom-joke', '#wish-dialog', '#wish', '#wish-status',
    '#portal', '#dark-trigger', '#wish-trigger', '#close-wish', '#delete-wish', '#wish-form', 'meta[name="theme-color"]',
    '#move-left', '#move-right', '#move-up', '#move-down', '#zoom-in', '#zoom-out'
  ];
  const elements = Object.fromEntries(selectors.map(selector => [selector, new Element()]));
  const body = new Element();
  const document = { body, querySelector: selector => elements[selector], createElement: () => new Element() };
  const intervals = new Map();
  const timeouts = new Map();
  let intervalId = 0;
  let timeoutId = 0;
  const window = {
    innerWidth: width,
    innerHeight: height,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    addEventListener() {},
    setInterval(callback, delay) { const id = ++intervalId; intervals.set(id, { callback, delay }); return id; },
    clearInterval(id) { intervals.delete(id); },
    setTimeout(callback, delay) { const id = ++timeoutId; timeouts.set(id, { callback, delay }); return id; },
    clearTimeout(id) { timeouts.delete(id); }
  };
  const source = readFileSync(new URL('../src/scripts/app.js', import.meta.url), 'utf8');
  runInNewContext(source, { document, window, innerWidth: width, innerHeight: height, HTMLButtonElement: Element, localStorage: {}, console, Math, Map });
  return { elements, body, window, intervals, timeouts };
}

function camera(world) {
  const match = /translate\(([-.\d]+)px, ([-.\d]+)px\) scale\(([-.\d]+)\)/.exec(world.style.transform);
  return { x: Number(match[1]), y: Number(match[2]), scale: Number(match[3]) };
}

test('le dézoom reste libre jusqu’à la limite du décor', () => {
  const { elements } = setup(1024, 768);
  const world = elements['#world'];
  let previous = camera(world);
  for (let i = 0; i < 4; i++) {
    elements['#zoom-out'].dispatch('click');
    const current = camera(world);
    assert(current.scale < previous.scale);
    assert.equal(world.animations.length, 0);
    assert.equal(elements['#zoom-joke'].hidden, true);
    previous = current;
  }
  elements['#zoom-out'].dispatch('click');
  const rebound = camera(world);
  assert(rebound.scale > previous.scale);
  assert(Math.abs(rebound.x + 1400 * rebound.scale - 512) < 1e-8);
  assert(Math.abs(rebound.y + 1050 * rebound.scale - 384) < 1e-8);
  assert.match(elements['#status'].textContent, /24 ans ou quoi/);
  assert.equal(world.animations.length, 1);
});

test('la molette ne rebondit qu’à la limite', () => {
  const { elements } = setup(1024, 768);
  const world = elements['#world'];
  const wheel = { deltaY: 1, ctrlKey: false, clientX: 512, clientY: 384, preventDefault() {} };
  const initial = camera(world);
  elements['#viewport'].dispatch('wheel', wheel);
  assert(camera(world).scale < initial.scale);
  assert.equal(world.animations.length, 0);
  for (let i = 0; i < 20 && world.animations.length === 0; i++) elements['#viewport'].dispatch('wheel', wheel);
  assert.equal(world.animations.length, 1);
  assert.match(elements['#status'].textContent, /24 ans ou quoi/);
});

test('le dézoom rebondit vers un centre plus proche à la limite sur mobile', () => {
  const { elements } = setup();
  const world = elements['#world'];
  const before = camera(world);
  for (let i = 0; i < 2; i++) {
    elements['#zoom-out'].dispatch('click');
    assert.equal(world.animations.length, 0);
  }
  assert(camera(world).scale < before.scale);
  elements['#zoom-out'].dispatch('click');
  const after = camera(world);
  assert(after.scale > before.scale);
  assert(Math.abs(after.x + 1400 * after.scale - 195) < 1e-8);
  assert(Math.abs(after.y + 1050 * after.scale - 422) < 1e-8);
  assert.match(elements['#status'].textContent, /24 ans ou quoi/);
  assert.equal(world.animations.length, 1);
});

test('le déplacement reste possible dans toutes les directions après dézoom', () => {
  const { elements } = setup();
  const world = elements['#world'];
  const viewport = elements['#viewport'];
  elements['#zoom-out'].dispatch('click');
  elements['#zoom-out'].dispatch('click');
  const before = camera(world);
  const target = { closest: () => null };
  viewport.dispatch('pointerdown', { pointerId: 1, clientX: 100, clientY: 400, target });
  viewport.dispatch('pointermove', { pointerId: 1, clientX: 170, clientY: 450 });
  viewport.dispatch('pointerup', { pointerId: 1, clientX: 170, clientY: 450 });
  const dragged = camera(world);
  assert.equal(dragged.x, before.x + 70);
  assert.equal(dragged.y, before.y + 50);
  elements['#move-right'].dispatch('click');
  elements['#move-down'].dispatch('click');
  const moved = camera(world);
  assert.equal(moved.x, dragged.x - 200);
  assert.equal(moved.y, dragged.y - 200);
});

test('la molette conserve le point sous le curseur', () => {
  const { elements } = setup(1024, 768);
  const world = elements['#world'];
  const before = camera(world);
  const clientX = 300;
  const clientY = 250;
  elements['#viewport'].dispatch('wheel', { deltaY: 1, ctrlKey: false, clientX, clientY, preventDefault() {} });
  const after = camera(world);
  assert(Math.abs((clientX - before.x) / before.scale - (clientX - after.x) / after.scale) < 1e-8);
  assert(Math.abs((clientY - before.y) / before.scale - (clientY - after.y) / after.scale) < 1e-8);
});

test('un pincement modéré reste libre sur mobile', () => {
  const { elements } = setup();
  const viewport = elements['#viewport'];
  const world = elements['#world'];
  const before = camera(world);
  const target = { closest: () => null };
  viewport.dispatch('pointerdown', { pointerId: 1, clientX: 100, clientY: 400, target });
  viewport.dispatch('pointerdown', { pointerId: 2, clientX: 280, clientY: 400, target });
  viewport.dispatch('pointermove', { pointerId: 1, clientX: 110, clientY: 400 });
  viewport.dispatch('pointermove', { pointerId: 2, clientX: 272, clientY: 400 });
  viewport.dispatch('pointerup', { pointerId: 2, clientX: 272, clientY: 400 });
  viewport.dispatch('pointerup', { pointerId: 1, clientX: 110, clientY: 400 });
  assert(camera(world).scale < before.scale);
  assert.equal(world.animations.length, 0);
  assert.equal(elements['#zoom-joke'].hidden, true);
});

test('un pincement au-delà de la limite déclenche le retour', () => {
  const { elements } = setup();
  const viewport = elements['#viewport'];
  const world = elements['#world'];
  const before = camera(world);
  const target = { closest: () => null };
  viewport.dispatch('pointerdown', { pointerId: 1, clientX: 100, clientY: 400, target });
  viewport.dispatch('pointerdown', { pointerId: 2, clientX: 280, clientY: 400, target });
  viewport.dispatch('pointermove', { pointerId: 1, clientX: 145, clientY: 400 });
  viewport.dispatch('pointermove', { pointerId: 2, clientX: 235, clientY: 400 });
  viewport.dispatch('pointerup', { pointerId: 2, clientX: 235, clientY: 400 });
  viewport.dispatch('pointerup', { pointerId: 1, clientX: 145, clientY: 400 });
  const after = camera(world);
  assert(after.scale > before.scale);
  assert(Math.abs(after.x + 1400 * after.scale - 195) < 1e-8);
  assert.match(elements['#status'].textContent, /24 ans ou quoi/);
});

test('la pause supprime le mouvement et le mode sombre expose son état', () => {
  const { elements, body, timeouts } = setup();
  const decorations = elements['#decorations'].querySelectorAll();
  const dayWords = decorations.map(item => item.textContent);
  elements['#dark-trigger'].dispatch('click');
  assert(body.classList.values.has('dark'));
  assert.equal(elements['#dark-trigger'].attrs['aria-pressed'], 'true');
  assert.equal(elements['#effects'].children[0].className, 'effect effect-photo effect-night-photo');
  assert.equal(elements['#effects'].children[0].children[0].src, './image Lorette/WhatsApp Image 2026-12-06 at 13.25.33.jpeg');
  assert.equal(elements['meta[name="theme-color"]'].content, '#050203');
  const nextFlash = [...timeouts.values()].find(timeout => timeout.delay === 180);
  assert(nextFlash);
  nextFlash.callback();
  assert.equal(elements['#effects'].children.length, 2);
  assert(decorations.every(item => item.textContent === item.dataset.nightText));
  elements['#dark-trigger'].dispatch('click');
  assert.deepEqual(decorations.map(item => item.textContent), dayWords);
  assert.equal(elements['#dark-trigger'].attrs['aria-pressed'], 'false');
  assert.equal(elements['meta[name="theme-color"]'].content, '#ffb02e');
  assert.equal(elements['#effects'].children.length, 0);
  elements['#dark-trigger'].dispatch('click');
  elements['#portal'].dispatch('click');
  assert(elements['#decorations'].querySelectorAll().every(item => item.textContent === item.dataset.nightText));
  elements['#motion-toggle'].dispatch('click');
  for (let i = 0; i < 3; i++) elements['#zoom-out'].dispatch('click');
  assert.equal(elements['#world'].animations.length, 0);
  assert.match(elements['#status'].textContent, /24 ans ou quoi/);
});

test('la musique demande une activation, change avec le thème et peut être coupée', async () => {
  const { elements, window, intervals } = setup();
  const notes = [];
  const whooshes = [];
  const volume = { gain: { setValueAtTime(value) { volume.value = value; } }, connect() {} };
  window.AudioContext = class {
    constructor() { this.currentTime = 0; this.sampleRate = 1000; this.state = 'suspended'; }
    async resume() { this.state = 'running'; }
    createGain() {
      if (!this.hasVolume) { this.hasVolume = true; return volume; }
      return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
    }
    createOscillator() {
      return { frequency: { setValueAtTime(value) { notes.push(value); } }, connect() {}, start() {}, stop() {} };
    }
    createBuffer(_channels, length) { return { getChannelData: () => new Float32Array(length) }; }
    createBufferSource() { return { connect() {}, start() { whooshes.push(true); }, stop() {} }; }
    createBiquadFilter() { return { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
  };
  assert.equal(notes.length, 0);
  await elements['#sound-toggle'].dispatch('click');
  assert.equal(elements['#sound-toggle'].attrs['aria-pressed'], 'true');
  assert.equal(notes[0], 523.25);
  const soundtrack = [...intervals.values()].find(interval => interval.delay === 480);
  elements['#dark-trigger'].dispatch('click');
  assert.equal(whooshes.length, 1);
  assert.equal(elements['#effects'].children[0].children[0].src, './image Lorette/WhatsApp Image 2026-12-06 at 13.25.33.jpeg');
  soundtrack.callback();
  assert.equal(notes[2], 110);
  await elements['#sound-toggle'].dispatch('click');
  assert.equal(elements['#sound-toggle'].attrs['aria-pressed'], 'false');
  assert.equal(volume.value, 0);
  assert.equal([...intervals.values()].some(interval => interval.delay === 480), false);
});

test('une erreur de lecture est signalée sans activer la musique', async () => {
  const { elements } = setup();
  await elements['#sound-toggle'].dispatch('click');
  assert.equal(elements['#sound-toggle'].attrs['aria-pressed'], undefined);
  assert.match(elements['#status'].textContent, /Impossible de lancer la musique/);
  assert.equal(elements['#sound-toggle'].disabled, false);
});
