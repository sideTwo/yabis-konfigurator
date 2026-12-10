/* Anfragekorb: Beim Hinzufügen fliegt das Produktbild in den Korb, danach hüpft der Korb kurz.
   Hängt sich nur an Formular-Absenden und Korbzähler (Shop: [data-anzahl], Studio: #basket-count),
   damit katalog.js und studio.js unverändert bleiben. */
(() => {
 'use strict';
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 // Woher fliegt es? Shop: das Foto im Produktdialog. Studio: die Raumansicht.
 const sources={'product-form':['#detail-photo'],'request-selection':['.image-area canvas:not([hidden])','.image-area img','.image-area']};
 let pending=null;
 const visible=element=>{if(!element)return null;const box=element.getBoundingClientRect();return box.width>8&&box.height>8&&box.bottom>0&&box.top<innerHeight?box:null;};
 const picture=element=>{
  if(!element)return'';
  if(element instanceof HTMLImageElement)return element.currentSrc||element.src||'';
  if(element instanceof HTMLCanvasElement){try{return element.toDataURL('image/jpeg',.72);}catch{return'';}}
  const inner=element.querySelector?.('canvas:not([hidden]),img');return inner?picture(inner):'';
 };
 // Merken, bevor der Dialog schließt: Absenden wird hier vor dem Shop-Code abgefangen.
 document.addEventListener('submit',event=>{
  const list=sources[event.target?.id];if(!list)return;
  for(const selector of list){
   const element=document.querySelector(selector),box=visible(element);
   if(box){pending={box,src:picture(element),time:performance.now()};return;}
  }
  const button=event.submitter||event.target.querySelector('[type=submit]'),box=visible(button);
  pending=box?{box,src:'',time:performance.now()}:null;
 },true);
 const basketFor=counter=>counter.closest('a')||counter;
 function pop(basket,counter){
  basket.animate([{transform:'scale(1)'},{transform:'scale(1.14)',offset:.35},{transform:'scale(.96)',offset:.7},{transform:'scale(1)'}],{duration:460,easing:'ease-out'});
  counter.animate([{boxShadow:'0 0 0 0 rgba(112,69,47,.55)'},{boxShadow:'0 0 0 10px rgba(112,69,47,0)'}],{duration:620,easing:'ease-out'});
 }
 function fly(from,counter){
  const basket=basketFor(counter),target=visible(counter)||visible(basket);
  if(!target||motion.matches||!from){pop(basket,counter);return;}
  // Ein Bild in Größe der Quelle (höchstens 320 px), das zum Korb schrumpft und dabei einen Bogen fliegt.
  const size=Math.min(320,Math.max(from.box.width,from.box.height)),w=Math.min(from.box.width,size),h=Math.min(from.box.height,size);
  const left=from.box.left+(from.box.width-w)/2,top=from.box.top+(from.box.height-h)/2;
  const flyer=document.createElement(from.src?'img':'div');
  if(from.src){flyer.src=from.src;flyer.alt='';}
  flyer.setAttribute('aria-hidden','true');
  Object.assign(flyer.style,{position:'fixed',left:left+'px',top:top+'px',width:w+'px',height:h+'px',margin:'0',zIndex:'2147483000',pointerEvents:'none',
   objectFit:'cover',borderRadius:'14px',border:'2px solid #fffaf4',background:'#70452f',boxShadow:'0 18px 40px rgba(48,35,28,.28)',willChange:'transform,opacity'});
  document.body.append(flyer);
  const dx=target.left+target.width/2-(left+w/2),dy=target.top+target.height/2-(top+h/2);
  const end=Math.max(.06,22/Math.max(w,h)),lift=Math.min(140,Math.abs(dx)*.25+60);
  const run=flyer.animate([
   {transform:'translate(0,0) scale(1)',opacity:1,borderRadius:'14px',easing:'cubic-bezier(.3,0,.4,1)'},
   {transform:`translate(${dx*.45}px,${dy*.45-lift}px) scale(${Math.max(end,.42)})`,opacity:1,offset:.5,easing:'cubic-bezier(.5,0,.7,.6)'},
   {transform:`translate(${dx}px,${dy}px) scale(${end})`,opacity:.35,borderRadius:'50%'}
  ],{duration:760,fill:'forwards'});
  run.finished.then(()=>{flyer.remove();pop(basket,counter);},()=>flyer.remove());
 }
 // Zähler beobachten: steigt er kurz nach einem Absenden, fliegt das Bild zum sichtbaren Korb.
 const counters=[...document.querySelectorAll('[data-anzahl],#basket-count')];
 if(counters.length){
  const count=()=>Math.max(0,...counters.map(counter=>Number(counter.textContent)||0));
  let last=count();
  const watch=new MutationObserver(()=>{
   const now=count();
   if(now>last&&pending&&performance.now()-pending.time<1500){
    const from=pending;pending=null;
    fly(from,counters.find(counter=>visible(counter)||visible(basketFor(counter)))||counters[0]);
   }
   last=now;
  });
  for(const counter of counters)watch.observe(counter,{childList:true,characterData:true,subtree:true});
 }
})();
