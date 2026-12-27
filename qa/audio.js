import assert from 'node:assert/strict';
const listeners={window:{},document:{}};
const sources=[],gains=[],compressors=[];
class FakeAudioContext{
 constructor(){this.currentTime=1;this.state='suspended';this.destination={};this.resume=()=>{this.state='running';return Promise.resolve()};this.decodeAudioData=()=>Promise.resolve({length:8})}
 createGain(){const g={gain:{value:0,setTargetAtTime(v){this.value=v}},connect(){},disconnect(){}};gains.push(g);return g}
 createDynamicsCompressor(){const c={threshold:{value:0},ratio:{value:0},connect(){}};compressors.push(c);return c}
 createBufferSource(){const s={loop:false,playbackRate:{value:1},connect(){},disconnect(){},start(){this.started=(this.started||0)+1},stop(){this.stopped=true}};sources.push(s);return s}
}
globalThis.window={AudioContext:FakeAudioContext,addEventListener:(n,f)=>listeners.window[n]=f};
globalThis.document={hidden:false,addEventListener:(n,f)=>listeners.document[n]=f};
const flush=()=>new Promise(setImmediate);
const audio=await import('../web/audio.js');
const {bank}=await import('../web/bank.js');
const {album}=await import('../web/album.js');
const {voices}=await import('../web/voices.js');
let checks=0,ok=(v,m)=>{assert.ok(v,m);checks++};
listeners.window.pointerdown();await flush();
ok(audio.audioEnabled!==undefined&&compressors.length===1,'unlock');
audio.scoreState(true,false);await flush();await flush();
ok(sources.length===1&&sources[0].loop&&sources[0].started===1,'score loop');
audio.scoreState(true,true);await flush();await flush();
ok(sources.length===2&&gains.at(-1).gain.value>0&&gains.at(-2).gain.value===0,'combat gains');
audio.scoreState(true,false);await flush();await flush();
ok(gains.at(-1).gain.value===0&&gains.at(-2).gain.value>0,'combat gains reversed');
audio.scoreState(false,false);await flush();
ok(gains.at(-1).gain.value===0&&gains.at(-2).gain.value===0,'exploration gains zero');
audio.choosePair(1);await flush();await flush();
ok(sources.length===2&&sources.every(s=>s.stopped),'old sources stopped');
ok(bank.score===(album[0].rest||bank.score)&&bank.siege===(album[0].fight||bank.siege),'pair change');
audio.scoreState(true,false);await flush();await flush();
const before=sources.length;
audio.radio('move','en');await flush();await flush();
ok(sources.length===before+1&&sources.at(-1).started===1,'radio once');
audio.radio('move','en');await flush();
ok(sources.length===before+1,'radio throttle');
audio.radio('move','en',true);await flush();await flush();
ok(sources.length===before+2,'demo override');
audio.quietRadio();ok(sources.at(-1).stopped,'quiet radio');
audio.audioEnabled(false);audio.scoreState(false,false);listeners.document.visibilitychange();
ok(gains.some(g=>g.gain.value===0),'mute pause');
ok(Object.keys(voices).length>0&&album.length>0,'real modules');
audio.mix(.5,.75);
audio.audioEnabled(true);
audio.scoreState(true,false);
await flush();await flush();
const musicBus=gains[0];
const fxBus=gains[1];
ok(musicBus.gain.value===.5&&fxBus.gain.value===.75,'mix levels');
audio.radio('move','en',true);await flush();await flush();
const duckedRadio=sources.at(-1);
ok(!!duckedRadio&&!duckedRadio.stopped&&musicBus.gain.value===.5*.42,'radio duck');
audio.scoreState(true,true);await flush();await flush();
ok(musicBus.gain.value===.5*.42,'combat keeps radio duck');
audio.scoreState(true,false);await flush();await flush();
ok(musicBus.gain.value===.5*.42,'exploration keeps radio duck');
audio.quietRadio();await flush();
ok(duckedRadio.stopped&&musicBus.gain.value===.5,'quiet radio recovery');
audio.radio('move','en',true);await flush();await flush();
const endedRadio=sources.at(-1);
ok(!!endedRadio&&!endedRadio.stopped&&musicBus.gain.value===.5*.42,'second radio duck');
endedRadio.onended();await flush();
ok(musicBus.gain.value===.5,'natural radio recovery');
audio.mix(0,0);await flush();
ok(musicBus.gain.value===0&&fxBus.gain.value===0,'zero mix');
audio.mix(.5,.75);audio.audioEnabled(false);await flush();
ok(musicBus.gain.value===0&&fxBus.gain.value===0,'mute mix');
audio.audioEnabled(true);audio.scoreState(false,false);await flush();
for(let i=1;i<=5;i++){
 audio.choosePair(i);await flush();await flush();
 const a=album[i-1];
 ok(bank.score===(a.rest||bank.score)&&bank.siege===(a.fight||bank.siege),'pair '+i+' bank');
const expected = a.rest ? a.restTitle : 'Irid';
 ok(audio.nowTrack()===expected,'pair '+i+' title');
 audio.scoreState(true,false);await flush();await flush();
 const playing=()=>sources.filter(s=>s.loop&&s.started&&!s.stopped);
 ok(playing().length<=2,'pair '+i+' playing loops');
 audio.scoreState(true,true);await flush();await flush();
 ok(playing().length<=2,'pair '+i+' combat loops');
 audio.scoreState(false,false);await flush();
}
audio.choosePair(0);await flush();await flush();
ok(audio.nowTrack()==='Irid','default title');
audio.scoreState(true,false);await flush();await flush();
ok(sources.filter(s=>s.loop&&s.started&&!s.stopped).length<=2,'default playing loops');
console.log(`audio qa: ${checks} checks passed`);
