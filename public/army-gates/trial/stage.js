'use strict';
const el=id=>document.getElementById(id);
const doors=[el('left'),el('right')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let troops;
try { troops=createKnights(el('troops')); }
catch(error){
  el('note').hidden=false;
  el('note').textContent='無法顯示立體騎士，請用支援立體圖像的瀏覽器開啟。';
  throw error;
}
const quiz=cannonQuestions('addsub',20,2,0);
const dots=[...document.querySelectorAll('#track i')];
let count,index,round,paused,finished,feedback,mistakes,startX,elapsed=0,last=0;
function reset(){
  count=20;index=mistakes=0;
  paused=finished=false;
  feedback=null;startX=null;
  el('shade').hidden=true;el('resume').hidden=false;
  showRound();
}
function showRound(){
  dots.forEach((d,i)=>d.classList.toggle('done',i<index));
  el('track').setAttribute('aria-label','已完成 '+index+'／5');
  el('count').textContent=count;
  el('count').hidden=false;el('note').hidden=true;
  el('king').hidden=index===5;
  if(index===5){
    finished=true;
    el('resume').hidden=true;
    openPanel('外城攻破！','三道數學門和兩道算術題全部完成。\n士兵 '+count+' 人　再試 '+mistakes+' 次');
    return;
  }
  const math=index%2===1;
  el('count').hidden=math;
  el('math').hidden=!math;el('choices').hidden=math;
  el('task').textContent=math?'算出正確答案':'選士兵較多的門';
  if(math){
    round=quiz();el('question').textContent=round.prompt;
    el('answers').replaceChildren(...round.options.map((v,i)=>{
      const b=document.createElement('button');b.textContent=v;
      b.onclick=()=>choose(i);return b;
    }));
  }else{
    // Start with the approved example. Later gates compare two distinct results.
    const n=2+Math.floor(Math.random()*7);
    const options=index===0?['+8','×2']:index===2?['+'+n,'+'+(n+2)]:['−'+n,'−'+(n+3)];
    if(index>0&&Math.random()<.5)options.reverse();
    const results=options.map(s=>s==='×2'?count*2:count+Number(s.replace('−','-')));
    round={options,results,answer:Math.max(...results)};
    doors.forEach((d,i)=>{
      d.className='';
      const b=d.querySelector('b');b.textContent=options[i];
      b.classList.toggle('long',options[i].length>2);
      d.setAttribute('aria-label',(i?'右門 ':'左門 ')+options[i]);
    });
  }
}
function choose(side){
  if(paused||finished||feedback)return;
  const gate=!!round.results;
  const value=(round.results||round.options)[side];
  const correct=value===round.answer;
  const selected=round.options[side];
  const msg=gate?count+' '+selected+' ＝ '+value:correct?round.solution:'再算一次';
  if(!correct)mistakes++;
  el('note').textContent=correct?'✓ '+msg:gate?msg+' 人，試另一道門':'再算一次';
  el('note').classList.toggle('bad',!correct);
  el('count').hidden=true;
  el('note').hidden=false;
  el('note').style.top=gate?'55%':'25%';
  if(gate){
    doors[side].className='chosen';doors[1-side].className='fade';
  }
  feedback={age:0,correct,side,gate};
}
doors.forEach((d,i)=>d.onclick=()=>choose(i));
el('field').addEventListener('pointerdown',e=>{
  startX=e.target.closest('button,a,#shade')?null:e.clientX;
});
el('field').addEventListener('pointerup',e=>{
  if(startX!==null && round.results && Math.abs(e.clientX-startX)>el('field').clientWidth*.08)
    choose(Number(e.clientX>startX));
  startX=null;
});
function openPanel(title,detail){
  paused=true;startX=null;
  document.querySelector('h1').textContent=title;
  document.querySelector('p').textContent=detail;
  el('shade').hidden=false;
}
el('pause').onclick=()=>openPanel('已暫停','外城橋頭　已完成 '+index+'／5');
el('resume').onclick=()=>{paused=false;el('shade').hidden=true};
el('reset').onclick=reset;
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&!paused)el('pause').click();
});
document.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.key==='Escape'&&!finished)(paused?el('resume'):el('pause')).click();
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')choose(Number(e.key==='ArrowRight'));
});
let sampleStart=0,samples=0;
function frame(now){
  requestAnimationFrame(frame);
  if(now-last<1000/(paused?5:45))return;
  const dt=Math.min(.1,(now-last)/1000);last=now;
  let move=0,charge=0;
  if(paused||document.hidden){
    sampleStart=0;samples=0;
  }else{
    if(!sampleStart)sampleStart=now;
    samples++;
    if(now-sampleStart>=2000){
      if(samples*1000/(now-sampleStart)<22)troops.reduceCost();
      sampleStart=now;samples=0;
    }
    elapsed+=dt;
    if(feedback){
      const f=feedback;
      f.age+=dt;
      const progress=Math.min(1,f.age/1.65);
      if(f.correct&&!reduced.matches){
        charge=Math.sin(Math.PI*progress)**2;
        if(f.gate)move=(f.side?1:-1)*charge*1.67;
      }
      if(progress>=1){
        feedback=null;
        if(f.correct){
          if(f.gate)count=round.answer;
          index++;showRound();
        }else{
          el('count').hidden=!f.gate;el('note').hidden=true;doors.forEach(d=>d.className='');
        }
      }
    }
  }
  troops.draw(reduced.matches?0:elapsed,count,move,charge,Math.max(0,4-index));
}
reset();requestAnimationFrame(frame);
