'use strict';
const garden = document.getElementById('garden');
const canvas = document.getElementById('fireflies');
const ctx = canvas.getContext('2d');
const partyCanvas=document.createElement('canvas');
partyCanvas.id='party-effects';partyCanvas.setAttribute('aria-hidden','true');garden.appendChild(partyCanvas);
const partyContext=partyCanvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const audio = document.getElementById('birthday-audio');
const musicButton = document.getElementById('music-button');
const musicLabel = document.getElementById('music-label');
const wishButton = document.getElementById('wish-button');
const wishLabel = document.getElementById('wish-label');
const sceneUI = garden.querySelector('.scene-ui');
const copy = garden.querySelector('.copy');
const toast = document.getElementById('toast');
const rand = (min, max) => min + Math.random() * (max - min);
let width = 0, height = 0, frame = 0, previous = 0, time = 0, frames = 0;
let celebrating = false, audioPending = false, toastTimer;
let motes = [], petals = [], bursts = [];
let partyParticles=[],balloons=[],partyEvents=[],partyStart=-1,rainClock=0;
const partyPalette=['#ef5fa3','#a571e5','#51bddd','#f5c451','#f18d68','#72c9ae'];
audio.volume = .42;

// Use a larger logical canvas only for exceptionally small viewports.
// Normal phones retain their real pixel sizes and a flexible cake slot.
function fitCopy() {
 const composition=garden.querySelector('.composition');
 const style=getComputedStyle(composition);
 const available=composition.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
 if(getComputedStyle(copy).display==='contents') {
  const intro=garden.querySelector('.intro').offsetHeight;
  const actions=garden.querySelector('.actions').offsetHeight;
  const cakeStyle=getComputedStyle(garden.querySelector('.cake-space'));
  const spacing=parseFloat(cakeStyle.paddingTop)+parseFloat(cakeStyle.paddingBottom);
  const cake=Math.max(1,Math.min(380,composition.clientWidth*.78,(available-intro-actions-spacing)/.84));
  composition.style.setProperty('--cake-size',`${cake}px`);
 } else {
  const gap=parseFloat(style.columnGap);
  const usableWidth=composition.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
  const cake=Math.max(1,Math.min(620,available*.86,usableWidth-copy.offsetWidth-gap));
  composition.style.setProperty('--desktop-cake-size',`${cake}px`);
  copy.style.setProperty('--copy-scale',String(Math.min(1,available/Math.max(copy.offsetHeight,1))));
 }
}
function fitViewport() {
 const w=garden.clientWidth,h=garden.clientHeight;
 const landscape=w>h;
 const scale=Math.min(1,w/(landscape?568:320),h/(landscape?300:480));
 sceneUI.style.setProperty('--layout-scale',String(scale));
 sceneUI.style.setProperty('--layout-width',`${w/scale}px`);
 sceneUI.style.setProperty('--layout-height',`${h/scale}px`);
 requestAnimationFrame(fitCopy);
}

// The flowers are small native vector ornaments, so they stay crisp on phones.
function flower(x, y, size) {
 const lobes = Array.from({length:5}, (_,i) => {
  const angle = i / 5 * Math.PI * 2 - Math.PI / 2;
  return `<ellipse class="flower" cx="${Math.cos(angle)*size*.5}" cy="${Math.sin(angle)*size*.5}" rx="${size*.4}" ry="${size*.55}" transform="rotate(${i*72} ${Math.cos(angle)*size*.5} ${Math.sin(angle)*size*.5})"/>`;
 }).join('');
 return `<g transform="translate(${x} ${y})">${lobes}<circle class="flower-center" r="${size*.2}"/></g>`;
}
const stems = '<path class="stem" d="M110 280Q104 160 70 70M115 280Q145 175 160 120M105 270Q72 210 34 177M120 280Q177 235 201 186"/>';
const leaves = '<path class="leaf" d="M100 222Q61 225 65 191Q93 193 100 222ZM94 176Q116 137 127 157Q126 179 94 176ZM134 216Q140 181 162 183Q161 210 134 216ZM61 207Q35 210 28 191Q50 186 61 207ZM172 222Q181 193 200 203Q197 223 172 222Z"/>';
document.getElementById('botanicals').innerHTML = ['left','right','center'].map(side => `<svg class="botanical botanical-${side}" viewBox="0 0 230 280">${stems}${leaves}${flower(70,70,23)}${flower(160,120,17)}${flower(34,177,14)}${flower(201,186,18)}</svg>`).join('');
const ribbons=document.createElement('div');ribbons.className='party-ribbons';ribbons.setAttribute('aria-hidden','true');
ribbons.innerHTML=['left','right'].map(side=>`<svg class="party-ribbon ribbon-${side}" viewBox="0 0 150 400"><defs><linearGradient id="ribbon-${side}" x2="1" y2="1"><stop stop-color="#ea8dbb"/><stop offset=".5" stop-color="#a78ee8"/><stop offset="1" stop-color="#77c8dd"/></linearGradient></defs><path d="M70-20C10 45 120 65 65 120S20 190 74 224s28 67-7 104" fill="none" stroke="url(#ribbon-${side})" stroke-width="5"/><path d="M100-10Q70 85 115 138T105 250" fill="none" stroke="#efc46d" stroke-width="2"/><path d="M68 323l5 11 12 1-9 8 2 12-10-6-11 6 2-12-8-8 12-1Z" fill="#e3b55e"/><path d="M65 119C15 80 13 147 65 119C115 80 125 145 65 119Z" fill="#eeb0d5" stroke="#c68fba" stroke-width="1"/></svg>`).join('');garden.appendChild(ribbons);

function resize() {
 fitViewport();
 const rect = garden.getBoundingClientRect();
 width = rect.width; height = rect.height;
 const ratio = Math.min(devicePixelRatio || 1, 1.75);
 canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
 ctx?.setTransform(ratio,0,0,ratio,0,0);
 partyCanvas.width=canvas.width;partyCanvas.height=canvas.height;partyContext?.setTransform(ratio,0,0,ratio,0,0);
 motes = Array.from({length:width < 700 ? 32 : 54}, () => ({x:rand(0,width),y:rand(0,height),radius:rand(.8,2),phase:rand(0,Math.PI*2),speed:rand(2,7)}));
 const petalCount=width<700?30:48;
 petals = Array.from({length:petalCount}, (_,i) => ({x:rand(0,width),y:height*i/petalCount,size:rand(5,width<700?11:15),phase:rand(0,6.28),speed:rand(12,28),color:['#d976ae','#a880db','#77bed1','#e8b45d','#e8a0c8'][i%5],flower:i%7===0}));
 render(0);
}
function star(x,y,r,angle) {
 ctx.save(); ctx.translate(x,y); ctx.rotate(angle); ctx.beginPath();
 ctx.moveTo(0,-r);ctx.quadraticCurveTo(r*.2,-r*.2,r,0);ctx.quadraticCurveTo(r*.2,r*.2,0,r);ctx.quadraticCurveTo(-r*.2,r*.2,-r,0);ctx.quadraticCurveTo(-r*.2,-r*.2,0,-r);ctx.fill();ctx.restore();
}
function petalShape(c,size){c.beginPath();c.moveTo(0,-size);c.bezierCurveTo(size*1.3,-size*.6,size*.7,size*.6,0,size);c.bezierCurveTo(-size*.75,size*.35,-size*.7,-size*.5,0,-size);c.fill();}
function addPartyParticle(p){partyParticles.push(p);const limit=width<700?360:650;if(partyParticles.length>limit)partyParticles.splice(0,partyParticles.length-limit);}
function cannon(){
 for(let i=0;i<(width<700?100:180);i++){const side=i%2===0?1:-1;addPartyParticle({x:side===1?0:width,y:height*.82,vx:side*rand(width*.2,width*.7),vy:-rand(height*.55,height*1.03),life:rand(3,5),size:rand(3,7),angle:rand(0,6.28),spin:rand(-7,7),color:partyPalette[i%6],kind:'confetti'});}
}
function firework(x,y){
 for(let i=0,n=width<700?38:64;i<n;i++){const a=i/n*Math.PI*2,v=rand(65,Math.min(width,height)*.34);addPartyParticle({x:x*width,y:y*height,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(1.3,2.2),size:rand(1.8,3.5),angle:a,spin:0,color:partyPalette[i%6],kind:'spark'});}
}
function launchCelebration(){
 partyParticles=[];balloons=[];partyEvents=[];partyStart=-1;rainClock=0;
 if(reducedMotion.matches)return;
 partyStart=time;cannon();
 partyEvents=[{at:.35,x:.18,y:.23},{at:1.1,x:.84,y:.2},{at:2.1,cannon:true},{at:2.3,x:.5,y:.12},{at:3.4,x:.12,y:.43},{at:4.5,x:.87,y:.42},{at:5.6,x:.28,y:.17},{at:6.7,x:.72,y:.18}];
 balloons=Array.from({length:width<700?8:12},(_,i)=>({x:width*(i%2?rand(.79,.96):rand(.04,.21)),y:height+rand(30,height*.55),r:rand(width<700?14:22,width<700?24:35),speed:rand(42,70),phase:rand(0,6.28),color:partyPalette[i%6]}));
}
function drawCelebration(dt){
 const c=partyContext;if(!c)return;c.clearRect(0,0,width,height);
 if(partyStart>=0){const age=time-partyStart;
  while(partyEvents.length&&partyEvents[0].at<=age){const e=partyEvents.shift();if(e.cannon)cannon();else firework(e.x,e.y);}
  if(age<9){rainClock+=dt;while(rainClock>.1){rainClock-=.1;for(let i=0;i<(width<700?3:6);i++)addPartyParticle({x:rand(0,width),y:-15,vx:rand(-25,25),vy:rand(35,75),life:rand(5,8),size:rand(3,7),angle:rand(0,6.28),spin:rand(-3,3),color:partyPalette[Math.floor(rand(0,6))],kind:'petal'});}}
 }
 for(let i=balloons.length-1;i>=0;i--){const b=balloons[i];b.y-=b.speed*dt;if(b.y<-b.r*4){balloons.splice(i,1);continue;}c.save();c.translate(b.x+Math.sin(time*.7+b.phase)*13,b.y);c.rotate(Math.sin(time+b.phase)*.06);c.globalAlpha=.82;c.strokeStyle='#aa8aa190';c.lineWidth=.8;c.beginPath();c.moveTo(0,b.r);c.bezierCurveTo(-12,b.r*2,10,b.r*2.5,0,b.r*3.7);c.stroke();const g=c.createLinearGradient(-b.r,-b.r,b.r,b.r);g.addColorStop(0,'#fff5fa');g.addColorStop(.35,b.color);g.addColorStop(1,b.color);c.fillStyle=g;c.beginPath();c.ellipse(0,0,b.r,b.r*1.2,0,0,Math.PI*2);c.fill();c.fillStyle='#ffffffa0';c.beginPath();c.ellipse(-b.r*.38,-b.r*.42,b.r*.14,b.r*.35,.4,0,Math.PI*2);c.fill();c.restore();}
 for(let i=partyParticles.length-1;i>=0;i--){const p=partyParticles[i];p.life-=dt;if(p.life<=0){partyParticles.splice(i,1);continue;}const oldX=p.x,oldY=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;p.vy+=(p.kind==='confetti'?150:p.kind==='spark'?20:7)*dt;if(p.kind==='spark'){p.vx*=Math.pow(.45,dt);p.vy*=Math.pow(.75,dt);}c.save();c.globalAlpha=Math.min(.9,p.life*.7);c.fillStyle=p.color;
  if(p.kind==='spark'){c.strokeStyle=p.color;c.lineWidth=p.size*.55;c.beginPath();c.moveTo(oldX-p.vx*.05,oldY-p.vy*.05);c.lineTo(p.x,p.y);c.stroke();c.beginPath();c.arc(p.x,p.y,p.size,0,Math.PI*2);c.fill();}
  else{c.translate(p.x,p.y);c.rotate(p.angle);c.scale(Math.cos(p.angle*.7),1);if(p.kind==='petal')petalShape(c,p.size);else c.fillRect(-p.size*.5,-p.size,p.size,p.size*1.7);}c.restore();
 }
}
function render(dt) {
 if (!ctx) return;
 time += dt; frames++;
 ctx.clearRect(0,0,width,height);
 for(const m of motes) {
  m.y -= m.speed * dt; if(m.y < -10) m.y = height + 10;
  const x = m.x + Math.sin(time*.25+m.phase)*15;
  ctx.globalAlpha = .25 + (Math.sin(time*.8+m.phase)+1)*.23;
  ctx.fillStyle = '#fff8d5'; ctx.shadowBlur = 9; ctx.shadowColor = '#eecf87';
  ctx.beginPath();ctx.arc(x,m.y,m.radius,0,Math.PI*2);ctx.fill();
 }
 ctx.shadowBlur = 0;
 for(const p of petals) {
  p.y += p.speed*dt;if(p.y > height+20){p.y = -20;p.x=rand(0,width);}
  ctx.save();ctx.translate(p.x+Math.sin(time*.5+p.phase)*35,p.y);ctx.rotate(time*.4+p.phase);
  ctx.globalAlpha = .48;ctx.fillStyle = p.color;
  if(p.flower){for(let j=0;j<5;j++){ctx.rotate(Math.PI*2/5);ctx.beginPath();ctx.ellipse(0,-p.size*.6,p.size*.4,p.size*.6,0,0,Math.PI*2);ctx.fill();}ctx.fillStyle='#fff1b5';ctx.beginPath();ctx.arc(0,0,p.size*.25,0,Math.PI*2);ctx.fill();}
  else{ctx.scale(Math.cos(time*.55+p.phase)*.35+.7,1);petalShape(ctx,p.size);}ctx.restore();
 }
 for(let i=bursts.length-1;i>=0;i--) {
  const p=bursts[i];p.life-=dt;
  if(p.life<=0){bursts.splice(i,1);continue;}
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.petal?10*dt:3*dt;p.angle+=p.spin*dt;
  ctx.globalAlpha = Math.min(.85,p.life*.6);ctx.fillStyle=p.color;
  if(p.petal){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.beginPath();ctx.ellipse(0,0,p.size*.55,p.size,0,0,Math.PI*2);ctx.fill();ctx.restore();}
  else{ctx.shadowBlur=8;ctx.shadowColor=p.color;star(p.x,p.y,p.size,p.angle);ctx.shadowBlur=0;}
 }
 ctx.globalAlpha=1;
 drawCelebration(dt);
}
function animate(now) {
 frame=0;
 if(document.hidden || reducedMotion.matches)return;
 const elapsed=now-previous;
 if(elapsed >= (width < 700 ? 1000/30 : 1000/60)-1){render(Math.min(elapsed/1000,.05));previous=now;}
 frame=requestAnimationFrame(animate);
}
function start(){if(!frame&&!document.hidden&&!reducedMotion.matches){previous=performance.now();frame=requestAnimationFrame(animate);}}
function stop(){cancelAnimationFrame(frame);frame=0;}
function sprinkle(x,y,count,celebration=false) {
 if(reducedMotion.matches)return;
 for(let i=0;i<count;i++) {
  const angle=rand(0,Math.PI*2),speed=rand(12,celebration?130:45);
  bursts.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed-(celebration?50:15),life:rand(1.2,celebration?5:2),size:rand(2,celebration?7:4),angle,spin:rand(-2,2),petal:celebration&&i%3!==0,color:['#c0a3cf','#f6d7e3','#c9ab6a','#fff2c7'][i%4]});
 }
 if(bursts.length>240)bursts.splice(0,bursts.length-240);
}
garden.addEventListener('pointerdown',event => {
 if(event.target.closest('button'))return;
 const rect=garden.getBoundingClientRect();sprinkle(event.clientX-rect.left,event.clientY-rect.top,14);
},{passive:true});
function notify(message){toast.textContent=message;toast.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('visible'),4000);}
function updateMusic(){const playing=!audio.paused;musicButton.classList.toggle('playing',playing);musicButton.setAttribute('aria-pressed',String(playing));musicButton.setAttribute('aria-label',playing?'暂停生日歌':'播放生日歌');musicLabel.textContent=playing?'播放中':'生日歌';}
async function playMusic(){
 if(audioPending)return;audioPending=true;musicButton.setAttribute('aria-busy','true');
 try{await audio.play();}catch{notify('生日歌暂时没放出来，再点一下试试。');}finally{audioPending=false;musicButton.removeAttribute('aria-busy');updateMusic();}
}
musicButton.addEventListener('click',()=>{if(audio.paused)void playMusic();else audio.pause();});
audio.addEventListener('play',updateMusic);audio.addEventListener('pause',updateMusic);
audio.addEventListener('error',()=>{updateMusic();notify('音乐没有加载成功，刷新一下试试。');});
wishButton.addEventListener('click',async()=>{
 if(celebrating){celebrating=false;garden.classList.remove('celebrating');wishLabel.textContent='许个愿，吹蜡烛';document.getElementById('birthday-wish').innerHTML='愿大鱼头的新一岁，有花、有光，<br>也有好多好多的小确幸。';bursts=[];partyParticles=[];balloons=[];partyEvents=[];partyStart=-1;drawCelebration(0);if(reducedMotion.matches)render(0);return;}
 wishButton.disabled=true;
 if(audio.paused)void playMusic();
 celebrating=true;garden.classList.add('celebrating');
 wishLabel.textContent='生日快乐，俞彤！';
 document.getElementById('birthday-wish').innerHTML='愿你被爱包围，<br>也永远自在、闪闪发光。';
 const cake=garden.querySelector('.cake-stage').getBoundingClientRect(),rect=garden.getBoundingClientRect();
 sprinkle(cake.left-rect.left+cake.width/2,cake.top-rect.top+cake.height*.4,100,true);
 launchCelebration();
 setTimeout(()=>{wishLabel.textContent='再点亮蜡烛';wishButton.disabled=false;},1800);
 if(reducedMotion.matches)render(0);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else start();});
reducedMotion.addEventListener('change',()=>{stop();if(reducedMotion.matches){bursts=[];partyParticles=[];balloons=[];partyEvents=[];partyStart=-1;render(0);}else start();});
const cakeImage=document.getElementById('birthday-cake');
cakeImage.addEventListener('error',()=>notify('蛋糕还没加载出来，刷新一下试试。'));
new ResizeObserver(resize).observe(garden);
window.addEventListener('resize',fitViewport);
document.fonts.ready.then(fitViewport);
window.yutouScene=Object.freeze({getStats:()=>({frames,celebrating,particles:bursts.length,petals:petals.length,partyParticles:partyParticles.length,balloons:balloons.length,pendingEvents:partyEvents.length,partyAge:partyStart<0?null:time-partyStart,reducedMotion:reducedMotion.matches})});
resize();start();
