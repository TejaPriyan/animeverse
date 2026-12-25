// @ts-nocheck -- imperative canvas/DOM mini-games, mounted by React through <Minigames/> in App.tsx.
import { blip } from '../audio';
import { finishGame, get, mutate } from '../store';
import { detectBeats, judge, toNotes } from '../rhythm';
import { battleAct, battleScore, newBattle } from '../combat';
import { ASSETS, artUrl } from '../assets';

const ART = Object.fromEntries(ASSETS.map(a => [a.id, artUrl(a)]));
const el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [x, v] of Object.entries(a)) { if (v === false || v == null) continue; if (x.startsWith('on')) e[x] = v; else e.setAttribute(x, v === true ? '' : v); } for (const c of k.flat()) if (c != null && c !== false) e.append(c); return e; };
const art = (id, cls = '') => { const i = el('img', { class: cls, alt: '', draggable: 'false' }); i.src = ART[id] || ''; i.onerror = () => i.replaceWith(el('div', { class: 'art-missing ' + cls }, '?')); return i; };

function memoryGame(end){const ids=['portrait-sakura-girl','portrait-bunny-girl','portrait-chibi-girl','portrait-astral-boy','portrait-moon-girl','portrait-yukata-girl'],deck=[...ids,...ids].sort(()=>Math.random()-.5);let open=[],moves=0,found=0,busy=false;const info=el('p',{},'Moves: 0'),grid=el('div',{class:'mem'}),back=()=>el('span',{},'?');
deck.forEach(id=>{const b=el('button',{class:'mcard','aria-label':'Hidden card'},back());b.onclick=()=>{if(busy||b.classList.contains('up'))return;b.classList.add('up');b.replaceChildren(art(id));blip(700);open.push([b,id]);if(open.length<2)return;moves++;info.textContent='Moves: '+moves;busy=true;const[[a,x],[c,y]]=open;
if(x===y){found++;open=[];busy=false;blip(900);if(found===6)setTimeout(()=>end(Math.max(20,200-moves*8),20+Math.max(0,14-moves)*4,25,`Matched every pair in ${moves} moves.`),400)}else setTimeout(()=>{[a,c].forEach(z=>{z.classList.remove('up');z.replaceChildren(back())});open=[];busy=false},800)};grid.append(b)});return el('div',{},info,grid)}
function fishGame(end){let cast=1,score=0,pos=0,dir=1,zone=[40,60],live=true,raf;const msg=el('p',{role:'status'},'Cast 1/5: press Space or Reel in when the marker is in the green zone.'),bar=el('div',{class:'fbar'}),zn=el('i',{class:'fz'}),mk=el('b',{class:'fm'});bar.append(zn,mk);
const nz=()=>{const w=Math.max(10,22-cast*2),s=10+Math.random()*(80-w);zone=[s,s+w];zn.style.left=s+'%';zn.style.width=w+'%'};nz();
const hit=()=>{if(!live)return;const ok=pos>=zone[0]&&pos<=zone[1],perfect=ok&&Math.abs(pos-(zone[0]+zone[1])/2)<3;score+=perfect?30:ok?20:0;blip(ok?880:300);msg.textContent=perfect?'Perfect catch!':ok?'Caught one!':'It got away...';
if(cast>=5){live=false;setTimeout(()=>{if(score>=40){const nf=Math.max(1,Math.floor(score/35));mutate(d=>{d.inv.fish=(d.inv.fish??0)+nf;});}end(score,Math.round(score/4),score>=80?30:15,score>=100?'A great haul! +Sea Bass for cooking!':score>=40?'Caught fresh Sea Bass!':'A modest catch.');},600);return}cast++;msg.textContent+=` Cast ${cast}/5.`;nz()};
const kh=e=>{if(e.code==='Space'&&!e.repeat){e.preventDefault();hit()}};addEventListener('keydown',kh);
const step=()=>{if(!bar.isConnected||!live){removeEventListener('keydown',kh);return}pos+=dir*(.45+cast*.12)*(get().settings.reduced?.6:1);if(pos>=100||pos<=0)dir*=-1;mk.style.left=pos+'%';raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step);return el('div',{},msg,bar,el('button',{onclick:hit},'Reel in'))}
function digGame(end){const N=6,cx=Math.random()*N|0,cy=Math.random()*N|0;let left=8,over=false;const msg=el('p',{role:'status'},'Dig up the buried chest in 8 digs. Warmer colors mean closer!'),grid=el('div',{class:'dig'});
for(let i=0;i<N*N;i++){const x=i%N,y=i/N|0,b=el('button',{class:'dcell','aria-label':`Dig row ${y+1}, column ${x+1}`});b.onclick=()=>{if(over||b.disabled)return;b.disabled=true;left--;const d=Math.abs(x-cx)+Math.abs(y-cy);blip(d?400:900);
if(!d){over=true;b.textContent='Chest';b.className='dcell hit';msg.textContent='You found the chest!';setTimeout(()=>end(100-(7-left)*10,30+left*5,30,'Treasure found!'),500)}else{b.className='dcell '+(d<=1?'hot':d<=3?'warm':'cold');b.textContent=d<=1?'Hot':d<=3?'Warm':'Cold';msg.textContent=left+' digs left';if(!left){over=true;setTimeout(()=>end(10,5,10,'The chest stays hidden this time.'),500)}}};grid.append(b)}return el('div',{},msg,grid)}
function hopGame(end){const cv=el('canvas',{width:420,height:200,'aria-label':'Cloud Hop course'}),c=cv.getContext('2d'),GY=150,img=new Image();img.src=ART['portrait-sakura-girl'];let y=GY,vy=0,t=0,score=0,orbs=0,obs=[],live=true,last=performance.now(),spawn=0;
const jump=()=>{if(y>=GY-1&&live){vy=-9.5;blip(660)}};const kh=e=>{if(e.code==='Space'||e.key==='ArrowUp'){e.preventDefault();if(!e.repeat)jump()}};addEventListener('keydown',kh);cv.onpointerdown=jump;
const finish=()=>{live=false;removeEventListener('keydown',kh);setTimeout(()=>end(score,Math.round(score/5),15,t>1500?'You cleared the whole course!':'You tripped on a hurdle.'),300)};
const step=now=>{if(!cv.isConnected){removeEventListener('keydown',kh);return}if(!live)return;const dt=Math.min(40,now-last)/16.7;last=now;t+=dt;spawn-=dt;const sp=4+t/400;
if(spawn<=0){obs.push(Math.random()<.35?{x:430,w:16,h:16,y:GY-60-Math.random()*20,o:1}:{x:430,w:22,h:30+Math.random()*14,y:0,o:0});spawn=55+Math.random()*45-t/60}
vy+=.5*dt;y=Math.min(GY,y+vy*dt);if(y>=GY)vy=0;obs.forEach(o=>o.x-=sp*dt);obs=obs.filter(o=>o.x>-30);
for(const o of obs){const oy=o.o?o.y:GY+28-o.h;if(o.x<62&&o.x+o.w>34&&y+28>oy&&y<oy+o.h){if(o.o){o.x=-99;orbs++;blip(900)}else{blip(200);finish();return}}}
score=Math.floor(t/4)+orbs*15;c.fillStyle='#bfe8f5';c.fillRect(0,0,420,200);c.fillStyle='#f6dfb4';c.fillRect(0,GY+28,420,40);
obs.forEach(o=>{if(o.o){c.fillStyle='#ffd27a';c.beginPath();c.arc(o.x+8,o.y+8,8,0,7);c.fill()}else{c.fillStyle='#8a5a3a';c.fillRect(o.x,GY+28-o.h,o.w,o.h)}});
c.save();c.beginPath();c.arc(48,y+14,14,0,7);c.clip();if(img.complete)c.drawImage(img,34,y,28,28);c.restore();c.fillStyle='#2a2350';c.fillText('Score '+score,8,16);
if(t>1500){finish();return}requestAnimationFrame(step)};requestAnimationFrame(step);return el('div',{},el('p',{},'Press Space or tap to jump hurdles and grab the gold orbs.'),cv)}
function rhythmGame(end){const box=el('div'),msg=el('p',{role:'status'},'Choose a song from your device (analyzed locally in your browser, never uploaded) or try the demo beat. Automatic beat detection can be imperfect. Keys: D F J K, or tap a lane.');
const run=(notes,play,len)=>{const cv=el('canvas',{width:320,height:420,'aria-label':'Rhythm lanes'}),c=cv.getContext('2d'),H=360,SP=300,keys='dfjk';let pts=0,combo=0,best=0,hits=0,live=true,flash='';const ctx=play(),t0=ctx.currentTime,now=()=>ctx.currentTime-t0;
const press=l=>{if(!live)return;const n=notes.find(x=>!x.done&&x.lane===l&&Math.abs(x.t-now())<.15);if(!n){combo=0;return}n.done=true;const j=judge(n.t-now());pts+=j==='perfect'?100:50;combo++;best=Math.max(best,combo);hits++;flash=j;blip(j==='perfect'?900:700)};
const kh=e=>{const l=keys.indexOf(e.key.toLowerCase());if(l>=0&&!e.repeat){e.preventDefault();press(l)}};addEventListener('keydown',kh);cv.onpointerdown=e=>{const r=cv.getBoundingClientRect();press(Math.min(3,Math.floor((e.clientX-r.left)/r.width*4)))};
const stop=()=>{live=false;removeEventListener('keydown',kh);try{ctx.close()}catch{}};
const step=()=>{if(!cv.isConnected){stop();return}const t=now();notes.forEach(n=>{if(!n.done&&t-n.t>.15){n.done=true;combo=0}});c.fillStyle='#2a2350';c.fillRect(0,0,320,420);
for(let i=0;i<4;i++){c.fillStyle=i%2?'#352d66':'#2f2860';c.fillRect(i*80,0,80,420);c.fillStyle='#fff';c.fillText('DFJK'[i],i*80+36,408)}c.fillStyle='#f28aa6';c.fillRect(0,H,320,4);
notes.forEach(n=>{if(n.done)return;const y=H-(n.t-t)*SP;if(y<-20||y>430)return;c.fillStyle='#ffd27a';c.beginPath();c.roundRect(n.lane*80+10,y-10,60,20,8);c.fill()});c.fillStyle='#fff';c.fillText(`Score ${pts}  Combo ${combo}  ${flash}`,8,16);
if(t>len+1){stop();const acc=Math.round(pts/notes.length);end(acc,Math.round(acc/3),20+(best>=notes.length*.6?10:0),`Best combo ${best}, ${hits}/${notes.length} hits.`);return}requestAnimationFrame(step)};
box.replaceChildren(el('p',{},'Hit the lane key as notes reach the pink line.'),cv);requestAnimationFrame(step)};
const file=el('input',{type:'file',accept:'audio/*',onchange:async e=>{const f=e.target.files[0];if(!f)return;msg.textContent='Analyzing locally...';try{const ctx=new AudioContext();await ctx.resume();const buf=await ctx.decodeAudioData(await f.arrayBuffer()),notes=toNotes(detectBeats(buf.getChannelData(0),buf.sampleRate).filter(t=>t>1.5&&t<60));if(notes.length<8){msg.textContent='I could not find a clear beat in that file. Try another song or the demo.';return}
run(notes,()=>{const s=ctx.createBufferSource();s.buffer=buf;s.connect(ctx.destination);s.start(ctx.currentTime);return ctx},Math.min(60,buf.duration))}catch{msg.textContent='That file could not be decoded.'}}});
const demo=el('button',{onclick:()=>{const ctx=new AudioContext();ctx.resume();const notes=toNotes([...Array(28)].map((_,i)=>2+i*.5));run(notes,()=>{notes.forEach(n=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=440+n.lane*110;g.gain.value=.05;o.connect(g).connect(ctx.destination);o.start(ctx.currentTime+n.t);o.stop(ctx.currentTime+n.t+.08)});return ctx},16)}},'Play demo beat');
box.append(msg,el('label',{},'Choose a song ',file),el('br'),demo);return box}
function arenaGame(end){
  const store=get();
  const bonus=Math.floor(Object.values(store.friend).reduce((a,v)=>a+v,0)/40);
  const bestFriend=Object.entries(store.friend).sort((a,b)=>b[1]-a[1])[0]?.[0]||'mika';
  const friendName=bestFriend==='kai'?'Kai':bestFriend==='mizu'?'Mizu':'Mika';
  const hasAtk=!!(store.buffs?.atk_boost&&Date.now()<store.buffs.atk_boost);
  let curFloor=1,totCoins=0,totXp=0;
  let b=newBattle(store.level,bonus,curFloor,hasAtk);
  const title=el('p',{style:'font-weight:700;color:#c2476a;margin:0 0 .5rem'},'Starlight Spire · Floor 1/5');
  const log=el('div',{class:'log',role:'log'}),bars=el('div'),btns=el('div',{class:'choices'});
  const bar=f=>el('div',{class:'hp'},el('span',{},`${f.name} ${f.hp}/${f.max}`+(f.name==='You'?` · MP ${f.mp}`:'')),el('i',{style:`width:${f.hp/f.max*100}%`}));
  const nextFloor=()=>{
    curFloor++;title.textContent=`Starlight Spire · Floor ${curFloor}/5`;
    const chp=b.p.hp,cmp=Math.min(6,b.p.mp+2);
    b=newBattle(store.level,bonus,curFloor,hasAtk);b.p.hp=Math.min(b.p.max,chp+25);b.p.mp=cmp;
    draw();
  };
  const draw=()=>{
    bars.replaceChildren(bar(b.p),bar(b.e));
    log.replaceChildren(...b.log.slice(-4).map(l=>el('p',{},l)));
    if(b.over==='win'){
      totCoins+=25*curFloor;totXp+=35*curFloor;
      if(curFloor<5){btns.replaceChildren(el('button',{onclick:nextFloor},`Proceed to Floor ${curFloor+1} ➔`));return;}
      setTimeout(()=>end(battleScore(b),totCoins+50,totXp+60,'Spire Conquered! All 5 floors cleared!'),600);return;
    }
    if(b.over==='lose'){setTimeout(()=>end(battleScore(b),totCoins+10,totXp+15,`Fell on Floor ${curFloor}.`),600);return;}
    const actions=[['attack','Attack'],['skill','Star Strike (2 MP)'],['guard','Guard'],['heal','Heal (2 MP)'],['assist',`Call ${friendName} (${b.assistUsed?'Used':'Ready'})`]];
    btns.replaceChildren(...actions.map(([a,l])=>el('button',{
      disabled:!!b.over||((a==='skill'||a==='heal')&&b.p.mp<2)||(a==='assist'&&b.assistUsed),
      onclick:()=>{b=battleAct(b,a,friendName);blip(a==='assist'?960:520);draw();}
    },l)));
  };
  draw();
  return el('div',{},el('p',{},'Ascend the 5-floor Starlight Spire. Friendship assists and food buffs empower you!'),title,bars,log,btns);
}
const GAMES={memory:{name:'Memory Match',desc:'Flip portraits and match the pairs. Fewer moves, more coins.',run:memoryGame},fish:{name:'Pier Fishing',desc:'Time your reel-in to land five catches. Win Fresh Sea Bass for cooking!',run:fishGame},dig:{name:'Treasure Dig',desc:'Use hot and cold hints to find the buried chest.',run:digGame},hop:{name:'Cloud Hop',desc:'Run the obstacle course: jump hurdles, grab orbs.',run:hopGame},rhythm:{name:'Rhythm Stage',desc:'Play along to your own music (analyzed locally) or a demo beat.',run:rhythmGame},arena:{name:'Starlight Spire',desc:'5-floor Roguelite arena against scaling celestial foes with Companion Assists.',run:arenaGame}};
function minigames(){const wrap=el('div');const menu=()=>wrap.replaceChildren(el('p',{},'Win coins and XP. Best scores save with your game.'),el('div',{class:'grid'},...Object.entries(GAMES).map(([id,g])=>el('article',{class:'card'},el('h3',{},g.name),el('p',{},g.desc),el('p',{class:'tag'},'Best: '+(get().records[id]||0)),el('button',{onclick:()=>launch(id)},'Play')))));
const launch=id=>{const end=(score,coins,xp,msg)=>{finishGame(id,score,coins,xp);wrap.replaceChildren(el('h3',{},'Result'),el('p',{role:'status'},`${msg} Score ${score}. +${coins} coins, +${xp} XP.`),el('div',{class:'choices'},el('button',{onclick:()=>launch(id)},'Play again'),el('button',{onclick:menu},'Back')))};wrap.replaceChildren(GAMES[id].run(end))};menu();return wrap}

export { minigames };
