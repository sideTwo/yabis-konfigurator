const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const C=require('../js/studio-core.js');
function app({reduced=false,saveData=false,labels=false}={}){
 const handlers={},windowEvents={},timers=new Map(),dialogs=[],routes=[];let tick=0,motionChange;
 class Element{constructor(){this.children=[];this.events={};this.style={};this.open=false;}setAttribute(){}append(...nodes){this.children.push(...nodes);}addEventListener(type,fn){this.events[type]=fn;}showModal(){this.open=true;dialogs.push(this);}close(){this.open=false;}remove(){this.removed=true;}animate(){return {cancel(){}};}decode(){return Promise.resolve();}}
 // A label on the page: measurable, animatable, with its own transform origin.
 const label={style:{transformOrigin:'50% 50%'},flights:[],getBoundingClientRect:()=>({left:100,top:50,width:300,height:80}),animate(frames,options){const run={frames,options,cancelled:false,cancel(){run.cancelled=true;}};this.flights.push(run);return run;}};
 const media={matches:reduced,addEventListener(type,fn){motionChange=fn;}};
 const context={window:{YabisStudio:C,innerWidth:1200,innerHeight:800,addEventListener(type,fn){windowEvents[type]=fn;}},document:{body:new Element(),createElement:()=>new Element(),getElementById:()=>({currentSrc:'house.webp'}),querySelectorAll:()=>labels?[label]:[],addEventListener(type,fn){handlers[type]=fn;}},matchMedia:()=>media,navigator:{connection:{saveData}},Image:Element,location:{assign(href){routes.push(href);}},setTimeout(fn,ms){timers.set(++tick,{fn,ms});return tick;},clearTimeout(id){timers.delete(id);}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/room-transition.js'),'utf8'),context);
 const link={dataset:{studioEntry:'bad'},href:'studio/index.html?raum=bad'};
 function click(extra={}){let prevented=false;handlers.click({target:{closest:()=>link},button:0,preventDefault(){prevented=true;},...extra});return prevented;}
 // Run the timers that are due within the given time (the hand-over to the camera).
 function wait(ms){for(const [id,timer] of [...timers])if(timer.ms<=ms){timers.delete(id);timer.fn();}}
 return {click,wait,dialogs,routes,timers,windowEvents,media,label,changeMotion(){media.matches=true;motionChange();}};
}
test('Schriften fliegen vom Fenster weg nach außen, danach übernimmt die Kamera',()=>{
 const a=app({labels:true});
 assert.equal(a.click(),true);
 assert.equal(a.dialogs.length,0);
 const grows=a.label.flights.find(run=>run.frames.at(-1).scale);
 assert.ok(Number(grows.frames.at(-1).scale)>1.2,'Schrift wird größer');
 assert.equal(grows.options.fill,'forwards');
 const fades=a.label.flights.find(run=>'opacity' in run.frames.at(-1));
 assert.equal(fades.frames.at(-1).opacity,0);
 assert.match(a.label.style.transformOrigin,/px .*px/,'Drehpunkt liegt am Ziel, nicht in der Mitte der Schrift');
 a.wait(400);
 assert.equal(a.dialogs.length,1);
});
test('Abbruch während des Vorbeiflugs stellt die Schriften wieder her und startet nichts nachträglich',()=>{
 const a=app({labels:true});
 a.click();
 a.windowEvents.pagehide();
 assert.ok(a.label.flights.every(run=>run.cancelled));
 assert.equal(a.label.style.transformOrigin,'50% 50%');
 assert.equal(a.dialogs.length,0);
 assert.equal(a.timers.size,0);
});
test('Reduzierte Bewegung, Datensparen und neuer Tab behalten direkte Links',()=>{
 for(const settings of [{reduced:true},{saveData:true}]){const a=app(settings);assert.equal(a.click(),false);assert.equal(a.dialogs.length,0);}
 const a=app();assert.equal(a.click({ctrlKey:true}),false);assert.equal(a.click({button:1}),false);
});
test('Überspringen öffnet genau den Raum und entfernt Dialog und Timer',()=>{
 const a=app();assert.equal(a.click(),true);a.wait(400);const d=a.dialogs[0];assert.equal(d.open,true);d.children.at(-1).events.click();assert.deepEqual(a.routes,['studio/index.html?raum=bad']);assert.equal(d.removed,true);assert.equal(a.timers.size,0);
});
test('Zurück-Navigation bereinigt den Einstieg; geänderte Bewegungseinstellung führt direkt weiter',()=>{
 const a=app();a.click();a.wait(400);a.windowEvents.pagehide();assert.equal(a.dialogs[0].removed,true);assert.equal(a.routes.length,0);a.windowEvents.pageshow();assert.equal(a.timers.size,0);a.click();a.changeMotion();assert.deepEqual(a.routes,['studio/index.html?raum=bad']);assert.equal(a.timers.size,0);
});
