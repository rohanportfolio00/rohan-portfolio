'use strict';
const $=s=>document.querySelector(s),sections=[...document.querySelectorAll('main section')],rm=matchMedia('(prefers-reduced-motion: reduce)').matches,c=$('#stars'),ctx=c.getContext('2d');
const rand=(()=>{let n=4903;return()=>((n=(n*1664525+1013904223)>>>0)/4294967296)})();
const stars=Array.from({length:170},()=>[rand(),rand(),rand()*1.5+.2,rand()*.5+.09,rand()]);
let swidth=0,sheight=0,skyTime=0,skyFrame=0,skyLast=0,moonAngle=0;
function plotSky(time){
 if(!ctx||!swidth)return;
 ctx.clearRect(0,0,swidth,sheight);
 for(const [x,y,r,a,k] of stars){
   const px=(x*swidth+time*(2.2+3.6*k))%swidth, py=(y*sheight+time*(.55+1.3*k))%sheight;
   const alpha=a*(.66+.34*Math.sin(time*(.9+k*1.3)+x*44));
   ctx.fillStyle=k>.88?'rgba(255,174,117,'+alpha+')':'rgba(203,216,250,'+alpha+')';
   ctx.beginPath();ctx.arc(px,py,r,0,Math.PI*2);ctx.fill();
   if(r>1.48&&alpha>.29){ctx.fillStyle='rgba(217,229,250,'+alpha*.28+')';ctx.fillRect(px-.32,py-2.15,.64,4.3);ctx.fillRect(px-2.15,py-.32,4.3,.64)}
 }
}
function drawSky(now){
 skyFrame=0;
 if(document.hidden||rm){skyLast=0;return}
 if(!skyLast)skyLast=now;
 if(now-skyLast>=1000/27){
   const elapsed=Math.min(90,now-skyLast)/1000;
   skyTime+=elapsed;skyLast=now;plotSky(skyTime);
   if(!dragging && scrollY<innerHeight*1.68) orbitMoon(elapsed);
 }
 skyFrame=requestAnimationFrame(drawSky);
}
function sky(){
 if(!ctx)return;
 const d=Math.min(1.5,devicePixelRatio||1);
 swidth=innerWidth;sheight=innerHeight;c.width=swidth*d;c.height=sheight*d;
 ctx.setTransform(d,0,0,d,0,0);plotSky(skyTime);
 if(!rm&&!document.hidden&&!skyFrame)skyFrame=requestAnimationFrame(drawSky);
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!skyFrame&&!rm)skyFrame=requestAnimationFrame(drawSky)});
const moon=$('#moon'), lunarGuide=$('#lunarGuide');
let mx=0,my=0,dragging=null,moonMoved=false,orbitX=0,orbitY=0,orbitRadius=null,moonHoldUntil=0;
function edgesMoon(){
 const size=moon.offsetWidth,l=moon.offsetLeft+size/2,t=moon.offsetTop-size/2;
 return {left:l,right:innerWidth-l-size,top:t,bottom:Math.min(innerHeight,moon.offsetParent?.clientHeight||innerHeight)-t-size};
}
function moveMoon(x,y){
 const edges=edgesMoon(), m=7;
 mx=Math.max(m-edges.left-orbitX,Math.min(edges.right-m-orbitX,x));
 my=Math.max(m-edges.top-orbitY,Math.min(edges.bottom-m-orbitY,y));
 moon.style.setProperty('--moon-x',mx+'px');moon.style.setProperty('--moon-y',my+'px');
}
function orbitMoon(elapsed){
 const edges=edgesMoon();
 const desired=Math.min(94,Math.max(55,innerWidth*.08));
 const available=Math.max(0,Math.min(edges.left,edges.right,edges.top,edges.bottom)-7);
 const radius=Math.min(desired,available);
 if(orbitRadius===null)orbitRadius=radius;
 else orbitRadius+=(radius-orbitRadius)*Math.min(1,elapsed*3);
 if(performance.now()>=moonHoldUntil){
   const ease=Math.min(1,elapsed*2.8);
   mx=Math.abs(mx)<.1?0:mx*(1-ease);
   my=Math.abs(my)<.1?0:my*(1-ease);
   moon.style.setProperty('--moon-x',mx+'px');moon.style.setProperty('--moon-y',my+'px');
   moonAngle=(moonAngle+elapsed*Math.PI*2/34)%(Math.PI*2);
 }
 const tilt=-Math.PI*18/180;
 const px=Math.sin(moonAngle)*orbitRadius,py=-Math.cos(moonAngle)*orbitRadius*.90;
 orbitX=px*Math.cos(tilt)-py*Math.sin(tilt);
 orbitY=px*Math.sin(tilt)+py*Math.cos(tilt);
 // Orbit shrinks at an edge, rather than letting the moon leave the screen.
 orbitX=Math.max(7-edges.left-mx,Math.min(edges.right-7-mx,orbitX));
 orbitY=Math.max(7-edges.top-my,Math.min(edges.bottom-7-my,orbitY));
 moon.style.setProperty('--orbit-x',orbitX.toFixed(2)+'px');moon.style.setProperty('--orbit-y',orbitY.toFixed(2)+'px');
 moon.style.setProperty('--moon-turn',(moonAngle*180/Math.PI).toFixed(2)+'deg');
 lunarGuide.style.setProperty('--orbit-track',Math.max(0,orbitRadius*2).toFixed(2)+'px');
}
moon.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 dragging={id:e.pointerId,x:e.clientX,y:e.clientY,mx,my};moonMoved=false;
 moon.setPointerCapture(e.pointerId);moon.classList.add('dragging');
});
moon.addEventListener('pointermove',e=>{
 if(!dragging||e.pointerId!==dragging.id)return;
 const x=e.clientX-dragging.x,y=e.clientY-dragging.y;
 moonMoved||=Math.abs(x)+Math.abs(y)>4;
 if(moonMoved)moveMoon(dragging.mx+x,dragging.my+y);
});
function stopMoon(){dragging=null;moonHoldUntil=performance.now()+830;moon.classList.remove('dragging')}
moon.addEventListener('pointerup',stopMoon);moon.addEventListener('pointercancel',stopMoon);moon.addEventListener('lostpointercapture',stopMoon);
moon.addEventListener('click',()=>{if(!moonMoved)moveMoon(mx<=-6?0:-14,my>=8?0:9);moonMoved=false});
moon.addEventListener('keydown',e=>{
 const inc={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}[e.key];
 if(inc){e.preventDefault();moonHoldUntil=performance.now()+1100;moveMoon(mx+inc[0],my+inc[1])}
 if(e.key==='Escape')moveMoon(0,0)
});
window.addEventListener('resize',()=>moveMoon(mx,my));
const typed=$('#typed'), home=$('#hello'), audio=$('#audioSwitch'), soundLabel=$('.soundLabel'), volume=$('#soundVolume'), hintWord=$('.hintWords');
let savedVolume=Number(volume.value)||100;
let aCtx, master, soundOn=true, timerIds=[], hintTimers=[], helloCycle=0, audibleKeys=0, replayed=false, lastHeardScroll=-Infinity;
function level(){return Number(volume.value)/100}
function syncAudio(){
 const pending=soundOn&&aCtx?.state!=='running';
 audio.setAttribute('aria-pressed',String(soundOn));
 audio.classList.toggle('awaitsAudio',pending);
 soundLabel.textContent=pending?'Enable sound':soundOn?'Sound on':'Sound off';
 audio.setAttribute('aria-label',pending?'Enable sound':soundOn?'Sound on. Tap to mute.':'Sound off. Tap to unmute.');
 audio.title=pending?'Tap to enable website audio':'Toggle sound';
 if(master&&aCtx){master.gain.setTargetAtTime(soundOn?level():0,aCtx.currentTime,.028)}
}
function unlockAudio(replay){
 if(!soundOn)return;
 const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
 try{
  if(!aCtx){aCtx=new Audio();master=aCtx.createGain();master.gain.value=level();master.connect(aCtx.destination)}
  const onReady=()=>{
   syncAudio();
   if(replay&&soundOn&&!replayed&&aCtx.state==='running'&&audibleKeys===0&&scrollY<innerHeight*.38){
    replayed=true;typeHello();
   }
  };
  if(aCtx.state==='running')onReady();else aCtx.resume().then(onReady).catch(syncAudio);
 }catch{syncAudio()}
}
function tone(kind){
 if(!soundOn||!aCtx||!master||aCtx.state!=='running'||level()===0) return;if(kind==='key')audibleKeys++;
 const t=aCtx.currentTime, wide=kind.startsWith('scroll'), up=kind==='scrollUp', length=wide?.28:.073;
 const count=Math.floor(aCtx.sampleRate*length), buffer=aCtx.createBuffer(1,count,aCtx.sampleRate);
 const data=buffer.getChannelData(0);
 for(let i=0;i<count;i++){const n=(Math.random()-.5)*2,u=i/count;data[i]=wide?n*Math.sin(Math.PI*u)**2*.49:n*Math.exp(-u*10)*.5;}
 const source=aCtx.createBufferSource(), filter=aCtx.createBiquadFilter(), gain=aCtx.createGain(); source.buffer=buffer;
 filter.type='bandpass';filter.Q.value=wide?.7:1.3;filter.frequency.setValueAtTime(wide?(up?1100:340):1500+Math.random()*1200,t);
 if(wide){filter.frequency.exponentialRampToValueAtTime(up?550:1530,t+.115);filter.frequency.exponentialRampToValueAtTime(up?285:560,t+length);lastHeardScroll=performance.now()}
 gain.gain.value=wide?.39:.24;source.connect(filter).connect(gain).connect(master);source.start(t);
 if(!wide){
  const key=aCtx.createOscillator(), tap=aCtx.createGain();
  key.type='triangle';key.frequency.setValueAtTime(545+Math.random()*130,t);
  key.frequency.exponentialRampToValueAtTime(305,t+.04);
  tap.gain.setValueAtTime(.0001,t);tap.gain.exponentialRampToValueAtTime(.085,t+.006);tap.gain.exponentialRampToValueAtTime(.0001,t+.055);
  key.connect(tap).connect(master);key.start(t);key.stop(t+.06);
 }
}
// Pitched glass notes replace the per-letter impact sound.
const greetingNotes=[523.25,659.25,783.99,880,987.77,1046.5];
function introNote(frequency,delay=0,peak=.127,duration=.234){
 if(!soundOn||!aCtx||!master||aCtx.state!=='running'||level()===0||document.hidden)return false;
 const note=aCtx.createOscillator(),env=aCtx.createGain(),t=aCtx.currentTime+delay;
 note.type='sine';note.frequency.value=frequency;
 env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(peak,t+.038);
 env.gain.exponentialRampToValueAtTime(.0001,t+duration);
 note.connect(env).connect(master);note.start(t);note.stop(t+duration+.012);return true;
}
function helloNote(index){
 const hz=greetingNotes[index];
 if(introNote(hz)){audibleKeys++;introNote(hz*2.003,0,.019,.13)}
}
function scrollPromptSound(){introNote(659.25,0,.089,.30);introNote(523.25,.14,.108,.38)}
// Distinct, short entry accents. A single master controls all sounds.
const chapterTones={
 identity:[392,523],services:[293.66,440],toggle:[523,659.25],
 process:[261.63,329.63],orbit:[440,658.5,880],contact:[349.23,261.63]
};
let previousCueAt=-Infinity, previousCue='', chapterHits=0;
function chapterCue(id){
 if(!soundOn||!aCtx||!master||aCtx.state!=='running'||level()===0||document.hidden)return false;
 if(performance.now()-previousCueAt<460)return false;
 const pitches=chapterTones[id];if(!pitches)return false;
 const base=aCtx.currentTime;
 pitches.forEach((pitch,i)=>{
  const t=base+i*(id==='orbit'?.08:.062), end=t+(id==='contact'?.24:.19);
  const o=aCtx.createOscillator(), env=aCtx.createGain();
  o.type=id==='toggle'||id==='process'?'triangle':'sine';
  o.frequency.setValueAtTime(pitch,t);
  if(id==='identity')o.frequency.exponentialRampToValueAtTime(pitch*.86,end);
  const peak=(id==='toggle'?.102:id==='orbit'?.084:.090)/(1+i*.43);
  env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(peak,t+.014);env.gain.exponentialRampToValueAtTime(.0001,end);
  o.connect(env).connect(master);o.start(t);o.stop(end+.01);
 });
 previousCueAt=performance.now();previousCue=id;chapterHits++;return true;
}
let settledScene=-1,pendingScene=-1,chapterTimer=0;
function moveChapterAudio(current,voiceOpacity){
 if(voiceOpacity<.45)return;
 if(settledScene===-1){settledScene=current;return}
 if(current===settledScene){pendingScene=-1;return}
 if(current===pendingScene)return;
 pendingScene=current;clearTimeout(chapterTimer);
 const defer=Math.max(90,480-(performance.now()-previousCueAt));
 const candidate=pendingScene;
 chapterTimer=setTimeout(()=>{
   if(candidate!==pendingScene||settledScene===candidate)return;
   const active=sections[candidate];
   if(!active||active.getBoundingClientRect().top>innerHeight*.62||Number(active.style.getPropertyValue('--vis'))<.45){pendingScene=-1;return;}
   settledScene=candidate;pendingScene=-1;
   // The orange spark already supplies the quiet first transition sound.
   if(active.id==='identity'&&sparkSoundPlayed)return;
   if(active.id!=='hello')chapterCue(active.id);
 },defer);
}
function typeHello(resetHint=true){
 timerIds.forEach(clearTimeout);timerIds=[];clearTimeout(helloCycle);
 const prompt=['Scroll','to','explore'];
 const openingDelay=resetHint?640:0;
 home.classList.remove('typed','selected','capturing');typed.textContent=rm?'Hello':'';
 if(resetHint){
  hintTimers.forEach(clearTimeout);hintTimers=[];home.classList.remove('hintReady');hintWord.textContent=rm?prompt.join(' '):'';
 }
 if(rm){home.classList.add('typed','hintReady');return}
 const cadence=[543,935,1310,1695,2090];
 cadence.forEach((at,i)=>timerIds.push(setTimeout(()=>{typed.textContent='Hello'.slice(0,i+1);helloNote(i)},openingDelay+at)));
 timerIds.push(setTimeout(()=>{home.classList.add('typed');helloNote(5)},openingDelay+2465),setTimeout(()=>home.classList.add('selected'),openingDelay+2750),setTimeout(()=>{if(scrollY<innerHeight*.30&&!document.hidden)home.classList.add('capturing')},openingDelay+3110),setTimeout(()=>home.classList.remove('capturing','selected'),openingDelay+3760));
 if(resetHint){
  prompt.forEach((word,i)=>hintTimers.push(setTimeout(()=>{
   if(i===0)home.classList.add('hintReady');
   else hintWord.append(' ');
   const token=document.createElement('span');token.className='hintToken';token.textContent=word;hintWord.append(token);
   if(i===prompt.length-1)scrollPromptSound();
  },openingDelay+3250+i*265)));
 }
 helloCycle=setTimeout(keepTyping,6000);
}
function keepTyping(){
 if(!document.hidden&&scrollY<innerHeight*.28){typeHello(false)}
 else {helloCycle=setTimeout(keepTyping,6000)}
}
typeHello();
audio.addEventListener('click',()=>{
 if(soundOn&&aCtx?.state!=='running'){
  unlockAudio(false);return;
 }
 if(soundOn){if(level()>0)savedVolume=Number(volume.value);soundOn=false;volume.value='0'}
 else{soundOn=true;volume.value=String(savedVolume||100)}
 syncAudio();
 if(soundOn){unlockAudio(false)}
});
volume.addEventListener('input',()=>{
 const value=Number(volume.value);
 if(value>0){savedVolume=value;soundOn=true;unlockAudio(false)}
 else soundOn=false;
 syncAudio();
});
volume.addEventListener('change',()=>{if(soundOn)tone('key')});
function firstGesture(e){if(soundOn&&!e.target.closest?.('.soundGroup'))unlockAudio(true)}
for(const event of ['pointerdown','pointerup','keydown'])document.addEventListener(event,firstGesture,{capture:true,passive:true});
syncAudio();unlockAudio(false);
const sw=$('#switch'), toggleText=$('#toggleText');let toggleZone=null;
function setToggle(on){
 if((sw.getAttribute('aria-checked')==='true')===on)return;
 sw.setAttribute('aria-checked',String(on));$('#toggle').classList.toggle('on',on);
 toggleText.innerHTML=on?'Looks good <b>+</b> actually works.':'Just looks good.';
 if(!rm)toggleText.animate([{opacity:.25,transform:'translateY(9px)',filter:'blur(2px)'},{opacity:1,transform:'none',filter:'none'}],{duration:650,easing:'cubic-bezier(.23,.68,.22,1)'});
}
sw.addEventListener('click',()=>setToggle(sw.getAttribute('aria-checked')!=='true'));
const buttons=[...document.querySelectorAll('.nodes button')],steps=['Work out what matters first.','Give the idea a clear direction.','Build the parts that make it work.','Test the details before going live.','Improve using what people actually do.'];function setStep(i){buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));$('#step').textContent='0'+(i+1)+' / '+steps[i]};buttons.forEach((b,i)=>b.addEventListener('click',()=>setStep(i)));
const services=[
 ['Websites','I build','From a first impression to a better customer journey.'],
 ['Web Apps','I build','Useful tools and workflows made for the browser.'],
 ['Applications','I build','Digital experiences designed around how people use them.'],
 ['Performance Marketing','I run','Campaigns focused on conversion and measurable results.'],
 ['Meta Ads','I run','Creative, audience and campaign testing on Facebook and Instagram.']
];
const serviceHead=$('#service'), serviceVerb=$('#serviceVerb'), serviceDetail=$('#serviceDetail');
const serviceFrame=$('.serviceHeadlineFrame');
let shownService=0, targetService=0, serviceTimer=0, serviceOpen=false, serviceTransition=false;
function displayService(i){
 const [title,verb,detail]=services[i];
 serviceHead.textContent=title;serviceVerb.textContent=verb;serviceDetail.textContent=detail;
 serviceHead.classList.toggle('compactService',title.length>15);
 $('#serviceCount').textContent='0'+(i+1)+' / 0'+services.length;
 document.querySelectorAll('.serviceTicks i').forEach((dot,n)=>dot.classList.toggle('active',n===i));
 shownService=i;if(serviceOpen)queue();
}
function moveOneService(){
 if(!serviceOpen||serviceTransition||shownService===targetService)return;
 if(rm){displayService(targetService);return}
 serviceTransition=true;serviceFrame.classList.add('changing');
 serviceTimer=setTimeout(()=>{
  if(!serviceOpen){serviceTransition=false;serviceFrame.classList.remove('changing');return}
  if(shownService!==targetService)displayService(shownService+Math.sign(targetService-shownService));
  serviceFrame.classList.remove('changing');
  serviceTimer=setTimeout(()=>{serviceTransition=false;moveOneService()},710);
 },210);
}
function setServiceScene(progress,visible,fromBelow){
 const intended=Math.min(services.length-1,Math.floor(progress*services.length));
 if(!visible){
  if(serviceOpen){serviceOpen=false;clearTimeout(serviceTimer);serviceTransition=false;serviceFrame.classList.remove('changing')}
  return;
 }
 targetService=intended;
 if(!serviceOpen){serviceOpen=true;displayService(fromBelow?services.length-1:0)}
 moveOneService();
}
displayService(0);
const closing=$('#closingLine');let closingTyped=false;
const clamp=x=>Math.max(0,Math.min(1,x));
const phase=(x,a,b)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const set=(el,k,x)=>el.style.setProperty(k,String(x));
const doc=document.documentElement, fill=$('#fill'), pen=$('#penTip'), outline=$('#person');const outlineLen=outline.getTotalLength();
const ticks=[...document.querySelectorAll('.serviceTicks i')];
let height=innerHeight, scenes=[], position=scrollY, frame=0, prior=0, lastStep=-1, sparkSoundPlayed=false, identityRevealStart=null, previousVisual=-1, identityReverse=false;
const timeLamp=$('#timeLamp');
let timeRoute='night-first',lampPull=null,lampIgnoreClick=false,ignoreLampTimer=0;
const fullRefresh=performance.getEntriesByType('navigation')[0]?.type==='reload';
function restoreNightOpening(){
 if(location.hash&&sections.some(section=>'#'+section.id===location.hash)){
  history.replaceState(history.state,'',location.pathname+location.search);
 }
 scrollTo({top:0,left:0,behavior:'instant'});
}
if(fullRefresh){
 history.scrollRestoration='manual';
 restoreNightOpening();
}
function writeRoute(next,redraw=true){
 timeRoute=next;const day=next==='day-first';doc.dataset.timeRoute=next;
 timeLamp.setAttribute('aria-pressed',String(day));
 timeLamp.setAttribute('aria-label',day?'Pull or tap to start at night':'Pull or tap to start in daylight');
 timeLamp.title=day?'Pull for night':'Pull for daylight';
 if(redraw){
  if(day&&scrollY<innerHeight*.22&&!rm)typeHello();
  queue();
 }
}
function flipRoute(){writeRoute(timeRoute==='day-first'?'night-first':'day-first')}
writeRoute(timeRoute,false);
timeLamp.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 clearTimeout(ignoreLampTimer);lampIgnoreClick=false;lampPull={id:e.pointerId,y:e.clientY,dy:0};
 timeLamp.setPointerCapture(e.pointerId);timeLamp.classList.add('pulling');
});
timeLamp.addEventListener('pointermove',e=>{
 if(!lampPull||e.pointerId!==lampPull.id)return;
 lampPull.dy=e.clientY-lampPull.y;
 timeLamp.style.setProperty('--lamp-pull',Math.max(0,Math.min(23,lampPull.dy))+'px');
});
function releaseLamp(e){
 if(!lampPull||(e.pointerId!==undefined&&lampPull.id!==e.pointerId))return;
 const {dy}=lampPull;lampPull=null;timeLamp.classList.remove('pulling');timeLamp.style.setProperty('--lamp-pull','0px');
 if(Math.abs(dy)>10){lampIgnoreClick=true;ignoreLampTimer=setTimeout(()=>lampIgnoreClick=false,400);if(dy>=14&&e.type==='pointerup')flipRoute()}
}
timeLamp.addEventListener('pointerup',releaseLamp);timeLamp.addEventListener('pointercancel',releaseLamp);timeLamp.addEventListener('lostpointercapture',releaseLamp);
timeLamp.addEventListener('click',e=>{if(lampIgnoreClick&&e.detail>0){lampIgnoreClick=false;return}flipRoute()});
const trailSvg=$('#processPath'), tracePath=$('#processLine'), trackPath=$('#processTrack'), traceTip=$('#processTip');
let trailLength=0, stepDistances=[];
function fitTrail(){
  const r=trailSvg.getBoundingClientRect();
  if(!r.width||!r.height)return;
  const pts=buttons.map(b=>{const q=b.getBoundingClientRect();return [(q.left+q.width/2-r.left)*1000/r.width,(q.top+q.height/2-r.top)*270/r.height]});
  let d='M'+pts[0].join(' ');
  for(let i=1;i<pts.length;i++){const [x0,y0]=pts[i-1],[x1,y1]=pts[i],xmid=(x0+x1)/2;d+=' C'+xmid+' '+y0+' '+xmid+' '+y1+' '+x1+' '+y1}
  tracePath.setAttribute('d',d);trackPath.setAttribute('d',d);
  trailLength=tracePath.getTotalLength();
  stepDistances=pts.map(([x],i)=>{
    if(i===0)return 0;if(i===pts.length-1)return trailLength;
    let lo=0,hi=trailLength;
    for(let j=0;j<21;j++){const m=(lo+hi)/2;if(tracePath.getPointAtLength(m).x<x)lo=m;else hi=m}
    return (lo+hi)/2;
  });
  set($('#process'),'--line',0);
}
function paintTrail(p){
 if(!trailLength||stepDistances.length<2)return;
 const stage=Math.min(stepDistances.length-1,p*5);
 const i=Math.min(stepDistances.length-2,Math.floor(stage)),frac=stage-i;
 const dist=rm?trailLength:stepDistances[i]+(stepDistances[i+1]-stepDistances[i])*frac;
 set($('#process'),'--line',dist/trailLength);
 const xy=tracePath.getPointAtLength(dist);
 traceTip.setAttribute('cx',xy.x);traceTip.setAttribute('cy',xy.y);
}
function measure(){height=Math.round(document.querySelector('#hello .pin').getBoundingClientRect().height)||innerHeight;scenes=sections.map(el=>({el,start:el.offsetTop,len:el.offsetHeight}));fitTrail();sky();queue()}
const identityStops=[[0,0],[.98,.405],[1.13,.45],[1.74,.552],[1.94,.60],[2.25,.664],[2.65,.721],[3.48,.818],[3.75,.864],[4.05,.934],[4.4,1]];
function identityTimeStage(seconds){
 for(let i=1;i<identityStops.length;i++){const [a,v]=identityStops[i-1],[b,w]=identityStops[i];if(seconds<b)return v+(w-v)*clamp((seconds-a)/(b-a))}
 return 1;
}
function tween(now){
 const real=scrollY,dt=prior?Math.max(8,Math.min(50,now-prior)):16;prior=now;frame=0;
 const delta=real-position;
 if(rm||Math.abs(delta)>height*.90||Math.abs(delta)<.6) position=real;
 else position+=delta*(1-Math.exp(-dt/112));
 const span=doc.scrollHeight-height;
 set(doc,'--scroll',(span?position/span*100:0)+'%');
 let paper=0,amber=0,iris=0;
 const sceneAt=y=>scenes.reduce((last,s,i)=>s.start-y<=height*(i===2&&!rm?.72:.5)?i:last,0);
 const current=sceneAt(real), smoothScene=sceneAt(position);
 const routeY=current===smoothScene?position:real;
 let keepIdentityFrame=false;
 if(current===1&&previousVisual!==1){identityReverse=previousVisual>1;identityRevealStart=now}
 if(current<1){identityRevealStart=null;identityReverse=false}
 previousVisual=current;
 const identityAge=identityRevealStart===null?0:Math.max(0,now-identityRevealStart)/1000;
 for(const [sceneIndex,{el,start,len}] of scenes.entries()){
   const y=start-real, hold=Math.max(1,len-height), p=clamp((routeY-start)/hold);
   const lead=el.id==='services'&&!rm?1-phase(y,height*.66,height*.83):el.id==='identity'?1-phase(y,height*.245,height*.50):1-phase(y,height*.18,height*.82);
   const tail=sceneIndex<2?1-phase(-y,hold+height*.11,hold+height*.50):1-.53*phase(-y,hold+height*.14,hold+height*.51);
   const near=lead*tail;
   const boost=el.id==='identity'&&!identityReverse&&y>0?phase(identityAge,.08,.63):0;
   const vis=rm?1:sceneIndex===current?Math.max(near,boost):0;
   set(el,'--p',p.toFixed(4));
   set(el,'--vis',vis.toFixed(4));set(el,'--scene-open',vis>.005?'visible':'hidden');
   set(el,'--section-pointer',rm||vis>.77?'auto':'none');
   if(sceneIndex===current)moveChapterAudio(current,near);
   switch(el.id){
    case 'hello':
      set(el,'--helloout',phase(p,.26,.56));
      const breezeScroll=rm?0:phase(p,0,.59);
      set(el,'--weather-x',(breezeScroll*-48).toFixed(2)+'px');
      set(el,'--weather-y',(breezeScroll*-33).toFixed(2)+'px');
      const showMoon=rm?true:current===0&&p<.69&&y+hold>=0;
      set(el,'--moon-opacity',showMoon?(1-phase(p,.41,.69))*.93:0);
      set(el,'--moon-state',showMoon?'visible':'hidden');
      const reach=phase(p,.46,.72), after=phase(-y,hold+height*.04,hold+height*.38);
      set(el,'--spark',reach*(1-after));
      set(el,'--spark-reach',reach);
      set(el,'--spark-after',after);

      if(p<.20&&current===0)sparkSoundPlayed=false;
      if(!rm&&!sparkSoundPlayed&&current===0&&p>=.64&&p<=.96&&y+hold>=0){const priorSpark=lastHeardScroll;tone('scrollDown');sparkSoundPlayed=priorSpark!==lastHeardScroll}

      break;
    case 'identity':{

      // Start the intro when its first frame enters; leaving it visible does not require more swipes.
      const time=identityReverse?0:identityAge;
      const stage=rm?1:identityReverse?p:Math.max(p,identityTimeStage(time));
      const approach=phase(real,start-height*.51,start+height*.36);
      const startOutline=current===sceneIndex?.18:0;
      const traced=rm?1:Math.max(startOutline,phase(approach,.03,.90),phase(time,0,.72),phase(stage,.035,.31));
      const filled=rm?1:Math.max(phase(time,.61,1.15),phase(stage,.27,.43));
      set(el,'--trace',1-traced);const tip=outline.getPointAtLength(outlineLen*traced);pen.setAttribute('cx',tip.x);pen.setAttribute('cy',tip.y);set(el,'--pen',phase(traced,.01,.12)*(1-phase(traced,.89,1)));
      fill.setAttribute('y',420*(1-filled));
      if(current===sceneIndex&&!identityReverse&&time<4.43&&!rm)keepIdentityFrame=true;
      set(el,'--im',phase(stage,.405,.447)*(1-phase(stage,.551,.59)));
      set(el,'--showname',phase(stage,.60,.665)*(1-phase(stage,.818,.862)));
      set(el,'--surname',phase(stage,.668,.722));
      set(el,'--lift',1-phase(stage,.595,.68));
      set(el,'--showrole',phase(stage,.878,.932));
      break;
    }
    case 'services':{
      setServiceScene(p,current===sceneIndex&&vis>.15,real>start+hold*.76);
      const warm=current===sceneIndex&&shownService===1;
      amber=Math.max(amber,warm&&timeRoute==='night-first'?near:0);el.classList.toggle('warm',warm&&timeRoute==='night-first');
      break;
    }
    case 'toggle':{
      if(near>.15){
        const next=p>=.56?'on':p<=.41?'off':toggleZone;
        if(next!==toggleZone){toggleZone=next;setToggle(next==='on')}
      }
      break;
    }
    case 'process':{
      if(near>.01)paintTrail(p);
      if(y<height*.62&&near>.25){
         const n=Math.min(4,Math.floor(p*5));
         if(n!==lastStep){lastStep=n;setStep(n)}
      } break;
    }
    case 'orbit':set(el,'--orbitWords',rm?1:phase(p,.18,.65));break;
    case 'contact':if(y<height*.32&&!closingTyped){
       closingTyped=true;el.classList.add('arrived');
       if(!rm){const t=closing.textContent;closing.textContent='';for(let j=1;j<=t.length;j++)setTimeout(()=>closing.textContent=t.slice(0,j),260+j*47)}
     }break;
   }
 }
 const heroEnd=scenes[1]?.start??height;
 const portraitEnd=scenes[2]?.start??height*3;
 iris=phase(real,heroEnd-height*.91,heroEnd-height*.49);
 paper=iris*(1-phase(real,portraitEnd-height*.96,portraitEnd-height*.72));
 if(rm){iris=1;paper=current===1?1:0;}
 set(doc,'--paper',paper.toFixed(4));set(doc,'--iris',iris.toFixed(4));
 const skyT=scenes[3]?.start??height*5, hillsT=scenes[4]?.start??height*7, orbitT=scenes[5]?.start??height*9, groundT=scenes[6]?.start??height*11;
 const revealClouds=phase(real,skyT-height*.92,skyT-height*.07);
 const revealHills=phase(real,hillsT-height*.76,hillsT+height*.36);
 const revealGround=phase(real,groundT-height*.86,groundT+height*.05);
 const birds=revealClouds*(1-phase(real,hillsT-height*.15,hillsT+height*.95));
 set(doc,'--descent-sky',Math.max(revealClouds*.62,revealHills*.84,revealGround));
 set(doc,'--descent-clouds',revealClouds*(1-phase(real,hillsT,orbitT)*.42));
 set(doc,'--descent-birds',birds*.68);
 set(doc,'--descent-far',revealHills*.75);
 set(doc,'--descent-near',revealHills*.89);
 set(doc,'--descent-ground',revealGround);
 const dawn=phase(real,groundT-height*.93,groundT-height*.05);
 const daylightFirst=timeRoute==='day-first';
 const daylight=daylightFirst?1-phase(real,hillsT-height*.80,orbitT+height*.11):0;
 set(doc,'--route-daylight',daylight.toFixed(4));
 const rays=daylightFirst?phase(real,height*.12,Math.max(height*.17,skyT-height*.42))*daylight:0;
 set(doc,'--route-rays',rays.toFixed(4));
 const dusk=daylightFirst?phase(real,hillsT-height*.93,hillsT+height*.45)*(1-phase(real,orbitT-height*.34,orbitT+height*.45)):0;
 set(doc,'--route-dusk',dusk.toFixed(4));
 doc.dataset.brightStage=String(daylight>.60);
 doc.dataset.lightHeader=String(daylight>.59||paper>.5);
 set(doc,'--descent-morning',daylightFirst?0:dawn);
 set(doc,'--descent-nightfall',daylightFirst?dawn:0);
 set(doc,'--descent-drift',Math.max(0,Math.min(190,(real-skyT+height)*.17)).toFixed(1)+'px');
 doc.dataset.portfolioReady='true';set(doc,'--amber',amber.toFixed(4));scheduleFlight();
 if(Math.abs(real-position)>.55||keepIdentityFrame)queue();
}

const launchLayer=$('.heroLaunch'),launchWake=$('.flightWake'),launchCraft=$('.flightRocket');
const launchMotion=matchMedia('(min-width:920px) and (any-pointer:fine) and (prefers-reduced-motion:no-preference)');
const launchPuffs=Array.from({length:26},()=>{
 const puff=document.createElementNS('http://www.w3.org/2000/svg','circle');
 $('.flightPuffs').append(puff);return puff;
});
let launchTimer=0,launchFrame=0,launchedRoute='';
function launchCue(day){
 if(!soundOn||!aCtx||!master||level()===0||aCtx.state!=='running')return;
 const src=aCtx.createBufferSource(), filter=aCtx.createBiquadFilter(), env=aCtx.createGain(),t=aCtx.currentTime,d=day?.76:1.05;
 const length=Math.floor(d*aCtx.sampleRate),buffer=aCtx.createBuffer(1,length,aCtx.sampleRate),wave=buffer.getChannelData(0);
 for(let i=0;i<length;i++)wave[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/length);
 src.buffer=buffer;filter.type='bandpass';filter.Q.value=.58;
 filter.frequency.setValueAtTime(day?230:155,t);filter.frequency.exponentialRampToValueAtTime(day?740:470,t+d*.72);
 env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(day?.18:.23,t+.14);env.gain.exponentialRampToValueAtTime(.0001,t+d);
 src.connect(filter).connect(env).connect(master);src.start(t);
}
function stopFlight(){
 if(launchTimer)clearTimeout(launchTimer);
 if(launchFrame)cancelAnimationFrame(launchFrame);
 launchTimer=launchFrame=0;launchLayer.classList.remove('flying');
}
function beginFlight(route){
 launchTimer=0;
 if(!launchMotion.matches||document.hidden||scrollY>innerHeight*.22||route!==timeRoute)return;
 launchedRoute=route;
 const day=route==='day-first',path=$(day?'#flightDay':'#flightNight'),length=path.getTotalLength(),duration=day?5700:4900;
 const cloud=day?238:192,start=performance.now();
 launchLayer.dataset.flight=route;launchWake.setAttribute('d',path.getAttribute('d'));
 launchLayer.classList.add('flying');launchCue(day);
 function flight(now){
  if(document.hidden||route!==timeRoute||scrollY>innerHeight*.30||!launchMotion.matches){stopFlight();return}
  const elapsed=(now-start)/duration,t=Math.min(1,Math.max(0,elapsed)),d=length*(day?Math.pow(t,1.15):Math.pow(t,1.45));
  if(elapsed>1.16){stopFlight();return}
  const loc=path.getPointAtLength(d),prev=path.getPointAtLength(Math.max(0,d-2)),ahead=path.getPointAtLength(Math.min(d+2,length));
  const angle=Math.atan2(ahead.y-prev.y,ahead.x-prev.x)*180/Math.PI;
  launchCraft.setAttribute('transform','translate('+loc.x.toFixed(2)+' '+loc.y.toFixed(2)+') rotate('+angle.toFixed(2)+')');
  launchLayer.style.setProperty('--flight-fade',String(1-clamp((elapsed-.92)/.24)));
  const head=Math.max(0,d-20),tail=Math.max(0,head-cloud);launchWake.setAttribute('stroke-dasharray','0 '+tail+' '+(head-tail)+' '+(length+1));
  launchPuffs.forEach((puff,i)=>{
   const u=(i+1)/launchPuffs.length,at=d-22-u*cloud;
   if(at<0){puff.setAttribute('opacity',0);return}
   const back=path.getPointAtLength(at),drift=Math.sin(i*2.39)*u*(day?16:9);
   puff.setAttribute('cx',back.x+drift*.63);puff.setAttribute('cy',back.y+drift+(day?10:4)*u*u);
   puff.setAttribute('r',day?3+u*12:1.25+u*(i%3===0?4.9:2.9));
   puff.setAttribute('fill',day||i%4===0?'url(#flightPuff)':i%3===0?'#ffc585':'#ff947a');
   puff.setAttribute('opacity',Math.max(0,(1-u)*(day?.79:.72)));
  });
  launchFrame=requestAnimationFrame(flight);
 }
 launchFrame=requestAnimationFrame(flight);
}
function scheduleFlight(){
 if(launchFrame&&(launchLayer.dataset.flight!==timeRoute||scrollY>innerHeight*.30||!launchMotion.matches)){stopFlight()}
 if(!launchMotion.matches||document.hidden||scrollY>innerHeight*.22||timeRoute===launchedRoute||launchFrame)return;
 if(launchTimer)return;
 const route=timeRoute;
 launchTimer=setTimeout(()=>{beginFlight(route);if(route!==timeRoute)scheduleFlight()},1550);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFlight();else scheduleFlight()});

function queue(){if(!frame)frame=requestAnimationFrame(tween)}
window.addEventListener('scroll',queue,{passive:true});window.addEventListener('resize',measure);
window.addEventListener('pageshow',e=>{if(fullRefresh&&!e.persisted)restoreNightOpening();position=scrollY;queue()});
// One brief demonstration for an idle visitor, without taking them to the next scene.
let scrollDemoTimer=0,scrollDemoFrame=0,scrollDemoDone=false;
function stopScrollDemo(){
 if(scrollDemoTimer)clearTimeout(scrollDemoTimer);
 if(scrollDemoFrame)cancelAnimationFrame(scrollDemoFrame);
 scrollDemoTimer=scrollDemoFrame=0;scrollDemoDone=true;
 home.classList.remove('scroll-demo-active');home.style.removeProperty('--demo-lift');
}
function showScrollDemo(){
 scrollDemoTimer=0;
 if(scrollDemoDone||document.hidden||scrollY>1||doc.dataset.timeRoute!=='night-first'||document.activeElement?.matches('a,button,input'))return;
 scrollDemoDone=true;
 home.classList.add('scroll-demo-active');
 const t=performance.now(),distance=Math.min(26,innerHeight*.038);
 function playScrollDemo(now){
   const x=Math.max(0,Math.min(1,(now-t)/930));
   const lift=Math.sin(Math.PI*x)**2;
   scrollTo({top:Math.round(distance*lift),behavior:'instant'});
   home.style.setProperty('--demo-lift',(lift*-6).toFixed(2)+'px');
   if(x<1){scrollDemoFrame=requestAnimationFrame(playScrollDemo);return}
   stopScrollDemo();
 }
 scrollDemoFrame=requestAnimationFrame(playScrollDemo);
}
if(!rm&&!location.hash){
 scrollDemoTimer=setTimeout(showScrollDemo,5550);
 for(const event of ['wheel','touchstart','pointerdown','keydown'])addEventListener(event,stopScrollDemo,{passive:true,capture:true,once:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopScrollDemo()});
}

// Some mobile WebViews disable the browser's own pull-to-refresh. Keep the
// familiar gesture at the top, without capturing normal scrolling or controls.
let topPull=null, pullReload=0;
document.addEventListener('touchstart',e=>{
 if(e.touches.length!==1||scrollY>1||e.target.closest?.('a,button,input,textarea,[contenteditable]')){topPull=null;return}
 const t=e.touches[0];topPull={id:t.identifier,x:t.clientX,y:t.clientY,time:performance.now(),dy:0};
},{passive:true});
document.addEventListener('touchmove',e=>{
 if(!topPull)return;
 if(scrollY>3||e.touches.length!==1){topPull=null;return}
 const t=[...e.touches].find(t=>t.identifier===topPull.id);
 if(!t){topPull=null;return}
 const dx=t.clientX-topPull.x,dy=t.clientY-topPull.y;
 if(dy<-9||(Math.abs(dx)>20&&Math.abs(dx)>Math.max(0,dy)*.60)){topPull=null;return}
 if(dy>0&&e.cancelable)e.preventDefault();
 topPull.dy=dy;
},{passive:false});
function finishTopPull(e){
 const pull=topPull;topPull=null;
 if(!pull||document.hidden||scrollY>3||performance.now()-pull.time>3200)return;
 const final=e.type==='touchend'&&[...e.changedTouches].find(t=>t.identifier===pull.id);
 if(final&&Math.abs(final.clientX-pull.x)>Math.max(18,(final.clientY-pull.y)*.60))return;
 const dy=final?Math.max(pull.dy,final.clientY-pull.y):pull.dy;
 if(dy<Math.max(76,Math.min(110,innerHeight*.115)))return;
 clearTimeout(pullReload);pullReload=setTimeout(()=>{if(scrollY<=3&&!document.hidden)window.location.reload()},180);
}
document.addEventListener('touchend',finishTopPull,{passive:true});
document.addEventListener('touchcancel',finishTopPull,{passive:true});
window.addEventListener('pagehide',()=>clearTimeout(pullReload));

if(!rm)orbitMoon(0);
measure();if(frame){cancelAnimationFrame(frame);frame=0}tween(performance.now());
