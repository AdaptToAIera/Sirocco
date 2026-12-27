import {Game} from './sim.js';

const manifest = {...__PI_CHECK__,voice:globalThis.__siroccoVoices}

const byId=(id)=>document.getElementById(id);
const runButton=byId('run');
const progress=byId('progress');
const status=byId('status');
const rows={
  gl:byId('gl'),
  storage:byId('storage'),
  maptest:byId('maptest'),
  context:byId('context'),
  fx:byId('fx'),
  voice:byId('voice'),
  music:byId('music'),
  paths:byId('paths')
};
const playFx=byId('playFx');
const playVoice=byId('playVoice');
const playMusic=byId('playMusic');
const stopButton=byId('stop');
const playButtons=[playFx,playVoice,playMusic];
const samples={};
let audioContext=null;
let activeSource=null;
let activeButton=null;
let running=false;

const setRow=(id,ok,message)=>{
  rows[id].className=ok?'ok':'bad';
  rows[id].textContent=message;
};

const setStatus=(message)=> {
  status.textContent=message;
};


const stopPlayback=()=>{
  if(activeSource){
    try{activeSource.stop();}catch(_){}
    try{activeSource.disconnect();}catch(_){}
    activeSource=null;
  }
  activeButton=null;
  stopButton.disabled=true;
  for(const button of playButtons){
    button.disabled=!samples[button.dataset.sample];
  }
};

const decodeEntry=async(entry)=>{
  let bytes;
  if(entry.data){
    const binary=atob(entry.data);
    bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
  }else{
    const response=await fetch(entry.path,{mode:'same-origin',redirect:'error'});
    if(!response.ok) throw new Error('HTTP '+response.status);
    bytes=new Uint8Array(await response.arrayBuffer());
  }
  const buffer=await audioContext.decodeAudioData(bytes.buffer);
  if(!(buffer.duration>0)) throw new Error('Nulová dĺžka');
  return buffer;
};

const checkPaths=async()=>{
  const paths=['assets/game-1.1.1.js','assets/game-1.1.1.css'];
  const results=[];
  for(const path of paths){
    try{
      const response=await fetch(path,{mode:'same-origin',redirect:'error'});
      const type=response.headers.get('content-type')||'';
      if(!response.ok) throw new Error('HTTP '+response.status);
      if(/text\/html/i.test(type)) throw new Error('MIME je HTML');
      results.push(path+': OK');
    }catch(error){
      results.push(path+': '+error.message);
    }
  }
  const ok=results.every((item)=>item.endsWith(': OK'));
  setRow('paths',ok,ok?'JS + CSS · OK':results.join(' | '));
  return ok;
};

const checkMaps=()=>{
  let passed=0;
  const errors=[];
  for(let level=1;level<=6;level++){
    for(let size=0;size<=2;size++){
      try{
        const game=new Game(level===6?1:level,1,false,{seed:621336,...(level===6?{war:true}:{}),size,terrain:size,single:true,bonus:1});
        if(!(game.W>0)) throw new Error('neplatná šírka');
        if(!Array.isArray(game.sites)||game.sites.length!==4) throw new Error('očakávané 4 lokality');
        if(game.bonusMet()) throw new Error('bonus je splnený');
        if(level===6){
          if(game.level!==1||!game.war) throw new Error('úroveň 6 musí používať vojnovú hru na úrovni 1');
          const scout=game.team(1).find(enemy=>enemy.type==='scout');
          if(!scout) throw new Error('chýba skaut na úrovni 6');
          scout.hp=0;
          game.started=true;
          game.step(.05);
          if(game.over) throw new Error('vojnová hra sa nesmie skončiť');
        }
        passed++;
      }catch(error){
        errors.push('úroveň '+level+', veľkosť '+size+': '+error.message);
      }
    }
  }
  setRow('maptest',passed===18,passed+' / 18'+(errors.length?' | '+errors.join(' | '):''));
  return passed===18;
};

const checkStorage=()=>{
  const key='__pi_diagnostic_621336__';
  let previous=null;
  let hadPrevious=false;
  try{
    previous=localStorage.getItem(key);
    hadPrevious=previous!==null;
    localStorage.setItem(key,'1');
    const value=localStorage.getItem(key);
    if(value!=='1') throw new Error('hodnota sa neuložila');
    if(hadPrevious) localStorage.setItem(key,previous);
    else localStorage.removeItem(key);
    setRow('storage',true,'Dostupné');
    return true;
  }catch(error){
    try{
      if(hadPrevious&&previous!==null) localStorage.setItem(key,previous);
      else localStorage.removeItem(key);
    }catch(_){}
    setRow('storage',false,'localStorage zlyhal: '+error.message);
    return false;
  }
};

const checkWebGL=()=>{
  try{
    const canvas=document.createElement('canvas');
    canvas.width=1;
    canvas.height=1;
    const gl=canvas.getContext('webgl2');
    if(!gl) throw new Error('WebGL2 nie je dostupný');
    gl.clearColor(1,0,0,1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const pixel=new Uint8Array(4);
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    if(pixel[0]!==255||pixel[1]!==0||pixel[2]!==0||pixel[3]!==255){
      throw new Error('neplatný pixel '+Array.from(pixel).join(','));
    }
    setRow('gl',true,'Vykreslenie OK');
    return true;
  }catch(error){
    setRow('gl',false,'WebGL2 zlyhal: '+error.message);
    return false;
  }
};

const startPlayback=async(button)=>{
  const key=button.dataset.sample;
  const buffer=samples[key];
  if(!buffer||!audioContext) return;
  stopPlayback();
  try{
    if(audioContext.state==='suspended') await audioContext.resume();
    const source=audioContext.createBufferSource();
    const gain=audioContext.createGain();
    gain.gain.value=0.2;
    source.buffer=buffer;
    source.connect(gain);
    gain.connect(audioContext.destination);
    activeSource=source;
    activeButton=button;
    source.onended=()=>{
      if(activeSource===source){
        activeSource=null;
        activeButton=null;
        stopButton.disabled=true;
        for(const item of playButtons) item.disabled=!samples[item.dataset.sample];
      }
      try{source.disconnect();gain.disconnect();}catch(_){}
    };
    source.start(0,0,Math.min(6,buffer.duration));
    stopButton.disabled=false;
    for(const item of playButtons) item.disabled=item===button||!samples[item.dataset.sample];
  }catch(error){
    stopPlayback();
    setStatus('Prehrávanie zlyhalo: '+error.message);
  }
};

for(const button of playButtons){
  button.dataset.sample=button===playFx?'order':button===playVoice?'entank0':'track-01';
  button.disabled=true;
  button.addEventListener('click',()=>startPlayback(button));
}
stopButton.disabled=true;
stopButton.addEventListener('click',stopPlayback);

runButton.addEventListener('click',async()=>{
  if(running) return;
  running=true;
  stopPlayback();
  for(const key of Object.keys(samples)) delete samples[key];
  for(const id of ['gl','storage','maptest','context','fx','voice','music','paths']){
    rows[id].className='';
    rows[id].textContent='';
  }
  for(const button of playButtons) button.disabled=true;
  progress.value=0;
  runButton.disabled=true;
  setStatus('Kontrola prebieha…');
  let contextRunning=false;
  let total=0;
  const groups=[
    ['fx',16,'order'],
    ['voice',144,'entank0'],
    ['music',12,'track-01']
  ];
  try{
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(AudioCtx){
try{if(!audioContext){audioContext=new AudioCtx();}if(audioContext.state!=='running'){await audioContext.resume();}contextRunning=audioContext.state==='running';}catch(e){contextRunning=false;}

    }
    setRow('context',contextRunning,contextRunning?'AudioContext beží':'AudioContext sa nespustil');
    if(!contextRunning){
      for(const [group] of groups) setRow(group,false,'Zvuk sa nespustil');
    }
    checkWebGL();
    checkStorage();
    checkMaps();
    await checkPaths();
    if(contextRunning){
      for(const [group,expected,sample] of groups){
        let count=0;
        let failed=0;
        let lastError='';
        for(const key of Object.keys(manifest[group]||{})){
          try{
            const value=manifest[group][key];
            const buffer=await decodeEntry(group==='voice'?{data:value.split(',')[1]}:{path:value});
            if(key===sample) samples[sample]=buffer;
            count++;
          }catch(error){
            failed++;
            lastError=error.message;
          }
          total++;
          progress.value=total;
          setRow(group,false,count+' / '+expected+(failed?' · '+failed:''));
        }
        const ok=count===expected&&failed===0;
        setRow(group,ok,count+' / '+expected+(failed?' · '+lastError:''));
      }
    }
    for(const button of playButtons) button.disabled=!samples[button.dataset.sample];
    const allOk=Object.keys(rows).every(id=>rows[id].className==='ok');
    const warning=Object.keys(rows).some(id=>rows[id].className==='bad');
    setStatus(allOk?'Všetky kontroly prešli. Prehrávanie spustite tlačidlami.':warning?'Niektoré kontroly zlyhali. Skúste to znova.':'Kontrola je hotová');
  }catch(error){
    setStatus('Kontrola zlyhala');
  }finally{
    running=false;
    runButton.disabled=false;
  }
});
