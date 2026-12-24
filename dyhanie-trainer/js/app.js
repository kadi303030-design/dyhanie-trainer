import{EXERCISES}from'./exercises.js';
import{total,at,measure,judge,average,coach,NOTES}from'./engine.js';
const $=id=>document.getElementById(id);
let ex,run=0,stream,landmarker;
const show=id=>['home','card','run'].forEach(s=>$(s).hidden=s!==id);
function say(text){
  if(!text||!window.speechSynthesis)return;
  const u=new SpeechSynthesisUtterance(text);
  const ru=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('ru'));
  const female=ru.filter(v=>/milena|милена|katya|катя|irina|svetlana|alena/i.test(v.name));
  u.voice=female.find(v=>/enhanced|premium|natural|улучш/i.test(v.name))||female[0]||ru[0]||null;
  u.lang='ru-RU';u.rate=.88;u.pitch=1.05;
  speechSynthesis.cancel();speechSynthesis.speak(u);
}
const read=()=>{try{return JSON.parse(localStorage.getItem('hist'))||[]}catch{return[]}};
function history(){const h=read();$('hist').textContent=h.length?`Занятий завершено: ${h.length}. Последнее: ${h.at(-1).name}, ${h.at(-1).date}`:'';}
for(const e of EXERCISES){
  const b=document.createElement('button');b.textContent=e.name;
  const s=document.createElement('small');s.textContent=`${e.use} Около ${Math.max(1,Math.round(total(e)/60))} мин.`;b.append(s);
  b.onclick=()=>{if(!$('ok').checked){alert('Сначала отметьте, что прочитали предупреждение.');return;}
    ex=e;for(const k of['name','use','how','care'])$(k).textContent=e[k];$('miss').textContent='Частая ошибка: '+e.miss;show('card');};
  $('list').append(b);
}
async function camera(){
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
  $('video').srcObject=stream;$('video').hidden=false;await $('video').play();
  if(!landmarker){
    const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
    const{FilesetResolver,PoseLandmarker}=await import(base+'/vision_bundle.mjs');
    landmarker=await PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks(base+'/wasm'),{runningMode:'VIDEO',
      baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'}});
  }
}
function stop(){run++;stream?.getTracks().forEach(t=>t.stop());stream=null;$('video').hidden=true;window.speechSynthesis?.cancel();}
async function start(){
  stop();const id=run;show('run');$('title').textContent=ex.name;$('note').textContent='';
  $('phase').textContent='Готовимся';say('Здравствуйте. Устройтесь удобно, расслабьте плечи. '+ex.how);
  let watching=false;
  if($('cam').checked){try{await camera();watching=true;}catch{if(id===run)$('note').textContent='Камера или модель недоступны. Занимаемся без контроля.';}}
  if(id!==run){stream?.getTracks().forEach(t=>t.stop());return;}
  let lock;try{lock=await navigator.wakeLock?.request('screen')}catch{}
  const tip=coach(),samples=[];let base=null,t0=null,last='',seen=0,notes=0;
  const ready=performance.now()+Math.max(8000,ex.how.length*85);
  const tick=now=>{
    if(id!==run){lock?.release();return;}
    let m=null;
    if(watching&&now-seen>200){seen=now;
      const v=$('video');m=measure(landmarker.detectForVideo(v,now).landmarks[0],v.videoWidth/v.videoHeight);
      if(t0===null){if(m)samples.push(m);}
      else{const code=tip(judge(m,base),now/1000);
        if(code){notes++;$('note').textContent=NOTES[code];say(NOTES[code]);}
        else if(!judge(m,base))$('note').textContent='';}
    }
    if(t0===null){
      if(now>=ready){base=average(samples.slice(-15));
        if(watching&&!base){$('note').textContent=NOTES.lost;}else t0=now;}
    }else{
      const ph=at(ex,(now-t0)/1000);
      if(!ph){const h=read();h.push({name:ex.name,date:new Date().toLocaleDateString('ru'),notes});
        try{localStorage.setItem('hist',JSON.stringify(h.slice(-100)))}catch{}
        stop();lock?.release();history();$('phase').textContent='Занятие окончено';
        $('note').textContent=watching?`Замечаний: ${notes}`:'';say('Вы хорошо поработали. Подышите спокойно и не спешите вставать.');return;}
      if(ph.key!==last){last=ph.key;$('phase').textContent=ph.t||'Выдох';
        if(ph.s>=2&&!(speechSynthesis?.speaking))say(ph.t);}
      const scale=ph.k==='in'?.45+.55*ph.part:ph.k==='out'?1-.55*ph.part:null;
      if(scale&&!matchMedia('(prefers-reduced-motion:reduce)').matches)$('orb').style.transform=`scale(${scale})`;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
$('start').onclick=start;$('back').onclick=()=>show('home');$('stop').onclick=()=>{stop();show('home');};
history();
