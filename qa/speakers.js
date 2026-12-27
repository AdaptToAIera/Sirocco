import assert from 'node:assert/strict';
import { voices } from '../web/voices.js';

const byBytes = new Map();
for (const [name, value] of Object.entries(voices)) {
  const comma = value.indexOf(',');
  assert.ok(comma >= 0, `voice ${name} has no MP3 data URL`);
  byBytes.set(value.slice(comma + 1), name);
}

const listeners = { window: {}, document: {} };
const sources = [];
const decoded = [];

class FakeAudioContext {
  constructor() {
    this.currentTime = 1;
    this.state = 'running';
    this.destination = {};
    this.resume = () => {
      this.state = 'running';
      return Promise.resolve();
    };
    this.decodeAudioData = buf => {
      const key = byBytes.get(Buffer.from(buf).toString('base64'));
      decoded.push(key);
      return Promise.resolve({ key });
    };
  }

  createGain() {
    return {
      gain: {
        value: 0,
        setTargetAtTime(value) { this.value = value; }
      },
      connect() {},
      disconnect() {}
    };
  }

  createDynamicsCompressor() {
    return {
      threshold: { value: 0 },
      ratio: { value: 0 },
      connect() {},
      disconnect() {}
    };
  }

  createBufferSource() {
    const source = {
      loop: false,
      playbackRate: { value: 1 },
      buffer: null,
      connect() {},
      disconnect() {},
      start() {
        this.started = (this.started || 0) + 1;
        if (this.onended) this.onended();
      },
      stop() { this.stopped = true; }
    };
    sources.push(source);
    return source;
  }
}

globalThis.window = {
  AudioContext: FakeAudioContext,
  addEventListener(name, fn) { listeners.window[name] = fn; }
};
globalThis.document = {
  hidden: false,
  addEventListener(name, fn) { listeners.document[name] = fn; }
};

const flush = () => new Promise(resolve => setImmediate(resolve));
const audio = await import('../web/audio.js');
const { bank } = await import('../web/bank.js');

assert.equal(typeof audio.radio, 'function');
assert.equal(typeof audio.quietRadio, 'function');
assert.equal(typeof listeners.window.pointerdown, 'function');
listeners.window.pointerdown();
await flush();

const groups = {
  move: [0, 1, 2, 3, 4],
  stop: [9, 10, 11],
  ready: [22, 23],
  attack: [5, 6, 7, 8],
  mine: [12, 13, 14],
  escort: [15, 16, 17],
  deploy: [18, 19],
  repair: [20, 21],
  formation: [0, 1, 2, 3, 4],
  return: [24, 25]
};
const types = {
  tank: ['move', 'stop', 'ready', 'attack', 'escort'],
  scout: ['move', 'stop', 'ready', 'attack', 'escort'],
  mortar: ['move', 'stop', 'ready', 'attack', 'escort'],
  rifle: ['move', 'stop', 'ready', 'attack', 'escort'],
  saboteur: ['move', 'stop', 'ready', 'attack', 'escort'],
  lancer: ['move', 'stop', 'ready', 'attack', 'escort'],
  miner: ['move', 'stop', 'ready', 'mine', 'return'],
  service: ['move', 'stop', 'ready', 'escort', 'repair'],
  rig: ['move', 'stop', 'ready', 'deploy']
};
const allTypes = Object.keys(types);

let checks = 0;
for (const type of allTypes) {
  for (const id of [1, 8, 193]) {
    for (const kind of types[type]) {
      for (let cycle = 0; cycle < 2; cycle++) {
        const seen = new Set();
        for (let i = 0; i < groups[kind].length; i++) {
          const before = sources.length;
          audio.quietRadio();
          audio.radio(kind, 'en', false, [{ id, type }]);
          await flush();
          assert.equal(sources.length, before + 1);
          const key = sources.at(-1).buffer.key;
          assert.ok(groups[kind].map(i => 'en' + type + i).includes(key));
          seen.add(key);
        }
        assert.equal(seen.size, groups[kind].length);
        checks++;
      }
    }
  }
}
for (const group of [
  [{ id: 8, type: 'tank' }, { id: 2, type: 'rifle' }],
  [{ id: 2, type: 'rifle' }, { id: 8, type: 'tank' }]
]) {
  for (const kind of ['move', 'stop', 'attack', 'ready']) {
    audio.quietRadio();
    audio.radio(kind, 'en', false, group);
    await flush();
    assert.ok(sources.at(-1).buffer.key.startsWith('enrifle'));
  }
}
for (const group of [
  [{ id: 8, type: 'rifle' }, { id: 2, type: 'tank' }],
  [{ id: 2, type: 'tank' }, { id: 8, type: 'rifle' }]
]) {
  for (const kind of ['move', 'stop', 'attack', 'ready']) {
    audio.quietRadio();
    audio.radio(kind, 'en', false, group);
    await flush();
    assert.ok(sources.at(-1).buffer.key.startsWith('entank'));
  }
}

audio.quietRadio();
audio.radio('move', 'en', false, [{ id: 2, type: 'tank' }, { id: 8, type: 'rifle' }]);
await flush();
const beforeOff = sources.length;
audio.quietRadio();
audio.radio('move', 'off', false, [{ id: 2, type: 'tank' }, { id: 8, type: 'rifle' }]);
await flush();
assert.equal(sources.length, beforeOff);

const voiceEntries = Object.entries(voices);
for (const [key] of voiceEntries) assert.ok(key.startsWith('en'));
assert.equal(voiceEntries.length, 144);
console.log(`voices: ${voiceEntries.length}, decoded: ${decoded.length}, sources: ${sources.length}`);
console.log('tested', checks);
