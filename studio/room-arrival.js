/* Carry the end of the window flight until the selected room is painted. */
(() => {
 'use strict';
 const key='yabis-room-window-arrival';
 let arrival;
 try{
  const marker=sessionStorage.getItem(key);
  if(marker){
   sessionStorage.removeItem(key);
   arrival=JSON.parse(marker);
  }
 }catch{}
 const id=new URLSearchParams(location.search).get('raum');
 if(!arrival||arrival.id!==id||!['bad','wohnen','balkon','treppe','kueche','eingang'].includes(id)
  ||!Number.isFinite(arrival.started)||Math.abs(Date.now()-arrival.started)>4000
  ||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const root=document.documentElement;
 const reveal=()=>{
  if(root.classList.contains('room-arrival-ready'))return;
  root.classList.add('room-arrival-hud','room-arrival-ready');
  setTimeout(()=>{
   root.classList.remove('room-arrival','room-arrival--still','room-arrival-hud','room-arrival-ready');
   root.style.removeProperty('--room-arrival-glass');
   root.style.removeProperty('--room-arrival-origin');root.style.removeProperty('--room-arrival-pos');
  },620);
 };
 root.classList.add('room-arrival');
 if(Number.isInteger(arrival.still)&&arrival.still>0){
  root.classList.add('room-arrival--still');
  const hasFrame=typeof arrival.frame==='string'&&/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(arrival.frame);
  const url=hasFrame?arrival.frame:`../assets/studio/${id}-fensterfahrt-glas.webp?v=${arrival.still}`;
  const glass=new Image();
  glass.src=url;
  root.style.setProperty('--room-arrival-glass',`url("${url}")`);
  // Fenstermitte im Standbild (1440 × 810): Dort hinein fliegt die Kamera weiter.
  const pane={bad:[.497,.447],wohnen:[.6,.48],balkon:[.5,.5],kueche:[.5,.48],treppe:[.61,.51],eingang:[.54,.42]}[id];
  // Like the film on the start page: always fill the screen; on phones shift so the window sits in the middle.
  const w=innerWidth,h=innerHeight,scale=Math.max(w/1440,h/810),spare=(1440*scale-w)/2;
  const shift=h>w?Math.max(-spare,Math.min(spare,-(pane[0]-.5)*1440*scale)):0;
  root.style.setProperty('--room-arrival-pos',`${Math.round(-spare+shift)}px 50%`);
  root.style.setProperty('--room-arrival-origin',`${Math.round(w/2+(pane[0]-.5)*1440*scale+shift)}px ${Math.round(h/2+(pane[1]-.5)*810*scale)}px`);
 }
 // Show the actual studio UI while the last frame still covers the room image.
 window.addEventListener('DOMContentLoaded',()=>{
  requestAnimationFrame(()=>{
   if(root.classList.contains('room-arrival'))root.classList.add('room-arrival-hud');
  });
 },{once:true});
 const failsafe=setTimeout(reveal,2600);
 window.addEventListener('yabis-room-ready',()=>{
  clearTimeout(failsafe);
  requestAnimationFrame(()=>requestAnimationFrame(reveal));
 },{once:true});
})();
