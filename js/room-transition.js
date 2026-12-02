/* Short, optional entry transitions. */
(() => {
 'use strict';
 const C=window.YabisStudio;if(!C)return;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const focus={bad:'72% 40%',wohnen:'40% 64%',balkon:'37% 44%',kueche:'71% 59%',treppe:'58% 46%',eingang:'61% 79%'};
 const arrivalKey='yabis-room-window-arrival';
 const entries={
  bad:{film:6,still:4,pane:[[1025,372],[1141,324],[1141,421],[1025,470]],size:[116,98],center:[1083,397],rise:48,roofGap:113},
  wohnen:{film:3,still:3,pane:[[445,583],[546,624],[546,789],[445,748]],size:[101,165],center:[496,686],rise:-41,roofGap:248},
  balkon:{film:4,still:4,pane:[[475,468],[593,516],[593,617],[475,573]],size:[118,104],center:[534,542],rise:-48,roofGap:182},
  treppe:{film:4,still:4,pane:[[841,344],[900,369],[900,607],[841,580]],size:[59,237],center:[871,475],rise:-26,roofGap:155},
  kueche:{film:1,still:1,pane:[[1018,612],[1135,562],[1135,666],[1018,720]],size:[117,106],center:[1076,640],rise:50,roofGap:310},
  eingang:{film:1,still:1}
 };
 const houseWidth=1448,houseHeight=1086;
 const departureFade=360,handoffLead=240;
 // Measured per window flight (_material/raumstudio/fensterfahrt-verfolgen.mjs):
 // ms since the film starts, window position in the film (0–1), growth of the house since frame 0.
 const tracks={
  bad:[[0,0.686,0.366,1],[100,0.676,0.378,1.09],[200,0.667,0.386,1.18],[300,0.66,0.391,1.25],[400,0.651,0.398,1.32],[500,0.64,0.403,1.4],[600,0.628,0.407,1.49],[700,0.614,0.412,1.58],[800,0.607,0.414,1.61],[900,0.591,0.418,1.71],[1000,0.575,0.421,1.81],[1100,0.567,0.423,1.85],[1200,0.551,0.426,1.95],[1300,0.536,0.428,2.04],[1400,0.522,0.43,2.16],[1500,0.51,0.431,2.29],[1600,0.499,0.435,2.49],[1700,0.498,0.437,2.66],[1800,0.498,0.437,2.97],[1900,0.498,0.441,3.48],[2000,0.5,0.444,3.92],[2100,0.501,0.448,4.43],[2200,0.504,0.452,5.02],[2267,0.506,0.463,5.51]],
  wohnen:[[0,0.382,0.632,1],[100,0.381,0.636,1.06],[200,0.381,0.643,1.14],[300,0.383,0.647,1.2],[400,0.385,0.649,1.27],[500,0.391,0.649,1.38],[600,0.396,0.648,1.44],[700,0.405,0.644,1.51],[800,0.411,0.64,1.57],[900,0.424,0.633,1.65],[1000,0.444,0.618,1.72],[1100,0.467,0.598,1.83],[1200,0.469,0.591,1.9],[1300,0.466,0.582,2.07],[1400,0.463,0.575,2.29],[1500,0.461,0.569,2.46],[1600,0.456,0.559,2.72],[1700,0.452,0.551,2.93],[1800,0.445,0.537,3.34],[1900,0.44,0.526,3.67],[2000,0.433,0.514,4.03],[2100,0.422,0.492,4.79],[2200,0.412,0.477,5.33],[2267,0.401,0.459,5.94]],
  balkon:[[0,0.402,0.499,1],[100,0.402,0.499,1.01],[200,0.406,0.499,1.05],[300,0.409,0.497,1.11],[400,0.415,0.493,1.19],[500,0.427,0.484,1.36],[600,0.436,0.475,1.42],[700,0.451,0.461,1.5],[800,0.46,0.452,1.52],[900,0.471,0.438,1.55],[1000,0.48,0.426,1.6],[1100,0.484,0.424,1.63],[1200,0.484,0.428,1.76],[1300,0.484,0.475,2.51],[1400,0.485,0.535,3.31],[1500,0.485,0.577,3.79],[1600,0.486,0.613,4.17],[1700,0.486,0.632,4.38],[1800,0.486,0.647,4.54],[1900,0.486,0.665,4.71],[2000,0.486,0.673,4.77],[2100,0.486,0.678,4.81],[2200,0.486,0.681,4.84],[2267,0.486,0.683,4.86]],
  treppe:[[0,0.576,0.437,1],[125,0.589,0.429,1.05],[208,0.603,0.422,1.11],[333,0.629,0.406,1.24],[417,0.651,0.396,1.33],[500,0.675,0.381,1.44],[625,0.712,0.361,1.58],[708,0.734,0.348,1.62],[833,0.764,0.333,1.67],[917,0.779,0.324,1.68],[1000,0.792,0.317,1.72],[1125,0.804,0.311,1.73],[1208,0.808,0.309,1.75],[1333,0.809,0.308,1.76],[1417,0.807,0.309,1.81],[1500,0.801,0.315,1.9],[1625,0.788,0.329,2.17],[1708,0.775,0.343,2.38],[1833,0.751,0.37,2.79],[1917,0.732,0.391,3.1],[2000,0.712,0.414,3.43],[2125,0.681,0.449,3.93],[2208,0.662,0.47,4.26],[2333,0.639,0.495,4.66],[2417,0.626,0.508,4.88],[2500,0.619,0.517,5.02],[2625,0.613,0.524,5.13],[2708,0.612,0.524,5.14],[2833,0.612,0.524,5.14],[2917,0.612,0.524,5.14],[3000,0.612,0.524,5.14]],
  kueche:[[0,0.682,0.589,1],[125,0.682,0.592,1.01],[208,0.681,0.596,1.06],[333,0.678,0.607,1.13],[417,0.674,0.615,1.21],[500,0.668,0.622,1.26],[625,0.657,0.631,1.38],[708,0.646,0.636,1.47],[833,0.629,0.64,1.6],[917,0.617,0.641,1.64],[1000,0.604,0.641,1.69],[1125,0.588,0.641,1.74],[1208,0.579,0.641,1.77],[1333,0.571,0.641,1.79],[1417,0.568,0.64,1.86],[1500,0.566,0.638,1.97],[1625,0.562,0.631,2.24],[1708,0.56,0.623,2.51],[1833,0.557,0.607,3.13],[1917,0.557,0.592,3.7],[2000,0.557,0.573,4.41],[2125,0.559,0.542,5.6],[2208,0.56,0.527,6.23],[2333,0.561,0.519,6.6],[2417,0.561,0.519,6.61],[2500,0.561,0.519,6.61],[2542,0.561,0.519,6.61]],
  eingang:[[0,0.583,0.79,1],[125,0.583,0.789,1.01],[208,0.585,0.786,1.02],[333,0.587,0.782,1.05],[417,0.59,0.775,1.07],[500,0.592,0.769,1.11],[625,0.595,0.759,1.19],[708,0.598,0.752,1.24],[833,0.6,0.741,1.3],[917,0.601,0.733,1.35],[1000,0.602,0.726,1.4],[1125,0.601,0.713,1.46],[1208,0.599,0.704,1.5],[1333,0.596,0.693,1.58],[1417,0.592,0.683,1.63],[1500,0.588,0.677,1.7],[1625,0.584,0.665,1.76],[1708,0.581,0.657,1.8],[1833,0.577,0.648,1.85],[1917,0.574,0.641,1.89],[2000,0.572,0.636,1.92],[2125,0.57,0.63,1.96],[2208,0.568,0.627,1.98],[2333,0.568,0.625,1.99],[2417,0.568,0.625,1.99],[2500,0.568,0.625,1.99],[2542,0.568,0.625,1.99]]
 };
 // The page text stands in front of the house, as a share of the distance to it.
 // Nearer layers pass the camera first; the labels on the house fade as the house grows.
 // Window centre (x) in the last film frame, as in studio/room-arrival.js.
 const arrivalPane={bad:.497,wohnen:.6,balkon:.5,kueche:.5,treppe:.61,eingang:.54};
 const textDepth=[['.site-header',.7],['.mobile-quick',.7],['.house-heading',.78],['.hero-shop',.82],['.house-caption',.9],['.house-map',1]];
 const films=new Map(),stills=new Map();
 let active=null;
 const poster=id=>id==='bad'?C.bathAssets.poster:id==='treppe'||id==='eingang'?C.scenePhoto(id):C.plate(id,C.materials[0]);
 function stop(){if(!active)return;const {dialog,timers,animations,stopVideo,restore}=active;active=null;timers.forEach(clearTimeout);animations.forEach(a=>a.cancel());restore.reverse().forEach(fn=>fn());stopVideo?.();if(dialog.open)dialog.close();dialog.remove();}
 // The film grows from the house on the page to full size along the whole flight, not in one jolt,
 // so house and text move as one scene. Same curve in CSS (filmEase) and in the text (filmCurve).
 const filmFull=.8,filmEase=[.4,0,.6,1];
 function bezier([x1,y1,x2,y2]){
  const at=(a,b,s)=>3*a*s*(1-s)*(1-s)+3*b*s*s*(1-s)+s*s*s;
  return p=>{
   let s=p;
   for(let i=0;i<10;i++){const x=at(x1,x2,s)-p,d=3*x1*(1-s)*(1-3*s)+3*x2*s*(2-3*s)+3*s*s;if(Math.abs(x)<1e-5||!d)break;s=Math.min(1,Math.max(0,s-x/d));}
   return at(y1,y2,s);
  };
 }
 const filmCurve=bezier(filmEase);
 // Copy the page text into the entry, exactly where it stands, so it can stay put in the scene
 // while the camera flies past it. The house itself comes from the camera and the film.
 function textLayer(run,scene){
  const layer=document.createElement('div'),parts=[],hide=[];
  layer.className='room-entry-text';layer.setAttribute('aria-hidden','true');
  for(const source of document.querySelectorAll('.site-header,.house-hero,.mobile-quick')){
   const box=typeof source.getBoundingClientRect==='function'?source.getBoundingClientRect():null;
   if(!box?.width||!box.height||typeof source.cloneNode!=='function')continue;
   hide.push(source);
   const copy=source.cloneNode(true);
   for(const image of copy.querySelectorAll('.house-map > img'))image.style.visibility='hidden';
   copy.removeAttribute('id');for(const element of copy.querySelectorAll('[id]'))element.removeAttribute('id');
   Object.assign(copy.style,{position:'absolute',left:box.left+'px',top:box.top+'px',right:'auto',bottom:'auto',width:box.width+'px',height:box.height+'px',margin:'0',background:copy.classList.contains('house-hero')?'transparent':''});
   layer.append(copy);
  }
  scene.append(layer);
  // The copy covers the original exactly; hide the original so nothing is drawn twice.
  for(const source of hide){
   const before=source.style.visibility;source.style.visibility='hidden';
   run.restore.push(()=>{source.style.visibility=before;});
  }
  for(const [selector,depth] of textDepth)for(const element of layer.querySelectorAll(selector)){
   // Own layer: moved and scaled by the graphics card instead of being redrawn every frame.
   element.style.willChange='transform,opacity';
   parts.push({element,depth});
  }
  return parts;
 }
 // place(t): window on screen, how much the film has grown on screen, how much the camera has closed in.
 function flyText(run,parts,place,length){
  const clamp=value=>Math.min(1,Math.max(0,value));
  const smooth=value=>{value=clamp(value);return value*value*(3-2*value);};
  const [ax,ay]=place(0),times=[];
  for(let time=0;time<length;time+=40)times.push(time);
  for(const {element,depth} of parts){
   const box=element.getBoundingClientRect();
   element.style.transformOrigin=`${ax-box.left}px ${ay-box.top}px`;
   const frames=[];
   for(const time of times){
    const [x,y,view,travel]=place(time);
    // The film first grows to full size (same for house and text), then the camera travels
    // towards the house; what is left between the camera and this layer decides its size.
    const ahead=Math.max(.05,depth-(1-1/travel));
    const scale=view*depth/ahead;
    // Whatever is still in view is gone by half the flight (on phones the film only fills a band).
    const late=smooth(1-(time-length*.28)/(length*.25));
    const opacity=late*(depth>=1?smooth(1-(travel-1.08)/.45):smooth((ahead-.05)/(depth*.35)));
    frames.push({offset:time/length,transform:`translate(${x-ax}px,${y-ay}px) scale(${scale})`,opacity});
    // Once invisible, stop growing: no huge layers for nothing.
    if(opacity<=.001)break;
   }
   frames.push({offset:1,transform:frames.at(-1).transform,opacity:0});
   run.animations.push(element.animate(frames,{duration:length,fill:'forwards'}));
  }
 }
 function playEntry(run,scene,hero,rect,later,finish){
  const id=run.room,config=entries[id];
  const camera=document.createElement('div'),scrim=document.createElement('div'),veil=document.createElement('div'),photo=new Image();
  run.dialog.classList.add('room-entry--window');
  scrim.className='room-entry-scrim';camera.className='room-entry-camera';
  veil.className='room-entry-veil';
  photo.src=hero.currentSrc||hero.src;photo.alt='';
  Object.assign(camera.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
  camera.append(photo);scene.replaceChildren(scrim,camera,veil);
  const text=textLayer(run,scene);
  const w=scene.clientWidth,h=scene.clientHeight;
  const duration=1880;
  const animate=(element,frames,length=duration,delay=0)=>{
   const motion=element.animate(frames,{duration:length,delay,fill:'forwards'});
   run.animations.push(motion);return motion;
  };
  // The copied house and text stay in place while the rest of the page disappears behind them.
  animate(scrim,[{opacity:0,easing:'ease-in-out'},{opacity:1}],departureFade);
  const finishUnderVeil=()=>{
   animate(veil,[{opacity:0},{opacity:1}],160).finished.then(()=>finish('dark'),()=>{});
  };
  const fallback=()=>{
   for(const {element} of text)animate(element,[{opacity:1},{opacity:0}],360);
   if(!config.pane){finishUnderVeil();later(()=>finish('dark'),330);return;}
   const glass=document.createElement('div');glass.className='room-entry-glass';
   glass.style.clipPath='polygon('+config.pane.map(([x,y])=>x/houseWidth*100+'% '+y/houseHeight*100+'%').join(',')+')';
   camera.append(glass);
   const glassWidth=rect.width*config.size[0]/houseWidth,glassHeight=rect.height*config.size[1]/houseHeight;
   const coverWidth=w/glassWidth,coverHeight=h/glassHeight;
   const close=Math.max(coverWidth,coverHeight)*1.12;
   const centerX=rect.width*config.center[0]/houseWidth,centerY=rect.height*config.center[1]/houseHeight;
   const correction=rect.height/houseHeight/(rect.width/houseWidth)*config.rise/config.size[0];
   const at=(scale,turn,x,y)=>{
    const skew=correction*turn;
    return `matrix(${scale},${scale*skew},0,${scale},${w*x-rect.left-scale*centerX},${h*y-rect.top-scale*(centerY+skew*centerX)})`;
   };
   // Align the window plane during the motion fallback.
   const front=Math.max(w,h*houseWidth/houseHeight)/glassWidth*.504;
   const approachScale=front*.96;
   // Keep the roof above the viewport before rectifying the window plane.
   const roofGap=rect.height*config.roofGap/houseHeight;
   const approachY=Math.min(.5,(approachScale*roofGap-Math.abs(correction)*w/2-10)/h);
   const startingFrame={transform:'matrix(1,0,0,1,0,0)',easing:'cubic-bezier(.28,.10,.42,.95)'};
   const facadeFrame={transform:at(approachScale,0,.5,approachY),easing:'cubic-bezier(.25,.55,.45,1)'};
   const frontFrame={transform:at(front,1,.5,.5)};
   animate(glass,[{opacity:0},{opacity:.16,offset:.46},{opacity:.64,offset:.73},{opacity:.94,offset:.91},{opacity:1}]);
   animate(veil,[{opacity:0},{opacity:0,offset:.77},{opacity:1,offset:.96},{opacity:1}]);
   const movement=animate(camera,[
    startingFrame,
    {...facadeFrame,offset:.40},
    {...frontFrame,offset:.63,easing:'cubic-bezier(.23,.16,.52,1)'},
    {transform:at(close,1,.5,.5)}
   ]);
   movement.finished.then(()=>finish('dark'),()=>{});
   later(()=>finish('dark'),duration+170);
  };
  const startFilm=()=>{
   if(active!==run)return;
   const video=warmClip(id);
   if(!video||video.error){fallback();return;}
   const glassStill=warmStill(id,config.still);
   // The film always fills the screen. On phones the sides are cut off and the film ends
   // shifted so the window sits in the middle (same framing as the arrival in the studio).
   const filmHeight=Math.max(h,w*9/16);
   const filmWidth=filmHeight*16/9;
   const spare=(filmWidth-w)/2;
   const endX=h>w?Math.max(-spare,Math.min(spare,-((arrivalPane[id]??.5)-.5)*filmWidth)):0;
   const startScale=rect.height/filmHeight;
   const x=rect.left+(rect.width-w)/2,y=rect.top+(rect.height-h)/2;
   video.className='room-entry-video';
   Object.assign(video.style,{width:filmWidth+'px',height:filmHeight+'px',left:(w-filmWidth)/2+'px',top:(h-filmHeight)/2+'px'});
   scene.insertBefore(video,veil);
   run.dialog.classList.add('room-entry--film');
   let started=false,completed=false;
   const failed=()=>{
    if(active!==run||completed)return;
    completed=true;
    if(started){finishUnderVeil();return;}
    run.stopVideo();
    video.remove();
    run.dialog.classList.remove('room-entry--film');
    fallback();
   };
   const ended=()=>{
    if(active!==run||completed)return;
    completed=true;
    if(glassStill.complete&&glassStill.naturalWidth)finish('glass');
    else finishUnderVeil();
   };
   const approaching=()=>{
    if(!started||!glassStill.complete||!glassStill.naturalWidth)return;
    const remaining=(video.duration-video.currentTime)*1000;
    if(Number.isFinite(remaining)&&remaining<=handoffLead)ended();
   };
   const playing=()=>{
    started=true;
    const length=Number.isFinite(video.duration)?video.duration*1000:2300;
    animate(camera,[{opacity:1},{opacity:0}],230);
    const track=tracks[id];
    const place=time=>{
     let i=1;while(i<track.length-1&&track[i][0]<time)i++;
     const [t0,x0,y0,k0]=track[i-1],[t1,x1,y1,k1]=track[i],f=Math.min(1,Math.max(0,(time-t0)/((t1-t0)||1)));
     const fx=x0+(x1-x0)*f,fy=y0+(y1-y0)*f,grow=k0+(k1-k0)*f;
     const e=time/length<filmFull?filmCurve(time/length/filmFull):1,scale=startScale+(1-startScale)*e;
     return [w/2+x+(endX-x)*e+scale*(fx-.5)*filmWidth,h/2+y*(1-e)+scale*(fy-.5)*filmHeight,scale/startScale,grow];
    };
    if(track)flyText(run,text,place,length);
    else for(const {element} of text)animate(element,[{opacity:1},{opacity:0}],360);
    animate(video,[{opacity:0},{opacity:1}],Math.round(length*.1));
    animate(video,[
     {transform:`translate(${x}px,${y}px) scale(${startScale})`,easing:`cubic-bezier(${filmEase})`},
     {transform:`translate(${endX}px,0px) scale(1)`,offset:filmFull},
     {transform:`translate(${endX}px,0px) scale(1)`}
    ],length);
    // Soft film edges while it is smaller than the screen; pushed outside once it fills it.
    const edge=size=>({maskSize:size,webkitMaskSize:size});
    // Only animated briefly at the end, so the mask is not recalculated during the whole flight.
    animate(video,[{...edge('100% 100%'),easing:'ease-in-out'},edge('114% 114%')],Math.round(length*filmFull*.15),Math.round(length*filmFull*.85));
    later(approaching,Math.max(0,length-handoffLead+35));
    later(failed,length+900);
   };
   video.addEventListener('playing',playing,{once:true});
   video.addEventListener('ended',ended,{once:true});
   video.addEventListener('error',failed,{once:true});
   video.addEventListener('timeupdate',approaching);
   run.stopVideo=()=>{
    video.pause();
    video.removeEventListener('playing',playing);
    video.removeEventListener('ended',ended);
    video.removeEventListener('error',failed);
    video.removeEventListener('timeupdate',approaching);
   };
   video.currentTime=0;
   video.preload='auto';
   video.play().catch(failed);
   later(()=>{if(!started)failed();},850);
  };
  // Give the departure fade a paint before the video decoder starts.
  requestAnimationFrame(()=>requestAnimationFrame(startFilm));
 }
 function enter(link){
  if(active)return;
  const id=C.roomId(link.dataset.studioEntry),dialog=document.createElement('dialog'),scene=document.createElement('div'),skip=document.createElement('button');
  const hero=document.getElementById('house-image');
  dialog.className='room-entry';dialog.setAttribute('aria-label','Raumstudio '+C.rooms[id].name+' öffnen');scene.className='room-entry-scene';
  skip.type='button';skip.textContent='Direkt zum Raum';skip.className='room-entry-skip';
  dialog.append(scene,skip);document.body.append(dialog);
  const run={room:id,dialog,timers:[],animations:[],restore:[],finish:null};active=run;
  const finish=arrival=>{
   if(active!==run||run.navigating)return;
   if(arrival){
    run.navigating=true;
    const marker={id,started:Date.now(),still:arrival==='glass'?entries[id].still:null};
    const frame=arrival==='glass'?stills.get(id)?.src:null;
    if(frame?.startsWith('data:image/webp;base64,')){
     try{sessionStorage.setItem(arrivalKey,JSON.stringify({...marker,frame}));}
     catch{try{sessionStorage.setItem(arrivalKey,JSON.stringify(marker));}catch{}}
    }else try{sessionStorage.setItem(arrivalKey,JSON.stringify(marker));}catch{}
   }else stop();
   location.assign(link.href);
  };
  run.finish=()=>finish();
  const later=(fn,delay)=>run.timers.push(setTimeout(()=>{if(active===run)fn();},delay));
  skip.addEventListener('click',run.finish);dialog.addEventListener('cancel',event=>{event.preventDefault();run.finish();});
  const launch=()=>{
   if(active!==run)return;
   const rect=Object.hasOwn(entries,id)&&hero?.naturalWidth?hero.getBoundingClientRect():null;
   dialog.showModal();
   if(rect?.width>0&&rect.height>0&&typeof scene.animate==='function'){
    playEntry(run,scene,hero,rect,later,finish);
    return;
   }
   const house=new Image(),destination=new Image();
   house.className='room-entry-house';destination.className='room-entry-destination';
   house.src=hero?.currentSrc||'assets/website/haus-raumwelten-og.webp';house.alt='';house.style.transformOrigin=focus[id];
   destination.src=poster(id);destination.alt='';scene.append(house,destination);
   if(typeof house.animate==='function')run.animations.push(house.animate([{transform:'scale(1)',opacity:1},{transform:'scale(1.55)',opacity:0}],{duration:1000,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'}));
   destination.decode().then(()=>{if(active!==run)return;later(()=>{destination.style.opacity='1';},200);}).catch(run.finish);
   later(finish,1350);
  };
  if(typeof scene.animate!=='function'){launch();return;}
  // The entry copies house and text exactly where they are, so it can start at once.
  launch();
 }
 document.addEventListener('click',event=>{
  const link=event.target.closest('a[data-studio-entry]');if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target==='_blank')return;
  if(!C.motionAllowed({reduced:motion.matches,saveData:!!navigator.connection?.saveData}))return;
  event.preventDefault();enter(link);
 });
 function warmStill(id,version){
  if(stills.has(id))return stills.get(id);
  const image=new Image();
  const file=`assets/studio/${id}-fensterfahrt-glas.webp?v=${version}`;
  const useFile=()=>{image.src=file;};
  if(window.fetch&&window.FileReader){
   fetch(file).then(response=>{
    if(!response.ok)throw Error('Could not load the arrival frame');
    return response.blob();
   }).then(blob=>{
    const reader=new FileReader();
    reader.onload=()=>{
     const data=String(reader.result);
     image.src='data:image/webp;base64,'+data.slice(data.indexOf(',')+1);
    };
    reader.onerror=useFile;
    reader.readAsDataURL(blob);
   }).catch(useFile);
  }else useFile();
  stills.set(id,image);
  return image;
 }
 function warmClip(id){
  if(!window.HTMLVideoElement||!C.motionAllowed({reduced:motion.matches,saveData:!!navigator.connection?.saveData}))return;
  if(films.has(id))return films.get(id);
  const video=document.createElement('video');
  video.muted=true;video.playsInline=true;video.preload='metadata';
  video.setAttribute('aria-hidden','true');
  video.src=`assets/studio/${id}-fensterfahrt.mp4?v=${entries[id].film}`;
  films.set(id,video);
  return video;
 }
 const warmBathClip=()=>warmClip('bad');
 if(window.HTMLVideoElement){
  if(window.requestIdleCallback)window.requestIdleCallback(warmBathClip,{timeout:450});
  else setTimeout(warmBathClip,160);
 }
 motion.addEventListener('change',()=>{if(motion.matches)active?.finish();else warmBathClip();});
 window.addEventListener('pagehide',stop);window.addEventListener('pageshow',stop);
})();
