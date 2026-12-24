import{EXERCISES}from'./exercises.js';
import{total,at,measure,judge,average,coach,intro,REST,NOTES}from'./engine.js';
const $=id=>document.getElementById(id);
let ex,run=0,stream,landmarker,skip=false;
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
async function start(from){
  stop();const id=run;skip=false;show('run');
  let i=from,watching=false,tip,samples,base,t0,last,notes,ready,wait,seen=0;
  function begin(first){
    ex=EXERCISES[i];$('title').textContent=`${i+1} из ${EXERCISES.length}. ${ex.name}`;$('note').textContent='';
    tip=coach();samples=[];base=null;t0=null;last='';notes=0;
    wait=first?Math.max(8000,ex.how.length*85):REST*1000;ready=performance.now()+wait;
    $('phase').textContent='Готовимся';say(intro(ex,first));
  }
  begin(true);
  if($('cam').checked){try{await camera();watching=true;}catch{if(id===run)$('note').textContent='Камера или модель недоступны. Занимаемся без контроля.';}}
  if(id!==run){stream?.getTracks().forEach(t=>t.stop());return;}
  let lock;try{lock=await navigator.wakeLock?.request('screen')}catch{}
  ready=performance.now()+wait;
  function next(){
    if(i+1<EXERCISES.length){i++;begin(false);return true;}
    stop();lock?.release();history();$('phase').textContent='Урок окончен';$('note').textContent='';
    say('Урок окончен. Вы хорошо поработали. Подышите спокойно и не спешите вставать.');return false;
  }
  const tick=now=>{
    if(id!==run){lock?.release();return;}
    if(skip){skip=false;if(!next())return;}
    let m=null;
    if(watching&&now-seen>200){seen=now;
      const v=$('video');m=measure(landmarker.detectForVideo(v,now).landmarks[0],v.videoWidth/v.videoHeight);
      if(t0===null){if(m&&now>ready-5000)samples.push(m);}
      else{base??=m;const bad=judge(m,base),code=tip(bad,now/1000);
        if(code){notes++;$('note').textContent=NOTES[code];say(NOTES[code]);}
        else if(!bad)$('note').textContent='';}
    }
    if(t0===null){
      $('phase').textContent=`Отдых ${Math.max(0,Math.ceil((ready-now)/1000))} с`;
      if(now>=ready){base=average(samples.slice(-15));t0=now;}
    }else{
      const ph=at(ex,(now-t0)/1000);
      if(!ph){const h=read();h.push({name:ex.name,date:new Date().toLocaleDateString('ru'),notes});
        try{localStorage.setItem('hist',JSON.stringify(h.slice(-100)))}catch{}
        if(!next())return;}
      else{
        if(ph.key!==last){last=ph.key;$('phase').textContent=ph.t||'Выдох';
          if(ph.s>=2&&!window.speechSynthesis?.speaking)say(ph.t);}
        const scale=ph.k==='in'?.45+.55*ph.part:ph.k==='out'?1-.55*ph.part:null;
        if(scale&&!matchMedia('(prefers-reduced-motion:reduce)').matches)$('orb').style.transform=`scale(${scale})`;
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
$('start').onclick=()=>start(EXERCISES.indexOf(ex));
$('all').onclick=()=>{if(!$('ok').checked){alert('Сначала отметьте, что прочитали предупреждение.');return;}start(0);};
$('skip').onclick=()=>skip=true;$('back').onclick=()=>show('home');$('stop').onclick=()=>{stop();show('home');};
history();
