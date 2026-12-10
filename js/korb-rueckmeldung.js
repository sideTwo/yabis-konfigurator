/* Anfragekorb: ruhige Rückmeldung beim Hinzufügen.
   Der Knopf wechselt kurz zu „✓ Im Anfragekorb“ (und ist so lange gesperrt, damit nichts doppelt landet),
   die Zahl am Korb rollt weich nach oben. Shop: katalog.js ruft YabisKorbRueckmeldung auf und schließt
   den Dialog danach. Studio: erkennt das Hinzufügen am steigenden Korbzähler. */
(() => {
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const busy=new WeakMap();
 function confirm(button,done,hold=1600){
  if(!button){done?.();return;}
  const state=busy.get(button);if(state)clearTimeout(state.timer);
  const html=state?state.html:button.innerHTML;
  // Text links, Häkchen dort, wo vorher das Symbol stand
  button.innerHTML='Im Anfragekorb <span aria-hidden="true" style="font-size:1.15em;line-height:1">✓</span>';
  button.dataset.korbOk='1';button.setAttribute('aria-live','polite');
  if(!reduced.matches)button.animate([{transform:'scale(1)'},{transform:'scale(.97)',offset:.3},{transform:'scale(1)'}],{duration:300,easing:'ease-out'});
  const timer=setTimeout(()=>{button.innerHTML=html;delete button.dataset.korbOk;busy.delete(button);},hold);
  busy.set(button,{html,timer});
  if(done)setTimeout(done,reduced.matches?350:hold);
 }
 window.YabisKorbRueckmeldung=confirm;
 // Solange das Häkchen steht, landet ein zweiter Klick nicht noch einmal im Korb. Der Knopf bleibt dabei voll farbig.
 document.addEventListener('submit',event=>{
  if(event.target?.querySelector?.('[type=submit][data-korb-ok]')){event.preventDefault();event.stopImmediatePropagation();}
 },true);

 // Zähler: neue Zahl rollt von unten ein. Im Studio löst ein Anstieg nach dem Absenden das Häkchen aus.
 const counters=[...document.querySelectorAll('[data-anzahl],#basket-count')];
 if(!counters.length)return;
 let sent=0;
 document.addEventListener('submit',event=>{if(event.target?.id==='request-selection')sent=performance.now();},true);
 const count=()=>Math.max(0,...counters.map(counter=>Number(counter.textContent)||0));
 let last=count();
 const watch=new MutationObserver(()=>{
  const now=count();
  if(now>last){
   if(!reduced.matches)for(const counter of counters)counter.animate([{transform:'translateY(60%)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.7,.3,1)'});
   if(sent&&performance.now()-sent<1500){sent=0;confirm(document.getElementById('add-to-cart'));}
  }
  last=now;
 });
 for(const counter of counters)watch.observe(counter,{childList:true,characterData:true,subtree:true});
})();
