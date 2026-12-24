export const total=e=>e.cycles*e.phases.reduce((a,x)=>a+x.s,0);
export const REST=30;
export function intro(e,first){
  const head=first?'Здравствуйте. Устройтесь удобно, расслабьте плечи. Первое упражнение':`Хорошо. Отдохните ${REST} секунд. Следующее упражнение`;
  return `${head}: ${e.name}. ${e.how} ${e.care}`.trim();
}
export function at(e,t){
  if(t>=total(e))return null;
  const len=total(e)/e.cycles, cycle=Math.floor(t/len);
  let r=t-cycle*len;
  for(let i=0;i<e.phases.length;i++){const ph=e.phases[i];
    if(r<ph.s)return{...ph,i,cycle,part:r/ph.s,key:cycle+':'+i};
    r-=ph.s;}
  const i=e.phases.length-1;return{...e.phases[i],i,cycle,part:1,key:cycle+':'+i};
}
// точки MediaPipe Pose: 0 нос, 11 и 12 плечи
export function measure(lm,aspect=1){
  const n=lm?.[0],a=lm?.[11],b=lm?.[12];
  if(!n||!a||!b||[n,a,b].some(q=>(q.visibility??1)<.5||q.x<0||q.x>1||q.y<0||q.y>1))return null;
  const dx=(a.x-b.x)*aspect, dy=a.y-b.y, w=Math.hypot(dx,dy);
  if(w<.05)return null;
  const y=(a.y+b.y)/2;
  return{w,y,tilt:Math.abs(dy/dx),neck:(y-n.y)/w};
}
export const NOTES={
  lost:'Я вас плохо вижу. Сядьте так, чтобы были видны голова и плечи.',
  far:'Вы сместились. Вернитесь, пожалуйста, на прежнее расстояние.',
  tilt:'Выровняйте плечи, мягко и без усилия.',
  shoulders:'Плечи поднимаются. Отпустите их вниз, дышите ниже.',
  slouch:'Чуть выпрямите спину и поднимите подбородок.'
};
export function judge(m,base){
  if(!m)return'lost';
  if(!base)return null;
  if(Math.abs(m.w/base.w-1)>.25)return'far';
  if(m.tilt>.12)return'tilt';
  if(m.neck<base.neck*.8)return(base.y-m.y)/base.w>.07?'shoulders':'slouch';
  if((base.y-m.y)/base.w>.12)return'shoulders';
  return null;
}
export function average(list){
  if(!list.length)return null;
  return Object.fromEntries(Object.keys(list[0]).map(k=>[k,list.reduce((s,m)=>s+m[k],0)/list.length]));
}
// замечание звучит, если ошибка держится hold с, и не чаще чем раз в gap с
export function coach(hold=1.5,gap=9){
  let cur=null,since=0,last=-Infinity;
  return(code,t)=>{
    if(code!==cur){cur=code;since=t;}
    if(!code||t-since<hold||t-last<gap)return null;
    last=t;return code;
  };
}
