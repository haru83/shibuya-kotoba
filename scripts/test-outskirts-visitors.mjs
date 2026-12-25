// Cycle 391: Yoyogi visitors + Polyfork props.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'game/js/outskirts-system.js'), 'utf8');
const en = readFileSync(join(root, 'game/js/locales/en.js'), 'utf8');
const css = readFileSync(join(root, 'game/css/style.css'), 'utf8');

class V3 { constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;} set(x,y,z){this.x=x;this.y=y;this.z=z;return this;} setScalar(s){this.x=s;this.y=s;this.z=s;return this;} }
class Obj { constructor(){this.children=[];this.position=new V3();this.rotation=new V3();this.scale=new V3(1,1,1);this.matrix={};this.visible=true;this.parent=null;}
 add(...a){for(const o of a){if(o){o.parent=this;this.children.push(o);}}return this;}
 remove(o){const i=this.children.indexOf(o);if(i>=0){this.children.splice(i,1);o.parent=null;}}
 clone(){return new Obj();} updateMatrix(){} traverse(fn){fn(this);for(const c of this.children)c.traverse?.(fn);} }
class Mesh extends Obj { constructor(g,m){super();this.geometry=g;this.material=m;this.isMesh=true;} clone(){return new Mesh(this.geometry,this.material);} }
class Inst extends Obj { constructor(g,m,n){super();this.geometry=g;this.material=m;this.count=n;this.isInstancedMesh=true;this.instanceMatrix={};this.instanceColor={};} setMatrixAt(){} setColorAt(){} }
class Geo { constructor(){this.attributes={position:{array:new Float32Array(540),needsUpdate:false}};} setAttribute(){} }
const ctx={fillRect(){},strokeRect(){},beginPath(){},arc(){},fill(){},stroke(){},moveTo(){},lineTo(){},fillText(){},createRadialGradient:()=>({addColorStop(){}})};
const el=()=>({style:{},className:'',innerHTML:'',children:[],parentNode:null,width:0,height:0,
 appendChild(c){c.parentNode=this;this.children.push(c);return c;},removeChild(c){c.parentNode=null;},
 addEventListener(){},getContext:()=>ctx,classList:{toggle(){},add(){},remove(){}}});
globalThis.document={createElement:()=>el()};
const mounts=[];
globalThis.window={
 THREE:{Group:Obj,Object3D:Obj,Mesh,Points:Mesh,InstancedMesh:Inst,Color:class{setHex(){return this;}},
  Vector3:V3,BufferGeometry:Geo,BufferAttribute:class{},PlaneGeometry:Geo,BoxGeometry:Geo,
  CylinderGeometry:Geo,SphereGeometry:Geo,ConeGeometry:Geo,TorusGeometry:Geo,CircleGeometry:Geo,
  RingGeometry:Geo,OctahedronGeometry:Geo,DodecahedronGeometry:Geo,CapsuleGeometry:Geo,
  MeshToonMaterial:class{clone(){return this;}},
  MeshBasicMaterial:class{constructor(o){Object.assign(this,o);this.color={setHex(){}};}clone(){return new this.constructor(this);}},
  PointsMaterial:class{},CanvasTexture:class{constructor(){this.colorSpace='';}},DoubleSide:2,SRGBColorSpace:'srgb'},
 KotobaToon:{getToonGradient:()=>({}),toonMat:()=>({}),makeContactShadow:()=>new Mesh(new Geo(),{}),
  addOutline:(m)=>m,makeOutlinedMesh:(g)=>{const m=new Mesh(g,{});m.add(new Mesh(g,{}));return m;},
  rateDampFactor:(r,dt)=>1-Math.exp(-r*dt),decayFactor:(b,dt)=>Math.pow(b,dt*60),
  pedestrianWalkPose:(i,t,ph,sw)=>({armLx:-sw,armLz:.14,armRx:sw,armRz:-.14,headX:0,headY:0,bob:0})},
 KotobaData:{elements:[{id:'fire',kanji:'火'}]},
 ShibuyaAssets:{mount:(file,parent,opts)=>{mounts.push({file,...opts});const h=new Obj();h.position.set(opts.x||0,opts.y||0,opts.z||0);parent.add(h);return h;},
  loadAsset:()=>Promise.resolve(null)}
};
eval(readFileSync(join(root,'game/js/rpg-data.js'),'utf8'));
eval(src);
const Out=globalThis.window.ShibuyaOutskirts;
const group=new Obj(), fx=el();
Out.enter(group,fx,{from:'shibuya'});
const visitors=Out.getVisitors();
assert.equal(visitors.length,8,'8 Yoyogi visitors');
assert.equal(Out.getVisitorLines().length,8,'8 visitor lines');
for(const line of Out.getVisitorLines()){
  assert.ok(line.jp && line.ko,'visitor line jp/ko');
  assert.ok(en.includes(`"${line.ko}"`),`English pack has ${line.ko}`);
}
assert.ok(en.includes('"방문객": "Visitors"'),'map legend translated');
assert.ok(css.includes('.ped-chat-bubble.outskirts-visitor-bubble'),'compact visitor bubble CSS');
assert.ok(src.includes('Toon.pedestrianWalkPose'),'visitors reuse pedestrianWalkPose');

const stats=Out.getPolyforkStats();
assert.deepEqual(stats,{glbBytes:199204,glbDraws:7,glbMounts:5},'Polyfork budget');
assert.equal(mounts.filter(m=>m.file.startsWith('pf_')).length,5,'5 Polyfork mounts');
assert.ok(mounts.every(m=>!m.file.endsWith('.mjs')),'GLB asset names only');

const colliders=Out.getColliders();
const nodePts=[...src.matchAll(/\{ itemId: '[^']+', x: (-?[\d.]+), z: (-?[\d.]+) \}/g)].map(m=>[+m[1],+m[2]]);
const mobPts=[...src.matchAll(/\{ mobId: '[^']+', x: (-?[\d.]+), z: (-?[\d.]+) \}/g)].map(m=>[+m[1],+m[2]]);
assert.equal(nodePts.length,28,'28 gathering nodes parsed');
assert.equal(mobPts.length,19,'19 monster homes parsed');
const portalPts=[[0,-50],[0,53],[-22,32],[52,6],[16,50],[-50,8]];
for(const v of visitors){
  assert.ok(v.routeTotal>25,`${v.id} route has real length`);
  for(let d=0;d<=v.routeTotal;d+=0.25){
    const p=Out._visitorRoutePose(v.route,d,1);
    assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.yaw),`${v.id} finite pose`);
    assert.equal(Out.isPointBlocked(p.x,p.z,0.35,colliders),false,
      `${v.id} route clear of colliders/stream at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
    for(const [x,z] of nodePts) assert.ok(Math.hypot(p.x-x,p.z-z)>1.05,`${v.id} avoids gathering node ${x},${z}`);
    for(const [x,z] of mobPts) assert.ok(Math.hypot(p.x-x,p.z-z)>1.35,`${v.id} avoids monster home ${x},${z}`);
    for(const [x,z] of portalPts) assert.ok(Math.hypot(p.x-x,p.z-z)>3.8,`${v.id} avoids portal ${x},${z}`);
  }
}
// Pure pose edge cases + update movement/bubble projection.
assert.ok(Number.isFinite(Out._visitorRoutePose(null,NaN,0).x),'garbage route finite');
const before=visitors.map(v=>[v.x,v.z]);
Out.update(0.5,1,{x:visitors[0].x,z:visitors[0].z},null,()=>({visible:true,x:100,y:100}),{});
const after=Out.getVisitors();
assert.ok(after.some((v,i)=>Math.hypot(v.x-before[i][0],v.z-before[i][1])>0.1),'visitors move on update');
const overview=Out.getMapOverview();
assert.ok(overview.legend.some(x=>x.label==='방문객'),'overview legend includes visitors');
assert.ok(overview.dots.some(d=>d.color==='#38bdf8'),'overview visitor dots');
Out.clear(group);
assert.equal(Out.getVisitors().length,0,'clear removes visitors');
assert.deepEqual(Out.getPolyforkStats(),{glbBytes:0,glbDraws:0,glbMounts:0},'clear resets Polyfork stats');
console.log('test-outskirts-visitors: PASS');
