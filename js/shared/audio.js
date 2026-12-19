import { makeLoftScore, makeButtonClick, makeCoinSpend, makeGrowthChime } from './audio-score.js';

const STORAGE_KEY = 'creator-life-audio-v1';

export function readPreferences(storage) {
  try {
    const stored = JSON.parse(storage?.getItem(STORAGE_KEY) || '{}');
    return {music: stored?.music !== false, effects: stored?.effects !== false};
  } catch { return {music: true, effects: true}; }
}

// Result cues follow only confirmed outcome data; previews never call this API.
// The two sounds are sequenced, never piled on top of the button click.
export function planResultCues({spent=0,views=0,followers=0} = {}) {
  const cues = [];
  if (spent > 0) cues.push({kind:'spend',delay:.085});
  if (views > 0 || followers > 0) cues.push({kind:'growth',delay:spent > 0 ? .375 : .085});
  return cues;
}

// Independent sound bus: no coupling to the career state or render cycle.
// Context creation/resume only happens in response to a real activated control.
export function createGameAudio({doc = document, win = window, score = makeLoftScore, clickSound = makeButtonClick, spendSound = makeCoinSpend, growthSound = makeGrowthChime} = {}) {
  let storage;
  try { storage = win.localStorage; } catch {}
  const prefs = readPreferences(storage);
  const AudioContext = win.AudioContext || win.webkitAudioContext;
  let ctx, musicGain, effectsGain, musicSource, resumePending = null, activated = false;
  const effectBuffers = new Map();
  const effectFactories = {click:clickSound, spend:spendSound, growth:growthSound};
  const buttons = Array.from(doc.querySelectorAll('[data-sound-toggle]'));

  function updateButtons() {
    for (const button of buttons) {
      const kind = button.dataset.soundToggle;
      const on = Boolean(prefs[kind]);
      button.setAttribute('aria-pressed', String(on));
      button.title = (kind === 'music' ? 'Music' : 'Sound effects') + (on ? ': on' : ': off');
    }
  }

  function save() {
    try { storage?.setItem(STORAGE_KEY, JSON.stringify(prefs)); } catch {}
    updateButtons();
  }

  function openContext() {
    if (ctx || !AudioContext) return ctx;
    try {
      ctx = new AudioContext();
      musicGain = ctx.createGain();
      effectsGain = ctx.createGain();
      musicGain.gain.value = 0;
      effectsGain.gain.value = prefs.effects ? .38 : 0;
      musicGain.connect(ctx.destination);
      effectsGain.connect(ctx.destination);
    } catch { ctx = null; }
    return ctx;
  }

  function setMusicGain() {
    if (!ctx || !musicGain) return;
    musicGain.gain.setTargetAtTime(prefs.music ? .19 : 0, ctx.currentTime, .09);
  }

  function ensureMusic() {
    if (!ctx || !prefs.music || ctx.state !== 'running') return;
    if (!musicSource) {
      const samples = score();
      const buffer = ctx.createBuffer(2, samples.length, samples.sampleRate);
      buffer.copyToChannel(samples.left,0);
      buffer.copyToChannel(samples.right,1);
      musicSource = ctx.createBufferSource();
      musicSource.buffer = buffer;
      musicSource.loop = true;
      musicSource.connect(musicGain);
      musicSource.start();
    }
    setMusicGain();
  }

  function playEffect(kind, delay=0) {
    if (!ctx || !prefs.effects || ctx.state !== 'running') return;
    if (!effectBuffers.has(kind)) {
      const samples=effectFactories[kind]();
      const buffer=ctx.createBuffer(1,samples.length,samples.sampleRate);
      buffer.copyToChannel(samples.data,0);
      effectBuffers.set(kind,buffer);
    }
    const source=ctx.createBufferSource();
    source.buffer=effectBuffers.get(kind);
    source.connect(effectsGain);
    source.onended=()=>source.disconnect();
    source.start(ctx.currentTime+delay);
  }

  function activate({click = true, cues = []} = {}) {
    activated = true;
    if ((!prefs.music && !prefs.effects) || !openContext() || doc.hidden) return;
    function ready() {
      if (doc.hidden || ctx.state !== 'running') return;
      try {
        if (click) playEffect('click');
        for (const cue of cues) playEffect(cue.kind,cue.delay);
        ensureMusic();
      } catch { /* Audio must never prevent a game action. */ }
    }
    if (ctx.state==='running') { ready(); return; }
    try {
      if (!resumePending) {
        resumePending=Promise.resolve(ctx.resume()).catch(()=>{}).finally(()=>{resumePending=null;});
      }
      resumePending.then(ready);
    } catch { /* Browsers may block audio until the next user gesture. */ }
  }

  function playResult(result) {
    if (!prefs.effects) return;
    const cues=planResultCues(result);
    if (cues.length) activate({click:false,cues});
  }

  function handleClick(event) {
    const control=event.target?.closest?.('button,summary,a[href],input[type="button"],input[type="submit"],[role="button"]');
    if (!control || control.disabled || control.getAttribute('aria-disabled')==='true') return;
    const kind = control.dataset.soundToggle;
    if (kind === 'music' || kind === 'effects') {
      prefs[kind] = !prefs[kind];
      save();
      if (!prefs.music) setMusicGain();
      // Mute this bus immediately, including result sounds already scheduled.
      if (effectsGain) effectsGain.gain.value = prefs.effects ? .38 : 0;
    }
    activate();
  }

  function onVisibilityChange() {
    if (!ctx || !activated) return;
    if (doc.hidden) {
      // Do not keep playing when the player switches tabs.
      try { Promise.resolve(ctx.suspend()).catch(()=>{}); } catch {}
    } else {
      activate({click:false});
    }
  }

  updateButtons();
  // Capture runs before game actions replace the clicked element or open a dialog.
  doc.addEventListener('click',handleClick,true);
  doc.addEventListener('visibilitychange',onVisibilityChange);
  return {preferences:()=>({...prefs}),playResult};
}
