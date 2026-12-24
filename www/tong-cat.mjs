import {t} from './locale.mjs';

/* The tong's cat. It lives on the edge of mama's panel: strolls, sits, washes, plays, naps, and answers to a tap. */
const eyes=(a,b,y)=>`<g class="cat-open"><ellipse cx="${a}" cy="${y}" rx="3.1" ry="4.2" fill="#2b1810"/><ellipse cx="${b}" cy="${y}" rx="3.1" ry="4.2" fill="#2b1810"/><circle cx="${a+1.1}" cy="${y-1.6}" r="1.2" fill="#fff"/><circle cx="${b+1.1}" cy="${y-1.6}" r="1.2" fill="#fff"/></g><path class="cat-shut" d="M${a-4} ${y}q4 4 8 0M${b-4} ${y}q4 4 8 0" fill="none"/>`;
const head=(x,y,a=-8,b=8)=>`<path d="M${x-18} ${y-4}L${x-16} ${y-23}L${x-4} ${y-15}h8L${x+16} ${y-23}L${x+18} ${y-4}C${x+21} ${y+9} ${x+11} ${y+16} ${x} ${y+16}S${x-21} ${y+9} ${x-18} ${y-4}Z" fill="#eb9443"/><path d="M${x-14} ${y-17}l1-3 5 5zM${x+14} ${y-17}l-1-3-5 5z" fill="#f3a9a0" stroke="none"/><path d="M${x} ${y-14}v6M${x-5} ${y-13}l1 4M${x+5} ${y-13}l-1 4" stroke="#b95f1f" fill="none"/><ellipse cx="${x+(a+b)/2}" cy="${y+8}" rx="9" ry="6.4" fill="#fff0da" stroke="none"/>${eyes(x+a,x+b,y)}<path d="M${x+(a+b)/2-2.4} ${y+4.6}h4.8l-2.4 2.6z" fill="#d9606f" stroke="none"/><path d="M${x+(a+b)/2} ${y+7}q-1 3.4-4 2.6m4-2.6q1 3.4 4 2.6" fill="none" stroke-width="1.6"/><path d="M${x-14} ${y+6}l-9-1.5M${x-14} ${y+9}l-8 2M${x+14} ${y+6}l9-1.5M${x+14} ${y+9}l8 2" stroke="#fff0da" stroke-width="1" fill="none"/>`;
const tail=(d,c)=>`<g class="${c}"><path d="${d}" fill="none" stroke="#2b1810" stroke-width="11"/><path d="${d}" fill="none" stroke="#eb9443" stroke-width="6.6"/></g>`;
const leg=(x,c,fill)=>`<path class="cat-leg ${c}" d="M${x+5} 56l1 25q0 5-5 5h-4q-4 0-3.500-5l1.500-25" fill="${fill}"/>`;
const ART=`<svg viewBox="0 0 124 90" aria-hidden="true" stroke="#2b1810" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
<ellipse class="cat-shade" cx="60" cy="87" rx="36" ry="2.600" fill="#0006" stroke="none"/>
<g class="cat-pose cat-walk">${tail('M28 48C12 46 8 32 14 18','cat-tail')}${leg(40,'l1','#cd7a30')}${leg(82,'l2','#cd7a30')}<path d="M24 50C24 37 40 35 58 37S92 37 92 52 78 69 58 68 24 66 24 50Z" fill="#eb9443"/><path d="M42 38l2 10M54 37.500l1 10M66 37.500l0 9" stroke="#b95f1f" fill="none"/><path d="M40 65q18 4 36 0" stroke="#fff0da" stroke-width="4" fill="none"/>${leg(33,'l2','#eb9443')}${leg(76,'l1','#eb9443')}<g class="cat-dish"><path d="M94 80h26q-3 7-8 7h-10q-5 0-8-7z" fill="#e9f1ee"/><ellipse cx="107" cy="80" rx="13" ry="2.800" fill="#fff"/></g><g class="cat-head">${head(94,34,-3,10)}</g></g>
<g class="cat-pose cat-sit">${tail('M76 80C96 84 104 74 100 60','cat-tail')}<path d="M40 86C34 66 44 48 60 48S86 66 80 86Z" fill="#eb9443"/><path d="M52 56q8 6 16 0q2 14-8 18q-10-4-8-18z" fill="#fff0da" stroke="none"/><path d="M42 68l7 2M41 75l7 1M78 68l-7 2M79 75l-7 1" stroke="#b95f1f" fill="none"/><path d="M47 86q0-8 6.500-8t6.500 8zM60 86q0-8 6.500-8t6.500 8z" fill="#fff0da"/><g class="cat-head">${head(60,32)}</g><path class="cat-paw" d="M70 70q-2-18 0-26q5-6 10 0q2 10 0 28" fill="#eb9443"/><g class="cat-ball"><circle cx="98" cy="78" r="8" fill="#e2536d"/><path d="M92 74q7 1 11 8M94 84q1-8 8-12" fill="none" stroke="#8e2440" stroke-width="1.500"/></g></g>
<g class="cat-pose cat-sleep"><g class="cat-breath"><path d="M22 74C22 56 42 50 62 50S100 58 100 74Q100 86 84 86H38Q22 86 22 74Z" fill="#eb9443"/><path d="M62 51l1 9M74 52l-1 9M85 56l-3 8" stroke="#b95f1f" fill="none"/></g>${tail('M96 76C98 88 74 82 60 82','cat-curl')}<g transform="translate(0 4)">${head(40,65)}</g></g>
</svg><span class="cat-air" aria-hidden="true"></span>`;

/* What it feels like doing next. It never repeats itself, and at night it mostly naps. */
export const MOODS={walk:[0,5],sit:[3200,2],wash:[3800,2],stretch:[1900,1],play:[4200,2],sleep:[13000,2]};
export function nextMood(last,night=false,random=Math.random){
  if(last==='sleep')return 'stretch';
  const pool=Object.entries(MOODS).filter(([name])=>name!==last).flatMap(([name,[,weight]])=>Array(name==='sleep'&&night?6:weight).fill(name));
  return pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];
}

export function bindTongCat(root,{sound=()=>{},night=()=>false,random=Math.random}={}){
  const ledge=root?.querySelector('.mama-says');if(!ledge)return;
  const still=matchMedia('(prefers-reduced-motion: reduce)'),cat=document.createElement('button');
  cat.type='button';cat.id='tong-cat';cat.innerHTML=ART;ledge.prepend(cat);
  const air=cat.querySelector('.cat-air');let x=16,mood='sit',timer=0,pets=0,petTimer=0;
  const label=()=>cat.setAttribute('aria-label',t('বিড়ালটারে আদর করেন','Pet the cat'));
  const reach=()=>Math.max(24,ledge.clientWidth*(innerWidth<800?.6:.8)-cat.offsetWidth);
  const later=(run,ms)=>{clearTimeout(timer);timer=setTimeout(run,ms);};
  const place=(to,ms=0)=>{x=to;cat.style.transitionDuration=ms+'ms';cat.style.transform=`translateX(${to}px)`;};
  const where=()=>new DOMMatrixReadOnly(getComputedStyle(cat).transform).m41;
  const act=(name,ms)=>{mood=name;cat.dataset.do=name;later(next,ms);};
  const float=(marks,step=260)=>{air.replaceChildren(...marks.map((mark,i)=>{const s=document.createElement('i');s.textContent=mark;s.style.animationDelay=i*step+'ms';s.style.left=30+i*18+'%';return s;}));};
  function go(to,speed,then=next){
    const from=where();place(from);void cat.offsetWidth;to=Math.max(12,Math.min(reach(),to));
    if(still.matches){place(to);return then();}
    const far=Math.abs(to-from),ms=far/speed*1000;
    if(far<6)return then();
    cat.classList.toggle('faces-left',to<from);mood='walk';cat.dataset.do=speed>90?'run':'walk';place(to,ms);later(then,ms);
  }
  function next(){
    air.replaceChildren();
    if(document.hidden)return later(next,4000);
    if(still.matches)return act(mood==='sit'?'sleep':'sit',15000);
    const pick=nextMood(mood,night(),random);
    if(pick!=='walk')return act(pick,MOODS[pick][0]*(pick==='sleep'&&night()?1.8:1)*(.85+random()*.4));
    const span=reach()-12;let to=12+random()*span;if(Math.abs(to-x)<span*.3)to=x>12+span/2?12:reach();
    go(to,34);
  }
  const hold=()=>place(where());
  cat.onclick=()=>{
    hold();clearTimeout(petTimer);petTimer=setTimeout(()=>{pets=0;},2600);
    if(mood==='sleep'){pets=0;sound('meow');float(['?']);return act('stretch',1900);}
    if(++pets>=5){pets=0;sound('meow');air.replaceChildren();return go(where()>reach()/2?12:reach(),150,()=>act('wash',3800));}
    sound(pets===1?'meow':'purr');float(['♥','♥','♥']);act('purr',2600);
  };
  // Tap the empty part of the stall and the cat runs over to look.
  root.addEventListener('click',event=>{
    if(event.target.closest('button,a,.mama-says'))return;
    go(event.clientX-ledge.getBoundingClientRect().left-cat.offsetWidth/2,120,()=>act('play',3000));
  });
  // Tea for you, milk for the cat.
  new MutationObserver(()=>{
    if(root.dataset.tea==='pouring')go(reach(),110,()=>act('sit',4000));
    else if(root.dataset.tea==='served'){hold();cat.classList.remove('faces-left');act('drink',5200);}
  }).observe(root,{attributes:true,attributeFilter:['data-tea']});
  addEventListener('resize',()=>{if(where()>reach())place(reach());});
  addEventListener('app-language-change',label);
  label();place(16);act('sit',1200);if(!still.matches)later(()=>go(reach(),34),1200);
}
