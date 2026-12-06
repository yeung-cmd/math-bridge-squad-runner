import {createArena} from './scene.js';
const $=id=>document.getElementById(id);
const move=createArena(document.querySelector('canvas'));
const modes={add:'二十以內加法',carry:'五十以內進位加法',multiply:'個位乘個位',missing:'填寫缺數'};
const teams=['藍隊','橙隊'],selectors=[$('blueMode'),$('orangeMode')];
for(const select of selectors)for(const [key,label] of Object.entries(modes))select.add(new Option(label,key));
const panels=teams.map((team,i)=>{
 const el=document.createElement('article');el.className='panel';
 el.innerHTML='<div class="team"><b></b><span></span></div><div class="clock"><strong></strong><div><i></i></div></div><div class="question"></div><div class="answers"></div><p class="note" aria-live="polite"></p>';
 el.querySelector('b').textContent=team;document.querySelector('.panels').append(el);
 el.querySelector('.answers').addEventListener('click',event=>{
  const button=event.target.closest('button');if(button)submit(i,Number(button.textContent));
 });
 return el;
});
const rand=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function question(mode){
 let a=rand(2,9),b=rand(2,9);
 if(mode==='carry'){a=10*rand(1,3)+a;b=rand(10-a%10,9)}
 const product=mode==='multiply',missing=mode==='missing',op=product?'×':'+',total=product?a*b:a+b;
 const answer=missing?b:total;
 const options=new Set([answer]);while(options.size<3)options.add(Math.max(0,answer+rand(-4,4)));
 const choices=[...options];for(let i=2;i>0;i--){const j=rand(0,i);[choices[i],choices[j]]=[choices[j],choices[i]]}
 return {prompt:missing?a+' + □ = '+total:a+' '+op+' '+b+' = ?',solution:a+' '+op+' '+b+' = '+total,answer,choices};
}
let round,position,correct,picks,questions,done,audio;
const ROUND_MS=5000, REVEAL_MS=1600;
let phase="setup",deadline=0,timer=0,revealTimer=0;
const TIMEOUT=Symbol("timeout");
function tone(freq,delay=0){
 if(!audio||$('sound').getAttribute('aria-pressed')!=='true')return;
 const osc=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime+delay;
 osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.09,at+.015);gain.gain.exponentialRampToValueAtTime(.0001,at+.28);osc.connect(gain).connect(audio.destination);osc.start(at);osc.stop(at+.30);
}
$('sound').onclick=async()=>{
 const enabled=$('sound').getAttribute('aria-pressed')!=='true';
 if(enabled){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;audio??=new Audio();await audio.resume()}
 $('sound').setAttribute('aria-pressed',String(enabled));$('sound').textContent=enabled?'關閉聲音':'開啟聲音';if(enabled)tone(440);
};
function nextRound(){
 clearInterval(timer);clearTimeout(revealTimer);phase='answer';
 round++;picks=[null,null];questions=selectors.map(s=>question(s.value));
 while(questions[0].prompt===questions[1].prompt)questions[1]=question(selectors[1].value);
 $('round').textContent='第 '+round+' ／ 10 回合';$('result').textContent='兩隊請各自選答案';$('replay').hidden=true;
 panels.forEach((p,i)=>{
  p.querySelector('.team span').textContent='答啱 '+correct[i]+' 題';p.querySelector('.note').textContent='請選答案';
  p.querySelector('.question').textContent=questions[i].prompt;
  p.querySelector('.answers').replaceChildren(...questions[i].choices.map(n=>{
   const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-label',teams[i]+'選 '+n);return b;
  }));
 });
 deadline=performance.now()+ROUND_MS;
 tick();timer=setInterval(tick,50);
}
function clock(i,label,fraction){
 const panel=panels[i];
 panel.querySelector('.clock strong').textContent=label;
 panel.querySelector('.clock i').style.transform='scaleX('+fraction+')';
}
function tick(){
 if(phase!=='answer')return;
 const left=Math.max(0,deadline-performance.now());
 panels.forEach((p,i)=>{
  if(picks[i]!==null)return;
  if(left>0){clock(i,Math.ceil(left/1000)+' 秒',left/ROUND_MS);return}
  picks[i]=TIMEOUT;clock(i,'時間到',0);
  for(const button of p.querySelectorAll('button'))button.disabled=true;
 });
 if(left===0)resolveRound();
}
function submit(i,n){
 if(phase!=='answer'||picks[i]!==null)return;
 if(performance.now()>=deadline){tick();return}
 clock(i,'已作答',(deadline-performance.now())/ROUND_MS);
 picks[i]=n;tone(i?392:330);
 for(const b of panels[i].querySelectorAll('button')){b.disabled=true;b.classList.toggle('picked',Number(b.textContent)===n)}
 panels[i].querySelector('.note').textContent='已作答，等候對方';
 if(!picks.includes(null))resolveRound();
}
function resolveRound(){
 if(phase!=='answer')return;
 phase='reveal';clearInterval(timer);
 const won=questions.map((q,k)=>q.answer===picks[k]);
 const delta=Number(won[1])-Number(won[0]);position+=delta;
 done=Math.abs(position)===3||round===10;
 panels.forEach((p,k)=>{
  correct[k]+=Number(won[k]);p.querySelector('.team span').textContent='答啱 '+correct[k]+' 題';
  p.querySelector('.note').textContent=(won[k]?'✓ 答啱！':picks[k]===TIMEOUT?'逾時，正解：':'正解：')+questions[k].solution;
  for(const b of p.querySelectorAll('button'))b.classList.toggle('correct',Number(b.textContent)===questions[k].answer);
 });
 move(position,done);$('track').firstElementChild.style.left=(50+position*15)+'%';
 const location=position===0?'繩結喺中央':teams[Number(position>0)]+'領先 '+Math.abs(position)+' 格';
 $('meter').setAttribute('aria-label',location);
 $('result').textContent=done?(position===0?'平手！':teams[Number(position>0)]+'勝出！')+'　'+location:(delta===0?'兩隊打和，繩結不動':teams[Number(delta>0)]+'拉近一格')+' · '+location;
 $('replay').hidden=!done;
 if(!done)revealTimer=setTimeout(nextRound,REVEAL_MS);
 if(done){$('round').textContent='完場 · '+round+' 回合';[440,554,659].forEach((f,k)=>tone(f,k*.12))}
}
$('start').onclick=()=>{
 round=0;position=0;correct=[0,0];done=false;move(0);$('track').firstElementChild.style.left='50%';$('meter').setAttribute('aria-label','繩結喺中央');
 $('setup').hidden=true;$('match').hidden=false;nextRound();
};
$('replay').onclick=()=>{phase='setup';move(0);$('track').firstElementChild.style.left='50%';$('meter').setAttribute('aria-label','繩結喺中央');$('round').textContent='雙人對戰';$('match').hidden=true;$('setup').hidden=false;$('start').focus()};

// Background tabs must not silently play multiple rounds while the class is away.
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){clearInterval(timer);clearTimeout(revealTimer);return}
 if(phase==='answer'){tick();if(phase==='answer')timer=setInterval(tick,50)}
 else if(phase==='reveal'&&!done)revealTimer=setTimeout(nextRound,REVEAL_MS);
});
