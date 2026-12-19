import test from 'node:test';
import assert from 'node:assert/strict';
import { makeLoftScore, makeButtonClick } from './audio-score.js';
import { createGameAudio, readPreferences } from './audio.js';

test('original score is finite, stereo, non-silent, bounded and loop-ready', () => {
  const track=makeLoftScore(12000);
  assert.ok(track.length/track.sampleRate>45 && track.length/track.sampleRate<47);
  assert.equal(track.left.length,track.right.length);
  let peak=0, energy=0,difference=0;
  for(let i=0;i<track.length;i++) {
    assert.ok(Number.isFinite(track.left[i]) && Number.isFinite(track.right[i]));
    peak=Math.max(peak,Math.abs(track.left[i]),Math.abs(track.right[i]));
    energy+=track.left[i]**2+track.right[i]**2;
    difference+=Math.abs(track.left[i]-track.right[i]);
  }
  assert.ok(peak>.70 && peak<.75);
  assert.ok(energy/track.length>.0001 && difference>1);
  assert.ok(Math.abs(track.left[0]-track.left.at(-1))<.04);
  assert.ok(Math.abs(track.right[0]-track.right.at(-1))<.04);
  const click=makeButtonClick();
  assert.ok(click.length/click.sampleRate<.1);
  assert.ok(click.data.some(x=>Math.abs(x)>.1));
  assert.ok(Math.abs(click.data.at(-1))<.001);
});

test('preferences survive reload and invalid storage uses safe defaults', () => {
  assert.deepEqual(readPreferences({getItem:()=>'{bad'}),{music:true,effects:true});
  assert.deepEqual(readPreferences({getItem:()=>JSON.stringify({music:false,effects:true})}),{music:false,effects:true});
});

function fixture() {
  const state={contexts:0,starts:[],listeners:{},gains:[],stored:null};
  const controls=['music','effects'].map(kind => ({
    dataset:{soundToggle:kind},attributes:{},setAttribute(k,v){this.attributes[k]=v;},
    getAttribute(k){return this.attributes[k];},closest(){return this},
  }));
  const doc={
    hidden:false,querySelectorAll:()=>controls,
    addEventListener(name,fn,capture){state.listeners[name]={fn,capture};},
  };
  class FakeContext {
    constructor(){state.contexts++;this.state='running';this.currentTime=0;this.destination={};}
    createGain(){const gain={value:0,setTargetAtTime(value){this.value=value}};state.gains.push(gain);return {gain,connect(){}};}
    createBuffer(){return {copyToChannel(){}};}
    createBufferSource(){const src={loop:false,connect(){},disconnect(){},start(){state.starts.push(src.loop)}};return src;}
    resume(){this.state='running';return Promise.resolve()}
    suspend(){this.state='suspended';return Promise.resolve()}
  }
  const win={AudioContext:FakeContext,localStorage:{getItem:()=>state.stored,setItem:(k,v)=>{state.stored=v}}};
  const tinyScore=()=>({left:new Float32Array(2),right:new Float32Array(2),length:2,sampleRate:24000});
  const tinyClick=()=>({data:new Float32Array(2),length:2,sampleRate:24000});
  const audio=createGameAudio({doc,win,score:tinyScore,clickSound:tinyClick});
  const press=(control={dataset:{},getAttribute(){},closest(){return this}})=>state.listeners.click.fn({target:control});
  return {state,controls,doc,press,audio};
}

test('audio unlocks once, clicks every enabled control, and toggles are independent', () => {
  const {state,controls,press,audio}=fixture();
  assert.equal(state.contexts,0,'no autoplay before interacting');
  assert.equal(state.listeners.click.capture,true);
  press({disabled:true,closest(){return this}});
  assert.equal(state.contexts,0);
  press(); press(); press();
  assert.equal(state.contexts,1);
  assert.deepEqual(state.starts,[false,true,false,false],'one music loop, three click sounds');
  press(controls[0]); // turn music off, click still sounds
  assert.equal(state.gains[0].value,0);
  assert.equal(controls[0].attributes['aria-pressed'],'false');
  assert.deepEqual(audio.preferences(),{music:false,effects:true});
  press(controls[1]); // turn click effects off
  const count=state.starts.length;
  press();
  assert.equal(state.starts.length,count);
  press(controls[0]); // music resumes, click remains off
  assert.equal(state.starts.length,count,'existing loop is reused');
  assert.ok(state.gains[0].value>0);
  assert.deepEqual(readPreferences({getItem:()=>state.stored}),{music:true,effects:false});
  press(controls[1]); // click effects resume
  assert.equal(state.starts.length,count+1);
});

test('background tabs suspend playback and return without a fake click', async () => {
  const {state,doc,press}=fixture();
  press();
  const count=state.starts.length;
  doc.hidden=true;state.listeners.visibilitychange.fn();
  doc.hidden=false;state.listeners.visibilitychange.fn();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(state.starts.length,count);
});
