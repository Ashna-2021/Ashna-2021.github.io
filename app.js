'use strict';
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id);
 const de=document.documentElement.lang==='de';
 const t=(en,ger)=>de?ger:en;
 const R=matchMedia('(prefers-reduced-motion: reduce)').matches;
 document.querySelectorAll('.bin li').forEach((el,i)=>el.style.setProperty('--i',i%8));
 $('tests').innerHTML=Array.from({length:41},(_,i)=>'<i style="--i:'+i+'"></i>').join('');
 const pipe=$('pipe'), stages=['IF','ID','EX','MEM','WB'], ins=['addi','lw','add','sw','beq'];
 let grid='<span class="pl">'+t('Cycle','Takt')+'</span>'+Array.from({length:9},(_,i)=>'<span class="ph">'+(i+1)+'</span>').join('');
 ins.forEach((v,i)=>{grid+='<span class="pl"><code>'+v+'</code></span>';for(let c=1;c<=9;c++){const s=c-1-i;grid+=s>=0&&s<5?'<span class="pc on">'+stages[s]+'</span>':'<span></span>';}});
 pipe.innerHTML=grid;
 const bits='11010001110100101110010110100011';let y=16,x=0,d='M0 16';
 for(const b of bits.repeat(5)){const n=b==='1'?16:48;if(n!==y){d+='V'+n;y=n}x+=20;d+='H'+x}
 $('wp').setAttribute('d',d);
 const tilt=$('tilt');
 if(!R&&matchMedia('(pointer: fine)').matches){
  tilt.addEventListener('pointermove',e=>{const r=tilt.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;tilt.style.transform='perspective(1100px) rotateX('+(-py*7).toFixed(2)+'deg) rotateY('+(px*9).toFixed(2)+'deg)'});
  tilt.addEventListener('pointerleave',()=>tilt.style.transform='');
 }
 // Ambient loops run only while their own panel is on screen, not for the whole section.
 const panels=[...document.querySelectorAll('#top,.bw,.feat,.card,.wave')];
 const seen=new Map(panels.map(el=>[el,true]));
 function pause(el){const off=document.hidden||!seen.get(el)||el.classList.contains('covered');if(el.hasAttribute('data-paused')===off)return;el.toggleAttribute('data-paused',off);el.querySelectorAll('svg').forEach(s=>{if(off)s.pauseAnimations?.();else s.unpauseAnimations?.()})}
 if(R) document.querySelectorAll('svg').forEach(s=>s.pauseAnimations?.());
 else if('IntersectionObserver' in window){
  const obs=new IntersectionObserver(es=>es.forEach(e=>{seen.set(e.target,e.isIntersecting);pause(e.target)}),{rootMargin:'80px 0px'});
  panels.forEach(el=>obs.observe(el));
  document.addEventListener('visibilitychange',()=>panels.forEach(pause));
  document.addEventListener('covered',e=>pause(e.target));
 }
}

// Scroll engine. One frame loop drives everything that follows the scroll position:
//  1. positions are measured once and cached, so a frame never forces a layout;
//  2. the position is eased over a few frames, so wheel notches do not show as steps;
//  3. mouse-wheel notches glide the page itself; trackpads and touch keep native scrolling;
//  4. values are written straight to the element that moves, and only when they change.
{
 const $=s=>document.querySelector(s), all=(s,el=document)=>Array.from(el.querySelectorAll(s));
 const root=document.documentElement;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const pin=matchMedia('(min-width:801px) and (min-height:481px)');
 const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
 const ease=x=>x*x*(3-2*x);
 const SMOOTH=85; // animations: easing time in ms, higher = softer, 0 = locked to the scrollbar
 // How long a section stays on screen while it plays, in screen heights (phones use 75% of it, 0 = does not stop)
 const HOLD=1.2;      // About me
 const HOLD_SOC=1.1;  // RV32-CAN-SoC
 const WAVE=26;   // About me: how many letters are orange and moving at once
 const WHEEL=90;  // mouse wheel: glide time in ms, higher = longer glide, 0 = normal browser steps

 // ---- Writes ----
 const written=new Map();
 const set=(el,name,value)=>{
   let seen=written.get(el);if(!seen)written.set(el,seen={});
   if(seen[name]!==value){seen[name]=value;el.style.setProperty(name,value)}
 };
 const num=(el,name,v)=>set(el,name,v.toFixed(3));
 // Own GPU layer only while moving, so text goes back to crisp rendering once it settles.
 const lift=(el,moving)=>set(el,'will-change',moving?'transform':'auto');
 const clearWrites=()=>{for(const [el,names] of written)for(const name in names)el.style.removeProperty(name);written.clear()};

 // ---- Page pieces ----
 const wrap=(el,cls)=>{
   const node=document.createElement('div');
   node.className=cls;el.before(node);node.append(el);return node;
 };
 const decorative=(el,cls)=>{
   const node=document.createElement('div');node.className=cls;
   node.setAttribute('aria-hidden','true');el.append(node);return node;
 };

 // Moving text: screen readers and search engines get the real sentence, the eye gets the animated copy.
 const split=el=>{
   const text=el.textContent.trim().replace(/\s+/g,' ');
   const plain=document.createElement('span'), show=document.createElement('span');
   plain.className='plain';plain.textContent=text;
   show.setAttribute('aria-hidden','true');show.textContent=text;
   el.replaceChildren(plain,show);return {text,show};
 };

 // Hero: each package layer gets its own SVG, so it is drawn once and then only moved.
 const stage=$('#top'), pane=$('.stage'), nav=$('.nav'), art=$('.art'), intro=$('.intro');
 const silicon=$('.silicon'), chip=wrap(silicon,'chip');
 const [base,die,lid,labels]=['#base','#die','#lid','#labels'].map(id=>{
   const layer=silicon.cloneNode(false);layer.classList.add('layer');
   layer.append($(id));chip.append(layer);return layer;
 });
 const ribbon=$('.ribbon'), ribbonText=ribbon.firstElementChild;

 const secs=all('main section'), links=all('.nl a'), bar=$('#prog');
 const heading=all('.sh').map((head,i)=>{
   head.dataset.step='0'+(i+2);
   const title=head.querySelector('h2'), label=title.textContent;
   title.setAttribute('aria-label',label);
   title.replaceChildren(...Array.from(label,char=>{
     const span=document.createElement('span');
     span.textContent=char===' '?'\u00a0':char;
     span.setAttribute('aria-hidden','true');return span;
   }));
   return {el:head,rule:head.querySelector('i'),letters:Array.from(title.children)};
 });
 const about=$('#about'), aboutPin=$('#about>.w');
 const portrait=$('.portrait'), photo=$('.portrait img'), scan=decorative(portrait,'scan');
 // About me text: every letter can be coloured and moved on its own.
 const bio=$('.about-grid>div'), letters=[];
 all('h3,p,dt,dd',bio).forEach(el=>{
   const ink=getComputedStyle(el).color.match(/\d+/g).slice(0,3).map(Number), {text,show}=split(el);
   show.textContent='';
   for(const part of text.match(/ |[^ -]+-?|-/g)||[]){
     if(part===' '){show.append(' ');continue}
     const word=document.createElement('span');word.className='word';
     for(const char of part){
       const node=document.createElement('span');node.textContent=char;word.append(node);letters.push({node,ink});
     }
     show.append(word);
   }
 });
 const board=$('.bw'), boardSpace=wrap(board,'board-space'), pcb=$('#board');
 const traces=all('#board .tr'), pulses=all('#board .p');
 // Featured project: the whole card stops on wide screens, only its two charts on narrow ones.
 const soc=$('.feat'), charts=$('.fv');
 const tests=$('#tests'), tiles=all('i',tests), pipeline=$('#pipe'), bars=$('.fv figure:last-child');
 const cells=all('.pc',pipeline).map(el=>({el,column:Array.from(pipeline.children).indexOf(el)%10})), cycles=all('.ph',pipeline);
 const software=$('.trk .sw'), hardware=$('.trk .hw'), lastBar=all('.rr',bars).at(-1);
 const counter=/^\d+\/\d+$/.test($('.tp b')?.textContent.trim())?split($('.tp b')):null;
 const speedup=$('.rr .big'), [,whole='7',mark='.',tenth='3',unitText='']=speedup?.textContent.trim().match(/^(\d+)([.,])(\d)(.*)$/)||[];
 const factor=+(whole+'.'+tenth), faster=speedup?split(speedup):null;
 const label=(item,text)=>{if(item && item.show.textContent!==text)item.show.textContent=text};
 const table=pipeline.parentNode;
 let cycle=0, panRoom=0, pan=0;
 const tick=n=>{ // highlight the running clock cycle
   if(n===cycle)return;
   cycle=n;
   cycles.forEach((el,i)=>el.classList.toggle('cur',i+1===n));
   for(const cell of cells)cell.el.classList.toggle('cur',cell.column===n);
 };
 const deck=$('.cards');
 const cards=all('.card').map((el,i)=>{
   el.style.setProperty('--order',i);
   el.dataset.no='0'+(i+2)+' / 04';
   const ill=el.querySelector('.ill');
   return {el,ill,screen:wrap(ill,'screen'),body:el.querySelector('.cb'),shade:decorative(el,'shade'),
     needle:all('.ndl',ill),hand:all('.hand',ill),frames:all('.fr',ill),covered:false};
 });
 const bins=all('.bin').map((el,i)=>{el.dataset.no='0'+(i+1);return {el,title:el.querySelector('h3'),chips:all('.chips li',el)}});
 const dial=decorative(wrap($('#skills .sh'),'instrument'),'dial');
 const ticks=Array.from({length:120},(_,i)=>'<path d="M0 -181v'+(i%20===0?25:i%5===0?14:6)+'" transform="rotate('+i*3+')" stroke-width="'+(i%20===0?4:1.5)+'"/>').join('');
 const digits=bins.map((_,i)=>'<g transform="rotate('+i*60+')"><text y="-127" text-anchor="middle" fill="currentColor" font-family="monospace" font-size="17">0'+(i+1)+'</text></g>').join('');
 dial.innerHTML='<svg class="rotor" viewBox="-200 -200 400 400"><circle r="188" fill="none" stroke="#babbb6"/><g stroke="currentColor">'+ticks+'</g>'+digits+'</svg>'+
   '<svg class="dial-face" viewBox="-200 -200 400 400"><circle r="106" fill="none" stroke="#c8c8c4" stroke-dasharray="3 5"/><path fill="#ff5922" d="M-10 -199h20L0 -176Z"/><circle r="88" fill="#191a1b"/><text class="dial-no" y="13" fill="#fff" text-anchor="middle" font-family="Arial,sans-serif" font-weight="bold" font-size="60">01</text><text x="0" y="42" text-anchor="middle" font-size="13" font-family="monospace" fill="#ff8855">/ 06</text></svg>';
 const rotor=$('.rotor'), digit=$('.dial-no');
 const timelines=all('.tl'), events=all('.tl>li').map(el=>({el,parts:Array.from(el.children)}));
 const contact=$('#contact'), wave=$('.wave'), waveLine=$('.wave svg');
 const end=wrap(wave,'finale');end.append(contact);
 const arrow=decorative(contact,'send-arrow');
 const pitch=$('.cg>div'), actions=all('.cg a');
 arrow.innerHTML='<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="16"><path d="M22 178L175 25M36 25H175V164" pathLength="1"/></svg>';
 const arrowPaths=all('path',arrow);

 // ---- Stops: places where the page holds still while something plays ----
 const stop=(track,inner)=>({track,inner,on:false,top:0,from:0,hold:0});
 const socTrack=wrap(soc,'stop'), stops={about:stop(about,aboutPin),soc:stop(socTrack,soc),charts:stop(wrap(charts,'stop'),charts)};
 socTrack.id=soc.id;soc.removeAttribute('id'); // links to the card aim at its track
 let opened=false; // once its case study is opened, the card scrolls normally so it can be read
 // start and ends are the part that has to be visible while it plays, measured inside the stopped block
 function place(p,length,room,start,ends,space=Infinity){
   const tall=p.inner.offsetHeight;
   p.on=false;
   for(const bottom of ends){
     const top=Math.min(tall<=room?Math.min(space,(room-tall)/2):Math.min(20,room*.03),room-bottom-12);
     if(reduce.matches || length<=0 || top+start<0)continue;
     p.on = true;
p.top = Math.round(
    navHeight + (p === stops.soc ? Math.min(top, 40) : top)
);
break;
   }
   p.hold=p.on?Math.round(h*length*(vw>800?1:.75)):0;
   p.track.classList.toggle('stopped',p.on);
   p.track.style.setProperty('--hold',p.hold+'px');p.track.style.setProperty('--pin',p.top+'px');
 }
 const played=(p,y)=>clamp((y-p.from)/(p.hold*.9)); // the last 10% rests on the finished picture

 // ---- Measurements (document coordinates, so moving artwork never drives its own progress) ----
 const blocks=[stage,art,ribbon,...secs,...heading.map(t=>t.el),portrait,bio,...Object.values(stops).flatMap(p=>[p.track,p.inner]),boardSpace,tests,pipeline,bars,
   ...cards.map(c=>c.el),...bins.map(b=>b.el),...timelines,...events.map(e=>e.el),end];
 const metrics=new Map();
 let stale=true, h=1, vw=1, max=0, unit=1, travel=1, navHeight=0;
 let inView=0, below=1; // About me: which letters fit on screen
 function measure(){
   stale=false;
   h=root.clientHeight;vw=root.clientWidth;
   const reading=stops.soc.on && soc.querySelector('details[open]')?soc.getBoundingClientRect().top:null;
   root.classList.add('measuring');
   deck.classList.toggle('stack',vw>800 && h>480 && !deck.querySelector('details[open]') && cards.every(c=>c.el.offsetHeight<h-nav.offsetHeight*1.75));
   navHeight=nav.offsetHeight;
   const room=h-navHeight, inside=(el,box)=>el.getBoundingClientRect().bottom-box.getBoundingClientRect().top;
   const tall=aboutPin.offsetHeight, wide=getComputedStyle(soc).gridTemplateColumns.split(' ').length>1;
   if(reading!==null)opened=true;
   about.classList.toggle('snug',tall>room);
   panRoom=table.scrollWidth-table.clientWidth;
   place(stops.about,HOLD,room,0,[inside(portrait,aboutPin)],parseFloat(getComputedStyle(about).paddingTop));
   place(stops.soc,wide && !opened?HOLD_SOC:0,room,charts.getBoundingClientRect().top-soc.getBoundingClientRect().top-6,[Math.max(inside(bars,soc),inside(tests,soc))]);
   place(stops.charts,wide?0:HOLD_SOC,room,0,[charts.offsetHeight,inside(lastBar,charts)]);
   for(const el of blocks){
     let top=0;
     for(let parent=el;parent;parent=parent.offsetParent)top+=parent.offsetTop;
     metrics.set(el,{top,height:el.offsetHeight});
   }
   // Links land where the animation has finished playing.
   const padding=parseFloat(getComputedStyle(root).scrollPaddingTop);
   for(const p of Object.values(stops)){
     p.from=metrics.get(p.inner).top-p.top;
     if(p!==stops.charts)p.track.style.scrollMarginTop=p.on?Math.round(metrics.get(p.track).top-padding-p.from-p.hold*.95)+'px':'';
   }
   // Letters below the fold wait until the page moves on, so none of them play unseen.
   const pinTop=aboutPin.getBoundingClientRect().top, fold=h-stops.about.top-6;
   inView=letters.findIndex(l=>l.node.getBoundingClientRect().bottom-pinTop>fold);
   if(inView<0)inView=letters.length;
   below=Math.max(1,tall-fold+h*.14);
   waveAt=null;
   travel=Math.max(1,stage.offsetHeight-pane.offsetHeight);
   unit=Math.min(chip.offsetWidth/680,chip.offsetHeight/650);
   root.classList.remove('measuring');
   max=Math.max(0,root.scrollHeight-h);
   // The card stops being held when its case study opens: keep it exactly where it was on screen.
   if(reading!==null){glide.on=false;y=clamp(metrics.get(soc).top-reading,0,max);scrollTo({top:y,behavior:'instant'})}
 }

 // ---- Text wave: pale, then orange and lifted, then ink ----
 const PALE=[245,153,120], HOT=[255,89,34], LEAN=[-6,4,-3,7,-5,3,6,-4], BOB=[-.07,.04,-.05,.06,-.04,-.08,.05,-.03];
 const mix=(a,b,t)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(',')+')';
 let waveAt=null;
 function ripple(head){
   if(head===waveAt)return;
   const from=waveAt===null?0:Math.floor(Math.min(head,waveAt)-WAVE)-1, to=waveAt===null?letters.length:Math.ceil(Math.max(head,waveAt))+1;
   for(let i=Math.max(0,from);i<Math.min(letters.length,to);i++){
     const {node,ink}=letters[i], t=clamp((head-i)/WAVE), lift=Math.sin(Math.PI*t);
     set(node,'color',t<.4?mix(PALE,HOT,ease(t/.4)):t<.6?mix(HOT,HOT,0):mix(HOT,ink,ease((t-.6)/.4)));
     set(node,'transform',t>0&&t<1?'translateY('+(BOB[i%8]*lift).toFixed(3)+'em) rotate('+(LEAN[i%8]*lift).toFixed(2)+'deg) scale('+(1+.16*lift).toFixed(3)+')':'none');
   }
   waveAt=head;
 }

 // ---- Drawing ----
 let current=null;
 function navigate(y){
   let active=secs[0];
   if(max>0 && max-y<3)active=secs.at(-1);
   else for(const sec of secs)if(metrics.get(sec).top-y<=navHeight+64)active=sec;
   if(active===current)return;
   current=active;
   for(const a of links){
     const selected=a.hash==='#'+active.id;
     a.classList.toggle('act',selected);
     if(selected)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
   }
 }
 function render(y){
   set(bar,'transform','scaleX('+(max>0?clamp(y/max):0).toFixed(4)+')');
   if(reduce.matches)return;
   const pos=el=>metrics.get(el).top-y, size=el=>metrics.get(el).height;
   const enter=(el,start=.96,finish=.5)=>clamp((start-pos(el)/h)/(start-finish));
   const progress=(el,start=.9,finish=.25)=>clamp((h*start-pos(el))/(h*(start-finish)+size(el)));

   // Hero
   const p=ease(clamp(pin.matches?(navHeight-pos(stage))/travel:(h*.62-pos(art))/Math.min(h*.62,size(art))));
   const shift=(el,v)=>set(el,'transform','translate3d(0,'+(v*unit).toFixed(2)+'px,0)');
   shift(lid,p*102);shift(die,p*14);shift(base,p*-84);
   num(labels,'opacity',1-clamp(p*3));
   set(art,'transform','scale('+(1+p*.11).toFixed(4)+') rotate('+(-6*p).toFixed(3)+'deg)');
   set(intro,'transform',p?'translateY('+(-20*p).toFixed(2)+'px)':'none');lift(intro,p>0&&p<1);
   set(ribbonText,'transform','translate3d('+(-clamp((h-pos(ribbon))/(h+size(ribbon)))*vw*.7).toFixed(2)+'px,0,0)');

   // About
   for(const item of heading){
     const reveal=enter(item.el,1,clamp((metrics.get(item.el).top-max)/h,.62,.95)); // on tall screens the last title cannot scroll higher
     set(item.rule,'transform','scaleX('+reveal.toFixed(3)+')');
     item.letters.forEach((letter,i)=>{const down=1-clamp(reveal*1.65-i*.05);set(letter,'transform',down?'translateY('+(down*120).toFixed(1)+'%) rotate('+(down*8).toFixed(2)+'deg)':'none')});
   }
   const me=stops.about, play=me.on?played(me,y):0;
   const s=me.on?ease(play):ease(enter(portrait,.96,.45));
   set(photo,'transform','scale('+(1.35-.35*s).toFixed(4)+')');
   set(photo,'filter',s<1?'grayscale('+(1-s).toFixed(3)+')':'none');
   set(scan,'transform','translate3d(0,'+(s*101).toFixed(2)+'%,0)');
   num(scan,'opacity',clamp((1-s)*25)); // otherwise its glow stays along the bottom edge
   const span=letters.length+WAVE;
   if(!me.on)ripple(clamp((h*.8-pos(bio))/size(bio))*span);
   else if(inView===letters.length)ripple(play*span);
   else ripple(play*inView+clamp((y-me.from-me.hold)/below)*(span-inView));

   // Projects
   const mount=ease(enter(boardSpace,1,.32)), wire=progress(boardSpace,.94,.55)*1.8, left=1-mount;
   set(board,'transform',left?'rotateX('+(48*left).toFixed(2)+'deg) rotateZ('+(-12*left).toFixed(2)+'deg) scale('+(.65+mount*.35).toFixed(4)+')':'none');
   lift(board,left>0&&left<1);
   set(pcb,'filter','grayscale('+(1-mount*.8).toFixed(3)+')');
   traces.forEach((t,i)=>set(t,'stroke-dashoffset',(100*(1-clamp(wire-(i%6)*.055))).toFixed(1)));
   const pulse=clamp(wire*2-1.5).toFixed(2);for(const el of pulses)set(el,'opacity',pulse);
   const held=stops.soc.on?stops.soc:stops.charts.on?stops.charts:null, run=held?played(held,y):0;
   const part=(el,from,to)=>opened?1:held && held.inner.contains(el)?clamp((run-from)/(to-from)):enter(el,.9,.4);
   const clock=part(pipeline,0,.62)*9.6, pass=part(tests,.02,.66)*tiles.length, race=part(bars,.5,1);
   for(const cell of cells){
     const on=clamp((clock-cell.column+1)*1.6), pop=1-(1-on)*(1-on);
     num(cell.el,'opacity',.16+.84*on);set(cell.el,'transform',on<1?'scale('+(.7+.3*pop).toFixed(3)+')':'none');
   }
   tick(clock>0 && clock<9.5?Math.min(9,Math.floor(clock)+1):0);
   // On phones the table is wider than the screen: let it follow the clock.
   const follow=Math.round(panRoom*clamp((clock-4)/4.6));
   if(follow!==pan){pan=follow;table.scrollLeft=pan}
   tiles.forEach((tile,i)=>set(tile,'transform','scaleY('+(.1+.9*clamp(pass-i)).toFixed(3)+')'));
   if(counter){const [,total]=counter.text.split('/'), done=Math.floor(pass/tiles.length*total+1e-6);label(counter,String(done).padStart(total.length,'0')+'/'+total)}
   // Both bars run at the same speed, as in the real measurement: the hardware is simply done first.
   set(software,'transform','scaleX('+race.toFixed(4)+')');
   set(hardware,'transform','scaleX('+clamp(race*factor).toFixed(4)+')');
   if(faster){
     label(faster,race>=1?faster.text:clamp(race*factor,1,factor).toFixed(1).replace('.',mark)+unitText);
     num(speedup,'opacity',.35+.65*clamp(race*2));set(speedup,'transform',race<1?'scale('+(.8+.2*race).toFixed(3)+')':'none');
   }
   const stacked=deck.classList.contains('stack');
   cards.forEach((c,i)=>{
     const flip=ease(enter(c.el,.99,.54)), away=1-flip, play=progress(c.el,1,.24);
     const cover=stacked && i+1<cards.length?ease(enter(cards[i+1].el,.72,.19)):0;
     set(c.el,'transform',cover?'scale('+(1-cover*.07).toFixed(4)+')':'none');
     num(c.shade,'opacity',cover*.44);
     set(c.screen,'transform',away?'perspective(900px) rotateY('+(-55*away).toFixed(2)+'deg) scale('+(.72+flip*.28).toFixed(4)+')':'none');
     set(c.ill,'transform',away?'scale('+(1.13-.13*flip).toFixed(4)+')':'none');
     set(c.ill,'filter',away?'grayscale('+away.toFixed(3)+')':'none');
     set(c.body,'transform',away?'translateX('+(away*16).toFixed(2)+'%)':'none');
     lift(c.el,cover>0&&cover<1);for(const el of [c.screen,c.ill,c.body])lift(el,away>0&&away<1);
     num(c.body,'opacity',.35+.65*flip);
     for(const el of c.needle)set(el,'transform','rotate('+(play*138-70).toFixed(2)+'deg)');
     for(const el of c.hand)set(el,'transform','rotate('+(play*37-19).toFixed(2)+'deg)');
     for(const el of c.frames)set(el,'transform','translateX('+(play*262).toFixed(1)+'px)');
     if(c.covered!==cover>.995){c.covered=!c.covered;c.el.classList.toggle('covered',c.covered);c.el.dispatchEvent(new Event('covered',{bubbles:true}))}
   });

   // Skills
   const middle=h*(vw>800?.52:.55);
   let index=0, order=0;
   for(const bin of bins){
     const t=(middle-pos(bin.el))/size(bin.el), focus=1-clamp(Math.abs(t-.5)*.8);
     index+=clamp(t-.5);
     set(bin.title,'transform','scale('+(.87+.13*focus).toFixed(4)+')');
     num(bin.title,'opacity',.58+focus*.42);
     const plug=ease(enter(bin.el,.97,.56));
     bin.chips.forEach(li=>{
       const out=1-clamp(plug*1.65-(order++%8)*.09);
       set(li,'translate',out?'0 '+(out*42).toFixed(1)+'px':'none');
       set(li,'rotate',out?(out*10).toFixed(2)+'deg':'none');
       num(li,'opacity',1-.8*out);
     });
   }
   index=Math.min(bins.length-1,index);
   set(rotor,'transform','rotate('+(-60*index).toFixed(2)+'deg)');
   const n='0'+(Math.round(index)+1);if(digit.textContent!==n)digit.textContent=n;

   // Experience and contact
   for(const tl of timelines)num(tl,'--line',clamp((h*.6-pos(tl))/size(tl)));
   for(const item of events){
     const seen=ease(enter(item.el,.94,.6));
     num(item.el,'--event',seen);
     for(const part of item.parts){set(part,'translate',seen<1?((1-seen)*48).toFixed(1)+'px 0':'none');num(part,'opacity',.3+.7*seen)}
   }
   const complete=clamp((h-pos(end))/Math.min(h,size(end))), open=ease(clamp(complete*1.35));
   set(end,'clip-path',open<1?'circle('+(6+open*150).toFixed(2)+'% at 50% 0)':'none');
   const finish=ease(clamp((complete-.32)/.64));
   const rest=1-finish;
   for(const path of arrowPaths)num(path,'stroke-dashoffset',rest);
   set(pitch,'translate',rest?'0 '+(rest*(vw>800?90:30)).toFixed(1)+'px':'none');
   actions.forEach((a,i)=>set(a,'translate',rest?(rest*(i===1?230:150)).toFixed(1)+'px 0':'none'));
   set(waveLine,'translate',(-.3*vw*finish).toFixed(1)+'px 0');
 }

 // ---- Mouse wheel: each notch moves a goal and the page glides there on a damped spring ----
 const glide={on:false,at:0,goal:0,speed:0};
 let wheelTime=-1e4, wheelIsMouse=false;
 // A trackpad opens a swipe with tiny whole-pixel steps; a wheel sends full notches.
 function fromMouse(e){
   if(e.deltaMode)return true;                                            // Firefox reports wheels in lines
   const step=Math.abs(e.deltaY), notch=Math.abs(e.wheelDeltaY||0);
   if(Number.isInteger(step) && notch===step*3)return false;              // Mac trackpad
   if(notch>=120 && notch%120===0)return true;                            // Windows and Linux wheel
   return step>=4 && !Number.isInteger(step) && Number.isInteger(step*65536/40); // Mac wheel
 }
 function onWheel(e){
   const unit=e.deltaMode===1?33:e.deltaMode===2?h*.9:1;                  // read before deltaY, as Firefox expects
   if(!WHEEL||reduce.matches||!e.cancelable||e.defaultPrevented||e.ctrlKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
   if(e.timeStamp-wheelTime>160)wheelIsMouse=fromMouse(e);                // decide once per swipe or spin
   wheelTime=e.timeStamp;
   if(!wheelIsMouse){glide.on=false;return}
   e.preventDefault();
   if(!glide.on){glide.on=true;glide.at=glide.goal=scrollY;glide.speed=0}
   glide.goal=clamp(glide.goal+e.deltaY*unit,0,max);
   wake();
 }
 function advance(dt){
   if(Math.abs(scrollY-glide.at)>2){glide.on=false;return}                // something else scrolled the page
   const w=1/WHEEL, gap=glide.at-glide.goal, push=(glide.speed+w*gap)*dt, fade=Math.exp(-w*dt);
   glide.at=glide.goal+(gap+push)*fade;
   glide.speed=(glide.speed-w*push)*fade;
   if(Math.abs(glide.goal-glide.at)<.4 && Math.abs(glide.speed)<.02){glide.at=glide.goal;glide.on=false}
   scrollTo({top:glide.at,behavior:'instant'});
 }
 addEventListener('wheel',onWheel,{passive:false});
 for(const event of ['pointerdown','keydown','touchstart'])addEventListener(event,()=>{glide.on=false},{passive:true,capture:true});

 // ---- Frame loop: runs while the page is moving, then stops ----
 let y=null, last=0, running=false;
 function frame(now){
   if(stale)measure();
   const dt=clamp(now-last,4,50);
   if(glide.on)advance(dt);
   const target=clamp(glide.on?glide.at:scrollY,0,max);
   if(y===null||reduce.matches)y=target;
   else{
     y=clamp(y,target-h*1.5,target+h*1.5); // long jumps (End key, links) catch up quickly
     y+=(target-y)*(SMOOTH?1-Math.exp(-dt/SMOOTH):1);
     if(Math.abs(target-y)<.25)y=target;
   }
   last=now;
   navigate(target);render(y);
   running=glide.on||y!==target||stale;
   if(running)requestAnimationFrame(frame);
 }
 function wake(){if(!running){running=true;last=performance.now()-16;requestAnimationFrame(frame)}}
 const invalidate=()=>{stale=true;wake()};
 const mode=()=>{root.classList.toggle('moving',!reduce.matches);clearWrites();waveAt=null;tick(0);label(counter,counter?.text);label(faster,faster?.text);invalidate()};
 reduce.addEventListener('change',mode);
 soc.addEventListener('focusin',e=>{
   const p=stops.soc, over=e.target.getBoundingClientRect().bottom+24-h;
   if(p.on && over>0 && e.target.matches(':focus-visible'))scrollTo({top:p.from+p.hold+over,behavior:'instant'}); // a button below the fold
 });
 addEventListener('scroll',wake,{passive:true});
 for(const event of ['resize','load','pageshow'])addEventListener(event,invalidate);
 // Opened through a link to a stop: land on the finished picture once the layout is final.
 let arriving=Object.values(stops).find(p=>p.track.id && '#'+p.track.id===location.hash && performance.getEntriesByType('navigation')[0]?.type==='navigate');
 for(const event of ['wheel','touchstart','keydown','pointerdown'])addEventListener(event,()=>{arriving=null},{passive:true,once:true,capture:true});
 addEventListener('load',()=>setTimeout(()=>{
   if(!arriving)return;
   if(stale)measure();
   if(arriving.on)scrollTo({top:arriving.from+arriving.hold*.95,behavior:'instant'});
 },60));
 const observer=new ResizeObserver(invalidate);
 [document.body,...all('section,details,.card,.about-grid,.cards')].forEach(el=>observer.observe(el));
 addEventListener('toggle',e=>{
   invalidate();
   const card=e.target.closest('.card');
   if(card && innerWidth>800)requestAnimationFrame(()=>{
     const top=card.getBoundingClientRect().top;
     if(top<80 || top>innerHeight*.38)card.scrollIntoView({block:'start',behavior:'instant'});
   });
 },true);
 root.classList.toggle('moving',!reduce.matches);
 frame(performance.now());
}
