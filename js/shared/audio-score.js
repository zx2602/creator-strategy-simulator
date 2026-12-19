// Original miniature score for Cozy Loft. No downloaded samples or music.
// Render once into a loopable stereo buffer, so music does not reset on game screens.
const BPM = 84;
const BEAT = 60 / BPM;
const TABLE_SIZE = 2048;
const TAU = Math.PI * 2;
const midiHz = note => 440 * 2 ** ((note - 69) / 12);
const chordBars = [
  { bass:48, notes:[55,59,64,67] }, // Cmaj7
  { bass:47, notes:[55,62,67,71] }, // G/B
  { bass:45, notes:[55,60,64,69] }, // Am7
  { bass:41, notes:[53,60,64,69] }, // Fmaj7
  { bass:40, notes:[55,60,64,67] }, // C/E
  { bass:38, notes:[53,57,60,65] }, // Dm7
  { bass:43, notes:[55,60,62,67] }, // Gsus
  { bass:43, notes:[55,59,62,65] }, // G7
  { bass:48, notes:[55,59,64,67] },
  { bass:47, notes:[55,62,67,71] },
  { bass:45, notes:[55,60,64,69] },
  { bass:40, notes:[55,59,64,67] },
  { bass:41, notes:[53,60,64,69] },
  { bass:38, notes:[53,57,60,65] },
  { bass:43, notes:[55,59,62,65] },
  { bass:48, notes:[55,60,64,67] },
];
// [beat within bar, MIDI note, duration in beats] — an original gentle motif.
const melody = [
  [[.5,72,.65],[1.5,76,.45],[2,74,.8],[3,71,.7]],
  [[0,67,1.3],[2.5,71,.5],[3.25,74,.55]],
  [[0,76,1.2],[1.5,72,.5],[2.5,69,1]],
  [[.5,69,.6],[1.5,72,.8],[2.75,67,1]],
  [[.5,76,.7],[1.5,79,.45],[2,76,.7],[3,72,.7]],
  [[0,74,1.3],[2,72,.6],[3,69,.7]],
  [[.5,67,.7],[1.5,72,.7],[2.5,74,.9]],
  [[0,71,1.3],[2.75,67,.75]],
  [[.5,72,.7],[1.5,76,.5],[2,79,1.1]],
  [[0,74,.9],[1.5,71,.9],[3,67,.75]],
  [[.5,69,.7],[1.5,72,.5],[2,76,1.2]],
  [[0,71,.8],[1.5,67,1.2]],
  [[.5,69,.6],[1.5,72,.65],[2.5,77,.85]],
  [[0,76,.8],[1.5,74,.8],[3,69,.65]],
  [[.5,71,.7],[1.5,74,.65],[2.5,67,1]],
  [[0,72,1.5],[2.25,67,.8]],
];

function wave(harmonics) {
  return Float32Array.from({length: TABLE_SIZE}, (_, i) =>
    harmonics.reduce((n, weight, h) => n + weight * Math.sin(TAU * (h+1) * i/TABLE_SIZE), 0));
}

const keys = wave([.8,.18,.12,.06,.025]);
const strings = wave([.78,.23,.13,.09,.06,.03]);
const low = wave([.9,.08,.025]);
const bell = wave([.84,.045,.095,.018]);

export function makeLoftScore(sampleRate = 24000) {
  const length = Math.round(chordBars.length * 4 * BEAT * sampleRate);
  const left = new Float32Array(length), right = new Float32Array(length);
  const echoA = Math.round(.14 * sampleRate), echoB = Math.round(.23 * sampleRate);
  function note(beat, pitch, duration, volume, table, pan, decay, attack = .012) {
    const start = Math.round(beat * BEAT * sampleRate);
    const hold = duration * BEAT;
    const release = .38;
    const end = Math.ceil((hold + release) * sampleRate);
    const stride = midiHz(pitch) * TABLE_SIZE / sampleRate;
    const l = Math.sqrt((1-pan)/2), r = Math.sqrt((1+pan)/2);
    const fall = Math.exp(-decay / sampleRate);
    let amp = volume, phase = 0;
    for (let i = 0; i < end; i++) {
      const time = i/sampleRate;
      const env = Math.min(1,time/attack) * Math.max(0, Math.min(1,(hold+release-time)/release));
      const idx = Math.floor(phase), frac = phase - idx;
      const sample = (table[idx] + (table[(idx+1)%TABLE_SIZE]-table[idx])*frac) * amp * env;
      const at=(start+i)%length;
      left[at] += sample*l;
      right[at] += sample*r;
      // Quiet stereo room reflections; wrap note tails across the loop boundary.
      left[(at+echoA)%length] += sample*r*.13;
      right[(at+echoB)%length] += sample*l*.11;
      phase = (phase+stride)%TABLE_SIZE;
      amp *= fall;
    }
  }

  chordBars.forEach(({bass,notes}, bar) => {
    const start = bar*4;
    note(start,bass,1.8,.23,low,-.05,1.3,.028);
    note(start+2,bass+12,1.4,.11,low,.05,1.6,.028);
    const order = [0,2,1,3,2,1];
    const times = [0,.75,1.5,2.25,3,3.5];
    times.forEach((time,i) => note(start+time,notes[order[i]],.68,.083,strings,-.38+(i%2)*.23,3.8,.008));
    // Soft felt-key chord on the offbeat.
    notes.slice(1,3).forEach(pitch => note(start+1,pitch,2.3,.04,keys,.22,1.75,.035));
    melody[bar].forEach(([when,pitch,duration], i) => {
      note(start+when,pitch-12,duration,.125,keys,.18,2.15,.014);
      if ((bar+i)%4===0) note(start+when+.025,pitch,duration*.6,.027,bell,.44,5.6,.015);
    });
  });

  // Peak limit without clipping. A slow master fade is applied at playback.
  let peak = 0;
  for (let i=0;i<length;i++) peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
  const scale = peak ? .74/peak : 1;
  for (let i=0;i<length;i++) { left[i] *= scale; right[i] *= scale; }
  return {sampleRate,length,left,right};
}

export function makeButtonClick(sampleRate = 24000) {
  const length = Math.round(.078*sampleRate);
  const data = new Float32Array(length);
  let seed=9173, filtered=0, phase=0;
  for(let i=0;i<length;i++) {
    const t=i/sampleRate;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    filtered=.72*filtered+.28*(seed/4294967296*2-1);
    phase+=TAU*(620+350*Math.exp(-t*80))/sampleRate;
    const envelope=Math.min(1,t/.0028)*Math.exp(-t*68)*Math.min(1,(length-i)/120);
    data[i]=(Math.sin(phase)*.39+Math.sin(phase*1.85)*.08+filtered*.31)*envelope;
  }
  return {sampleRate,length,data};
}

// Brief original transaction & growth cues, tuned to the warm acoustic UI.
// The coin sound is a two-hit metallic clink; growth is a soft ascending triad.
function cueBuffer(sampleRate, seconds, notes) {
  const length = Math.round(sampleRate * seconds);
  const data = new Float32Array(length);
  for (const {at, hz, duration, decay, amplitude, partials} of notes) {
    const start = Math.round(at * sampleRate);
    const end = Math.min(length-start, Math.round(duration*sampleRate));
    for (let i=0;i<end;i++) {
      const t=i/sampleRate;
      const env=Math.min(1,t/.003)*Math.exp(-decay*t)*Math.min(1,(end-i)/(.018*sampleRate));
      let tone=0;
      for (const [ratio,weight] of partials) tone+=Math.sin(TAU*hz*ratio*t)*weight;
      data[start+i]+=tone*env*amplitude;
    }
  }
  let peak=0;
  for(const sample of data) peak=Math.max(peak, Math.abs(sample));
  if(peak>0) for(let i=0;i<length;i++) data[i]*=.55/peak;
  return {sampleRate,length,data};
}

export function makeCoinSpend(sampleRate=24000) {
  const metallic=[[1,.56],[2.13,.25],[3.42,.12],[5.27,.07]];
  return cueBuffer(sampleRate,.265,[
    {at:0,hz:1190,duration:.185,decay:21,amplitude:.55,partials:metallic},
    {at:.075,hz:855,duration:.19,decay:19,amplitude:.48,partials:metallic},
  ]);
}

export function makeGrowthChime(sampleRate=24000) {
  const mallet=[[1,.77],[2,.14],[3,.065],[4,.025]];
  return cueBuffer(sampleRate,.58,[
    {at:0,hz:midiHz(72),duration:.29,decay:9,amplitude:.36,partials:mallet},
    {at:.095,hz:midiHz(76),duration:.32,decay:8,amplitude:.36,partials:mallet},
    {at:.19,hz:midiHz(79),duration:.39,decay:7,amplitude:.45,partials:mallet},
  ]);
}
