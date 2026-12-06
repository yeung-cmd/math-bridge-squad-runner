import {createArena} from './scene.js';
const $=id=>document.getElementById(id);
const move=createArena(document.querySelector('canvas'));
const modes={add:'二十以內加法',carry:'五十以內進位加法',multiply:'個位乘個位',missing:'填寫缺數'};
const teams=['藍隊','橙隊'],selectors=[$('blueMode'),$('orangeMode')];
for(const select of selectors)for(const [key,label] of Object.entries(modes))select.add(new Option(label,key));
const panels=teams.map((team,i)=>{
 const el=document.createElement('article');el.className='panel';
 el.innerHTML='<div class="team"><b></b><span></span></div><div class="question"></div><div class="answers"></div><p class="note" aria-live="polite"></p>';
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
 round++;picks=[null,null];questions=selectors.map(s=>question(s.value));
 while(questions[0].prompt===questions[1].prompt)questions[1]=question(selectors[1].value);
 $('round').textContent='第 '+round+' ／ 10 回合';$('result').textContent='兩隊請各自選答案';$('next').hidden=true;
 panels.forEach((p,i)=>{
  p.querySelector('.team span').textContent='答啱 '+correct[i]+' 題';p.querySelector('.note').textContent='請選答案';
  p.querySelector('.question').textContent=questions[i].prompt;
  p.querySelector('.answers').replaceChildren(...questions[i].choices.map(n=>{
   const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-label',teams[i]+'選 '+n);return b;
  }));
 });
}
function submit(i,n){
 if(done||picks[i]!==null)return;
 picks[i]=n;tone(i?392:330);
 for(const b of panels[i].querySelectorAll('button')){b.disabled=true;b.classList.toggle('picked',Number(b.textContent)===n)}
 panels[i].querySelector('.note').textContent='已作答，等候對方';
 if(picks.includes(null))return;
 const won=questions.map((q,k)=>q.answer===picks[k]);
 const delta=Number(won[1])-Number(won[0]);position+=delta;
 done=Math.abs(position)===3||round===10;
 panels.forEach((p,k)=>{
  correct[k]+=Number(won[k]);p.querySelector('.team span').textContent='答啱 '+correct[k]+' 題';
  p.querySelector('.note').textContent=(won[k]?'✓ 答啱！':'正解：')+questions[k].solution;
  for(const b of p.querySelectorAll('button'))b.classList.toggle('correct',Number(b.textContent)===questions[k].answer);
 });
 move(position,done);$('track').firstElementChild.style.left=(50+position*15)+'%';
 const location=position===0?'繩結喺中央':teams[Number(position>0)]+'領先 '+Math.abs(position)+' 格';
 $('meter').setAttribute('aria-label',location);
 $('result').textContent=done?(position===0?'平手！':teams[Number(position>0)]+'勝出！')+'　'+location:(delta===0?'兩隊打和，繩結不動':teams[Number(delta>0)]+'拉近一格')+' · '+location;
 $('next').textContent=done?'再玩一場':'下一回合 ›';$('next').hidden=false;
 if(done){$('round').textContent='完場 · '+round+' 回合';[440,554,659].forEach((f,k)=>tone(f,k*.12))}
}
$('start').onclick=()=>{
 round=0;position=0;correct=[0,0];done=false;move(0);$('track').firstElementChild.style.left='50%';$('meter').setAttribute('aria-label','繩結喺中央');
 $('setup').hidden=true;$('match').hidden=false;nextRound();
};
$('next').onclick=()=>{if(!done){nextRound();return}move(0);$('track').firstElementChild.style.left='50%';$('meter').setAttribute('aria-label','繩結喺中央');$('round').textContent='雙人對戰';$('match').hidden=true;$('setup').hidden=false;$('start').focus()};
