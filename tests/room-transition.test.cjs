const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const C=require('../js/studio-core.js');
function app({reduced=false,saveData=false,labels=false}={}){
 const handlers={},windowEvents={},timers=new Map(),dialogs=[],routes=[];let tick=0,motionChange;
 class Element{constructor(){this.children=[];this.events={};this.style={};this.open=false;this.classList={add(){},contains:()=>false};}setAttribute(){}removeAttribute(){}querySelectorAll(){return [];}append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this.children=nodes;}insertBefore(node){this.children.push(node);}addEventListener(type,fn){this.events[type]=fn;}showModal(){this.open=true;dialogs.push(this);}close(){this.open=false;}remove(){this.removed=true;}animate(){return {cancel(){},finished:Promise.resolve()};}decode(){return Promise.resolve();}}
 // A text block on the page: measurable and copyable. The page block itself must never move.
 const copies=[];
 const label={style:{},flights:[],getBoundingClientRect:()=>({left:100,top:50,width:300,height:80}),animate(){const run={cancel(){}};this.flights.push(run);return run;},cloneNode(){const copy=new Element();copies.push(copy);return copy;}};
 const media={matches:reduced,addEventListener(type,fn){motionChange=fn;}};
 const hero=labels?{currentSrc:'house.webp',naturalWidth:1448,getBoundingClientRect:()=>({left:0,top:0,width:800,height:600})}:{currentSrc:'house.webp'};
 const context={window:{YabisStudio:C,addEventListener(type,fn){windowEvents[type]=fn;}},document:{body:new Element(),createElement:()=>new Element(),getElementById:()=>hero,querySelectorAll:()=>labels?[label]:[],addEventListener(type,fn){handlers[type]=fn;}},matchMedia:()=>media,navigator:{connection:{saveData}},Image:Element,location:{assign(href){routes.push(href);}},requestAnimationFrame(){},setTimeout(fn,ms){timers.set(++tick,{fn,ms});return tick;},clearTimeout(id){timers.delete(id);}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/room-transition.js'),'utf8'),context);
 const link={dataset:{studioEntry:'bad'},href:'studio/index.html?raum=bad'};
 function click(extra={}){let prevented=false;handlers.click({target:{closest:()=>link},button:0,preventDefault(){prevented=true;},...extra});return prevented;}
 return {click,dialogs,routes,timers,windowEvents,media,label,copies,changeMotion(){media.matches=true;motionChange();}};
}
test('Klick startet sofort; die Schrift wird als Kopie in die Kamerafahrt übernommen, die Seite selbst bewegt sich nicht',()=>{
 const a=app({labels:true});
 assert.equal(a.click(),true);
 assert.equal(a.dialogs.length,1,'Kamerafahrt beginnt ohne Vorlauf');
 assert.ok(a.copies.length>0,'Schrift steckt als Kopie in der Szene');
 assert.equal(a.copies[0].style.position,'absolute');
 assert.equal(a.copies[0].style.left,'100px');
 assert.equal(a.label.flights.length,0,'Originalschrift auf der Seite bleibt unbewegt');
});
test('Kamerafahrten haben gemessene Spuren für alle sechs Räume',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../js/room-transition.js'),'utf8');
 const block=src.slice(src.indexOf('const tracks={'),src.indexOf('};',src.indexOf('const tracks={')));
 for(const room of ['bad','wohnen','balkon','treppe','kueche','eingang'])assert.match(block,new RegExp(room+':\\[\\[0,'),room);
});
test('Reduzierte Bewegung, Datensparen und neuer Tab behalten direkte Links',()=>{
 for(const settings of [{reduced:true},{saveData:true}]){const a=app(settings);assert.equal(a.click(),false);assert.equal(a.dialogs.length,0);}
 const a=app();assert.equal(a.click({ctrlKey:true}),false);assert.equal(a.click({button:1}),false);
});
test('Überspringen öffnet genau den Raum und entfernt Dialog und Timer',()=>{
 const a=app();assert.equal(a.click(),true);const d=a.dialogs[0];assert.equal(d.open,true);d.children.at(-1).events.click();assert.deepEqual(a.routes,['studio/index.html?raum=bad']);assert.equal(d.removed,true);assert.equal(a.timers.size,0);
});
test('Zurück-Navigation bereinigt den Einstieg; geänderte Bewegungseinstellung führt direkt weiter',()=>{
 const a=app();a.click();a.windowEvents.pagehide();assert.equal(a.dialogs[0].removed,true);assert.equal(a.routes.length,0);a.windowEvents.pageshow();assert.equal(a.timers.size,0);a.click();a.changeMotion();assert.deepEqual(a.routes,['studio/index.html?raum=bad']);assert.equal(a.timers.size,0);
});
