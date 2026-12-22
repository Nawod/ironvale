import {FigureRig} from './figure-rig';
import {workerPose,workerSound,poseWorker,type WorkerState} from './worker-motion';
import {MaulSwing,poseSoldier,soldierPose,soldierWeapon,soldierCues} from './soldier-motion';
import {unitCues,type Cue,type CueState} from '../tribal-audio';
import {specialty} from '../sim/arsenal';
import {TribalMotion,advanceStride,type Stride} from './tribal-motion';
import {TribalEffects} from './tribal-effects';
import {Scene,Box3,Vector3,WebGLRenderer,HemisphereLight,DirectionalLight,Color,DataTexture,RGBAFormat,SRGBColorSpace,LinearFilter,PlaneGeometry,BoxGeometry,Mesh,MeshStandardMaterial,MeshBasicMaterial,Object3D,Raycaster,Vector2,RingGeometry,Group,CylinderGeometry,PCFShadowMap,ACESFilmicToneMapping} from 'three';
import type {Entity,Position,Snapshot,BuildingType,TribeId} from '../sim/types';
import {BUILDINGS} from '../sim/definitions';
import {RTSCamera} from './camera3d';
import {ModelLibrary} from './models3d';
import {ModelBatches} from './batches3d';
import {environmentAt} from '../sim/environment';
import {allied} from '../sim/teams';
import {Atmosphere} from './atmosphere3d';
import {terrainSurfacePixels,settlementSurfaceMask,scoutedFootprint,terrainFogChange} from './terrain3d';
import {MedievalBuildings} from './medieval-buildings3d';
import {MedievalTerrain} from './medieval-terrain3d';
import {GroundCover} from './ground-cover3d';
import {createLandscapeFields,type LandscapeFields} from './landscape-surface';
import {LandscapeDetails} from './landscape-details3d';
import {Riverlands} from './riverlands3d';
import {TropicalScenery,speciesAt,terrainScenery,type SceneryItem} from './tropical-scenery3d';
import {isFrontier} from '../sim/maps';
import {TownProps,propSites} from './town-props3d';
import {BattleEffects,turnToward} from './battle-effects3d';
import {TERRAIN,isBuildableTerrain,terrainHeight} from '../sim/terrain';
import {elevatedGeometry,updateElevation} from './elevated-terrain3d';
import {ImportedModels} from './imported-models3d';
import {ImportedScenery} from './imported-scenery3d';
import {HistoricalModels} from './historical-models3d';
import {TribeCostumes} from './tribe-costumes';
import {ShipModels,SHIP_HEIGHT} from './ship-models';
import {afloat,isFish,canHarvest,buildableSite,dockYaw,isShip} from '../sim/naval';
import {LankaModels} from './lanka-models3d';
import {LankaArchitecture} from './lanka-architecture3d';
import {isTribe,flightHeight} from '../sim/factions';
import {HistoricalScenery} from './historical-scenery3d';
import {isAnimal} from '../sim/nature';
import {wallLayouts,type WallLayout} from './wall-orientation';
import type {WallPlanPreview} from './wall-planning';
export const iso=(p:Position):Position=>({x:(p.x-p.y)*32,y:(p.x+p.y)*16});
export const uniso=(p:Position):Position=>({x:p.x/64+p.y/32,y:p.y/32-p.x/64});
export interface BattlefieldHooks {unitSound?:(cue:Cue)=>void;select:(ids:number[],append:boolean)=>void;action:(point:Position,target?:Entity)=>void;cancel:()=>void;error:(text:string)=>void}
export class Battlefield {
 app={canvas:undefined as unknown as HTMLCanvasElement,screen:{width:1,height:1}};
 snapshot?:Snapshot;selection:number[]=[];placement?:BuildingType;wallPlan?:{start:Position;preview?:WallPlanPreview};movingBuilding?:number;mode='';camera={x:0,y:0};zoom=1;ready=false;destroyed=false;suspended=false;
 private yaw=Math.PI/4;private scene=new Scene();private view=new RTSCamera();private renderer?:WebGLRenderer;private models=new ModelLibrary();private figures=new FigureRig();private costumes=new TribeCostumes();private batches=new ModelBatches(this.scene);private ray=new Raycaster();private root=new Object3D();
 private imported?:ImportedModels;private scenery?:ImportedScenery;private assetStatus?:HTMLDivElement;private createdAt=performance.now();private atmosphere?:Atmosphere;private ambient?:HemisphereLight;private snapshotAt=0;private fogBytes?:Uint8Array;private terrainDirty=true;private pixelRatio=1;private qualityFrames=0;private frameAverage=16.7;private terrain?:Mesh<PlaneGeometry,MeshStandardMaterial>;private texture?:DataTexture;private terrainSize=0;private sun?:DirectionalLight;private raf=0;private selectionBox?:HTMLDivElement;
 private lanka?:LankaModels;private lankaCities?:LankaArchitecture;private medieval?:MedievalBuildings;private historical?:HistoricalModels;private historicalNature?:HistoricalScenery;private ground?:MedievalTerrain;private groundCover?:GroundCover;private landscape?:LandscapeDetails;private landscapeSnapshot?:Snapshot;private landscapeFocusKey='';private landscapeFields?:LandscapeFields;private rivers?:Riverlands;private battleEffects?:BattleEffects;private settlement?:Uint8Array;private settlementSignature='';private rallyMarker?:Group;
 private tropics=new TropicalScenery();private fixedScenery:SceneryItem[]=[];private townProps=new TownProps();private fleet=new ShipModels();private street:{x:number;y:number;kind:number;yaw:number;tribe:TribeId}[]=[];
 private fallenMara=new Map<number,{x:number;y:number;heading:number;tick:number;siege:boolean}>();
 private maulSwing=new MaulSwing();
 private tribalMotion=new TribalMotion();private tribalEffects?:TribalEffects;
 private entityIndex=new Map<number,Entity>();private gateUnits=new Map<number,boolean>();private crowd=false;
 private poses=new Map<number,Stride&CueState&WorkerState&{x:number;y:number;heading:number;seenAt:number}>();private wallYaws=new Map<number,WallLayout>();private indicators=new Group();private indicatorPool:Mesh[]=[];private indicatorCount=0;private previewFrameAt=0;
 private selectionMaterials=[new MeshBasicMaterial({color:0xaccb84,depthWrite:false,toneMapped:false}),new MeshBasicMaterial({color:0xdd956f,depthWrite:false,toneMapped:false})];
 private ring=new RingGeometry(.88,1,32);private bar=new PlaneGeometry(1,1);private barMaterials=[new MeshBasicMaterial({color:0x27352c,depthTest:false}),new MeshBasicMaterial({color:0xb8d491,depthTest:false}),new MeshBasicMaterial({color:0xe2a17b,depthTest:false})];
 private preview=new Mesh(new BoxGeometry(1,.14,1),new MeshBasicMaterial({color:0xb8d491,transparent:true,opacity:.5,depthWrite:false}));
 private holdTimer?:ReturnType<typeof setTimeout>;private clearHold=()=>{if(this.holdTimer!==undefined)clearTimeout(this.holdTimer);this.holdTimer=undefined;};
 private resize?:ResizeObserver;private pointers=new Map<number,Position>();private drag?:{point:Position;last:Position;id:number;button:number;touch:boolean;hit?:Entity;shift:boolean;moved:boolean;pan:boolean;held?:boolean;rotate?:boolean};private pointer?:Position;private initialPinch=0;private initialZoom=1;private initialAngle=0;private initialYaw=Math.PI/4;private keys=new Set<string>();private lastTime=performance.now();private frameTimes:number[]=[];
 constructor(private host:HTMLElement,private hooks:BattlefieldHooks,private interactive=true){}
 async init():Promise<void>{
  if(this.destroyed)return;this.renderer=new WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.pixelRatio=this.host.clientWidth<700?1:Math.min(devicePixelRatio,1.5);this.renderer.setPixelRatio(this.pixelRatio);this.renderer.toneMapping=ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.2;this.renderer.shadowMap.enabled=this.host.clientWidth>=700;this.renderer.shadowMap.type=PCFShadowMap;this.scene.background=new Color('#192b24');this.medieval=new MedievalBuildings();this.groundCover=new GroundCover(this.scene,this.host.clientWidth<700?220:600);
  this.landscape=new LandscapeDetails(this.scene,this.host.clientWidth<=1100||this.host.clientHeight<620?180:480);this.rivers=new Riverlands(this.scene);this.tribalEffects=new TribalEffects(this.scene);this.battleEffects=new BattleEffects(this.scene,this.host.clientWidth<700?128:256);this.app.canvas=this.renderer.domElement;this.app.canvas.setAttribute('aria-label','3D battlefield');this.app.canvas.dataset.realmStyle='medieval';this.app.canvas.style.touchAction='none';this.host.appendChild(this.app.canvas);
  this.atmosphere=new Atmosphere(this.scene,this.host.clientWidth<700);this.ambient=new HemisphereLight('#d4e2f1','#646347',2);this.scene.add(this.ambient);this.sun=new DirectionalLight('#fff2d1',2.8);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);this.sun.shadow.camera.left=-28;this.sun.shadow.camera.right=28;this.sun.shadow.camera.top=28;this.sun.shadow.camera.bottom=-28;this.sun.shadow.camera.near=.1;this.sun.shadow.camera.far=120;this.sun.shadow.bias=-.001;this.scene.add(this.sun,this.sun.target,this.indicators,this.preview);this.preview.visible=false;
  this.rallyMarker=new Group();const ring=new Mesh(new RingGeometry(.28,.34,24),new MeshBasicMaterial({color:0xe7cf89,side:2}));ring.rotation.x=-Math.PI/2;ring.position.y=.055;const pole=new Mesh(new CylinderGeometry(.025,.025,1.1,5),new MeshBasicMaterial({color:0xd8c7a0}));pole.position.y=.55;const flag=new Mesh(new PlaneGeometry(.5,.28),new MeshBasicMaterial({color:0xf0cf69,side:2}));flag.position.set(.25,.96,0);this.rallyMarker.add(ring,pole,flag);this.rallyMarker.visible=false;this.scene.add(this.rallyMarker);
  this.selectionBox=document.createElement('div');this.selectionBox.className='selection-box';this.host.appendChild(this.selectionBox);
  this.ready=true;this.zoom=innerWidth<600?.92:1.1;this.resize=new ResizeObserver(()=>this.resizeView());this.resize.observe(this.host);this.resizeView();
  const cv=this.app.canvas;cv.addEventListener('pointerdown',this.down);cv.addEventListener('pointermove',this.move);cv.addEventListener('pointerup',this.up);cv.addEventListener('pointercancel',this.cancelPointer);cv.addEventListener('contextmenu',this.context);cv.addEventListener('wheel',this.wheel,{passive:false});
  if(this.interactive){window.addEventListener('keydown',this.keydown);window.addEventListener('keyup',this.keyup);window.addEventListener('blur',this.blur);}if(this.snapshot)this.update(this.snapshot,true);this.lastTime=performance.now();this.loop();void this.loadModels();
 }
 private async loadModels():Promise<void>{
  const factions=this.snapshot?.players.map(p=>p.faction)??[],tribal=factions.length>0&&factions.every(isTribe);this.imported=new ImportedModels(undefined,undefined,!tribal);this.scenery=new ImportedScenery();this.historical=new HistoricalModels();this.historicalNature=new HistoricalScenery();this.lanka=new LankaModels();this.lankaCities=new LankaArchitecture();this.assetStatus=document.createElement('div');this.assetStatus.className='asset-loading-status';this.assetStatus.setAttribute('role','status');this.assetStatus.textContent='Loading armies and realm models…';this.host.appendChild(this.assetStatus);this.app.canvas.dataset.modelDetail='loading';this.app.canvas.dataset.textureDetail='loading';this.app.canvas.dataset.sceneryDetail='loading';this.app.canvas.dataset.historicalActors='loading';this.app.canvas.dataset.historicalNature='loading';
  const needLanka=factions.some(f=>!!f&&!isTribe(f)),needLegacy=this.snapshot?.players.some(p=>!p.faction)??true;this.app.canvas.dataset.lankaActors=needLanka||tribal?'loading':'inactive';const [army,realm]=await Promise.allSettled([this.imported.load(),this.scenery.load(),needLegacy?this.historical.load():Promise.resolve(),this.historicalNature.load(),needLanka?this.lanka.load():Promise.resolve()]);if(this.destroyed)return;const messages:string[]=[];
  this.app.canvas.dataset.lankaActors=needLanka?(this.lanka.status==='ready'?'ready':'fallback'):tribal?'ready':'inactive';
  // Only Raksha's flying craft comes from the kingdom models; fetch it once play has begun.
  if(!needLanka&&factions.includes('raksha'))void this.lanka.load();this.app.canvas.dataset.lankaMetrics=JSON.stringify(this.lanka.metrics());this.app.canvas.dataset.historicalActors=needLegacy?(this.historical.status==='ready'?'ready':'fallback'):'inactive';this.app.canvas.dataset.historicalNature=this.historicalNature.status==='ready'?'ready':'fallback';this.app.canvas.dataset.historicalMetrics=JSON.stringify({actors:this.historical.metrics(),nature:this.historicalNature.metrics()});
  if(needLegacy&&this.historical.status!=='ready'||needLanka&&this.lanka.status!=='ready'||this.historicalNature.status!=='ready')messages.push('Some historical artwork could not load. Existing realm models remain available.');
  this.app.canvas.dataset.sceneryDetail=realm.status==='fulfilled'?'ready':'fallback';
  if(realm.status==='rejected')messages.push('Detailed realm models unavailable. Original buildings and scenery are active; reload to retry.');
  if(army.status==='fulfilled'){
   try{await this.imported.loadTextures(['bark','barkNormal','barkArm','twig','twigNormal','twigAlpha','ground','groundNormal','groundArm']);if(this.destroyed)return;
    const map=new Map();for(const [target,source]of [['bark_diff','bark'],['bark_nor_gl','barkNormal'],['bark_arm','barkArm'],['twig_diff','twig'],['twig_nor_gl','twigNormal'],['twig_alpha','twigAlpha']] as const){const texture=this.imported.texture(source);if(texture)map.set(target,texture);}this.models.setNaturalTextures(map);this.scenery?.setNaturalTextures(map);const ground=this.imported.texture('ground');if(ground)this.ground?.setGroundTexture(ground);this.app.canvas.dataset.textureDetail='ready';
   }catch{if(this.destroyed)return;this.app.canvas.dataset.textureDetail='fallback';messages.push(realm.status==='fulfilled'?'Extra surface textures unavailable. Detailed realm models are active.':'Detailed forest textures unavailable. Original trees are active; reload to retry.');}
   this.app.canvas.dataset.modelDetail='ready';
  }else{this.app.canvas.dataset.modelDetail='fallback';this.app.canvas.dataset.textureDetail='fallback';messages.push('Detailed characters unavailable. Basic models are active; reload to retry.');}
  if(messages.length)this.assetStatus.textContent=messages.join(' ');else this.assetStatus.remove();
 }
 private resizeView():void{this.app.screen={width:Math.max(1,this.host.clientWidth),height:Math.max(1,this.host.clientHeight)};this.renderer?.setSize(this.app.screen.width,this.app.screen.height);this.configureCamera();}
 private configureCamera():void{this.view.configure({width:this.app.screen.width,height:this.app.screen.height,focus:uniso(this.camera),zoom:this.zoom,yaw:this.yaw,origin:this.interactive?(this.app.screen.width<700?.44:.42):(this.app.screen.width<700?.16:.5)});}
 update(s:Snapshot,initial=false):void{const prior=this.snapshot;this.snapshot=s;
  this.entityIndex.clear();this.gateUnits.clear();
  const troops:Entity[]=[],gates:Entity[]=[];
  for(const e of s.entities){
   this.entityIndex.set(e.id,e);
   if(e.kind==='unit'&&!e.ghost&&e.garrisoned===undefined)troops.push(e);
   else if(e.type==='gate')gates.push(e);
  }
  this.crowd=troops.length>180;
  for(const gate of gates)this.gateUnits.set(gate.id,troops.some(u=>allied(s,u.owner,gate.owner)&&(u.x-gate.x-1)**2+(u.y-gate.y-1)**2<4));
  this.wallYaws=wallLayouts(s.entities,s.size);this.snapshotAt=performance.now();if(!prior||prior.size!==s.size||prior.terrain!==s.terrain&&prior.terrain.some((v,i)=>v!==s.terrain[i])){this.terrainDirty=true;this.fixedScenery=terrainScenery(s,isFrontier(s.config.mapType));}if(!this.ready)return;if(!prior||prior.size!==s.size)initial=true;if(initial){const cap=s.entities.find(e=>e.owner===s.playerId&&e.type==='capital');this.center(cap?{x:cap.x+1.5,y:cap.y+3}:{x:20,y:20});}this.updateTerrain(s);const ids=this.entityIndex;
  if(initial||!prior||prior.tick>s.tick||prior.playerId!==s.playerId)this.fallenMara.clear();
  else for(const e of prior.entities){
   if(e.type!=='zombie'||ids.has(e.id)||e.ghost)continue;
   const pose=this.poses.get(e.id);
   // Disappearance at a fog boundary is not evidence of a kill.
   if(pose&&s.fog[Math.floor(e.y)*s.size+Math.floor(e.x)]===2&&s.tick-prior.tick<=10)
    this.fallenMara.set(e.id,{...pose,tick:s.tick,siege:e.maxHp>200});
  }
  for(const id of this.poses.keys())if(!ids.has(id))this.poses.delete(id);}
 private updateTerrain(s:Snapshot):void{
  if(this.terrainSize!==s.size){
   if(this.terrain){this.scene.remove(this.terrain);this.terrain.geometry.dispose();this.ground?.dispose();this.texture?.dispose();}
   this.terrainSize=s.size;this.texture=new DataTexture(new Uint8Array(s.size*s.size*4*16),s.size*4,s.size*4,RGBAFormat);this.fogBytes=undefined;this.terrainDirty=true;this.settlementSignature='';this.texture.colorSpace=SRGBColorSpace;this.texture.magFilter=this.texture.minFilter=LinearFilter;
   this.ground=new MedievalTerrain(this.texture,s.size);const photo=this.imported?.texture('ground');if(photo)this.ground.setGroundTexture(photo);
   this.terrain=new Mesh(elevatedGeometry(s),this.ground.material);this.terrain.rotation.x=-Math.PI/2;this.terrain.position.set(s.size/2,-.025,s.size/2);this.terrain.receiveShadow=true;this.scene.add(this.terrain);void this.ground.loadLandscapeTextures().then(ready=>{if(!this.destroyed)this.app.canvas.dataset.terrainMaterials=ready?'ready':'fallback';});
  }
  const signature=s.config.seed+'|'+s.entities.filter(e=>e.kind==='building'||e.kind==='resource'&&['wood','stone','gold'].includes(e.type)).map(e=>`${e.id}:${e.type}:${e.x}:${e.y}:${e.owner}:${e.hp>0}:${e.amount>0}:${e.kind==='building'?`${e.visualAge??s.players[e.owner]?.age??1}${e.progress<1?'~':''}`:''}`).join('|');
  if(signature!==this.settlementSignature){this.settlementSignature=signature;this.settlement=settlementSurfaceMask(s.size,s.entities);this.street=this.streetSites(s);this.terrainDirty=true;}
  const fogChange=terrainFogChange(s.fog,this.fogBytes,s.size);if(!this.terrainDirty&&!fogChange.changed)return;
  this.landscapeSnapshot=undefined;
  this.ground?.updateFog(s);
  if(this.terrainDirty||fogChange.knowledgeChanged||!this.landscapeFields){this.landscapeFields=createLandscapeFields(s);this.ground?.updateFog(s);this.ground?.updateSurface(s,this.landscapeFields);if(this.terrain)updateElevation(this.terrain.geometry,s);}
  terrainSurfacePixels(s,this.texture!.image.data as Uint8Array,4,this.settlement,this.landscapeFields,this.terrainDirty?undefined:fogChange.region);this.texture!.needsUpdate=true;this.rivers?.update(s);this.app.canvas.dataset.mapSize=String(s.size);this.app.canvas.dataset.relief=s.elevation?"heightfield":"legacy-flat";this.app.canvas.dataset.mapType=s.config.mapType??'lowlands';this.app.canvas.dataset.landscapeStyle='river-valley';this.fogBytes=Uint8Array.from(s.fog);this.terrainDirty=false;
 }
 center(p:Position):void{this.camera=iso(p);if(this.ready)this.configureCamera();}
 rotate(angle:number):void{this.yaw+=angle;this.configureCamera();}
 resetCamera():void{this.yaw=Math.PI/4;this.zoom=this.app.screen.width<600?.92:1.1;this.configureCamera();}
 private panScreen(x:number,y:number):void{if(Math.abs(this.yaw-Math.PI/4)<1e-10){this.camera.x-=x/this.zoom;this.camera.y-=y/this.zoom;return;}const a=uniso({x:x/this.zoom,y:y/this.zoom}),angle=this.yaw-Math.PI/4,b=iso({x:a.x*Math.cos(angle)+a.y*Math.sin(angle),y:-a.x*Math.sin(angle)+a.y*Math.cos(angle)});this.camera.x-=b.x;this.camera.y-=b.y;}
 private screenPoint(e:PointerEvent|WheelEvent):Position{const r=this.app.canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
 private groundHeight=(x:number,y:number)=>this.snapshot?terrainHeight(this.snapshot,x,y):0;
 screenToWorld(p:Position):Position{this.configureCamera();return this.view.ground(p,this.snapshot?.elevation?this.groundHeight:undefined);}
 worldToScreen(p:Position):Position{this.configureCamera();return this.view.project(p,this.groundHeight(p.x,p.y));}
 viewport():Position[]{this.configureCamera();return this.view.groundFootprint(this.snapshot?.elevation?this.groundHeight:undefined);}
 private hit(p:Position,coarse=false):Entity|undefined{if(!this.snapshot||!this.ready)return;this.configureCamera();this.ray.setFromCamera(new Vector2(p.x/this.app.screen.width*2-1,1-p.y/this.app.screen.height*2),this.view.camera);
  const limitAt=(point:Position)=>{if(!this.snapshot?.elevation)return Infinity;const hit=this.view.ground(point,this.groundHeight),v=new Vector3(hit.x,this.groundHeight(hit.x,hit.y),hit.y);return this.ray.ray.origin.distanceTo(v)+.08;};
  const limit=limitAt(p),id=this.batches.pick(this.ray,limit),exact=this.snapshot.entities.find(e=>e.id===id&&!e.ghost);if(exact)return exact;
  // Open courtyards and gaps between wall posts still belong to the building.
  const building=this.snapshot.entities.find(e=>{if(e.kind!=='building'||e.ghost||e.hp<=0)return false;const q=this.ray.ray.intersectBox(new Box3(new Vector3(e.x,this.groundHeight(e.x,e.y),e.y),new Vector3(e.x+BUILDINGS[e.type as BuildingType].size,this.groundHeight(e.x,e.y)+.65,e.y+BUILDINGS[e.type as BuildingType].size)),new Vector3());return q&&this.ray.ray.origin.distanceTo(q)<=limit;});if(building)return building;
  // A shoal is mostly open water, so its whole ring answers to the pointer.
  // On touch an enemy has the same finger-sized reach as a tree; own units stay exact so nearby ground can be tapped.
  let nearest:Entity|undefined,best=Infinity;for(const e of this.snapshot.entities){const enemy=coarse&&e.kind==='unit'&&!e.ghost&&e.hp>0&&!allied(this.snapshot,e.owner,this.snapshot.playerId);if(!enemy&&(e.kind!=='resource'||e.ghost||e.amount<=0||!coarse&&!isFish(e)))continue;const reach=enemy?22:isFish(e)?Math.max(16,34*this.zoom):16;const height=this.groundHeight(e.x,e.y)+(enemy?.95+flightHeight(e):e.type==='wood'?1.5:isAnimal(e)?.7:.45),point=this.view.project(e,height),distance=(point.x-p.x)**2+(point.y-p.y)**2;if(distance<best&&distance<reach*reach){const origin=new Vector3();this.view.camera.getWorldPosition(origin);const surface=this.view.ground(point,this.groundHeight),surfaceDistance=origin.distanceTo(new Vector3(surface.x,this.groundHeight(surface.x,surface.y),surface.y));if(this.snapshot.elevation&&origin.distanceTo(new Vector3(e.x,height,e.y))>surfaceDistance+.08)continue;best=distance;nearest=e;}}return nearest;}
 private down=(e:PointerEvent)=>{if(!this.interactive)return;const p=this.screenPoint(e);this.pointers.set(e.pointerId,p);this.app.canvas.setPointerCapture(e.pointerId);
  if(this.pointers.size===2){this.clearHold();const a=[...this.pointers.values()];this.initialPinch=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);this.initialZoom=this.zoom;this.initialAngle=Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x);this.initialYaw=this.yaw;this.drag=undefined;return;}
  this.drag={point:p,last:p,id:e.pointerId,button:e.button,touch:e.pointerType!=='mouse',hit:this.hit(p,e.pointerType!=='mouse'),shift:e.shiftKey,moved:false,pan:e.button===1||e.pointerType!=='mouse',rotate:e.button===0&&e.ctrlKey&&e.pointerType==='mouse'};
  this.clearHold();if(this.drag.touch){const drag=this.drag;this.holdTimer=setTimeout(()=>{if(this.drag===drag&&!drag.moved&&this.pointers.size===1){drag.pan=false;drag.held=true;}},450);}
 };
 private move=(e:PointerEvent)=>{const p=this.screenPoint(e);this.pointer=p;if(this.pointers.has(e.pointerId))this.pointers.set(e.pointerId,p);
  if(this.pointers.size===2){const a=[...this.pointers.values()];this.zoom=Math.max(.4,Math.min(3.6,this.initialZoom*Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)/Math.max(1,this.initialPinch)));const angle=Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x);this.yaw=this.initialYaw+Math.atan2(Math.sin(angle-this.initialAngle),Math.cos(angle-this.initialAngle));return;}
  const d=this.drag;if(!d||d.id!==e.pointerId)return;const delta=Math.hypot(p.x-d.point.x,p.y-d.point.y);if(delta>8){d.moved=true;this.clearHold();}if(d.moved&&d.rotate)this.yaw+=(p.x-d.last.x)*.008;if(d.moved&&d.pan){this.panScreen(p.x-d.last.x,p.y-d.last.y);}d.last=p;
 };
 private up=(e:PointerEvent)=>{this.clearHold();const p=this.screenPoint(e),d=this.drag;this.pointers.delete(e.pointerId);if(this.pointers.size>0){this.drag=undefined;return;}this.drag=undefined;if(!d)return;
  if(d.moved){if(!d.pan&&!d.rotate&&d.button===0&&this.snapshot){const ids=this.snapshot.entities.filter(v=>v.owner===this.snapshot!.playerId&&v.kind==='unit').filter(v=>{const q=this.worldToScreen(v);return q.x>=Math.min(d.point.x,p.x)&&q.x<=Math.max(d.point.x,p.x)&&q.y>=Math.min(d.point.y,p.y)&&q.y<=Math.max(d.point.y,p.y);}).map(v=>v.id);this.hooks.select(ids,d.shift);}return;}
  if(d.held||d.rotate||d.pan&&!d.touch)return;
  const world=this.screenToWorld(p),target=this.hit(p,d.touch);
  if(d.button===2||this.mode||this.placement){this.hooks.action(world,target);return;}
  const selected=this.snapshot?.entities.filter(v=>this.selection.includes(v.id)&&v.owner===this.snapshot!.playerId&&v.kind==='unit')??[];
  if(!d.shift&&target?.kind==='building'&&target.owner===this.snapshot?.playerId&&target.hp>0&&target.progress<1&&selected.some(v=>v.type==='villager')){this.hooks.action(world,target);return;}
  if(d.touch&&selected.length&&(!target||target.owner!==this.snapshot?.playerId||target.type==='farm')){const workers=selected.some(v=>v.type==='villager'),army=selected.some(v=>v.type!=='villager');const taskTarget=target&&(target.kind==='resource'||target.type==='farm')&&!selected.some(v=>canHarvest(v,target))||target&&target.owner>=0&&target.owner!==this.snapshot?.playerId&&!army?undefined:target;this.hooks.action(world,taskTarget);return;}
  if(target)this.hooks.select([target.id],d.shift||d.touch&&this.selection.includes(target.id));else this.hooks.select([],false);
 };
 private cancelPointer=(e:PointerEvent)=>{this.clearHold();this.pointers.delete(e.pointerId);this.drag=undefined;};
 private context=(e:Event)=>e.preventDefault();
 private wheel=(e:WheelEvent)=>{if(!this.interactive)return;e.preventDefault();const p=this.screenPoint(e),before=this.screenToWorld(p);this.zoom=Math.max(.4,Math.min(3.6,this.zoom*Math.exp(-e.deltaY*.001)));const after=this.screenToWorld(p),a=iso(before),b=iso(after);this.camera.x+=a.x-b.x;this.camera.y+=a.y-b.y;};
 private keydown=(e:KeyboardEvent)=>{if(e.defaultPrevented||e.target instanceof HTMLElement&&e.target.closest('button,input,select,textarea,summary,[role=tab],[contenteditable=true]')||e.ctrlKey||e.metaKey)return;if(!e.repeat&&e.code==='KeyQ')this.rotate(-Math.PI/8);if(!e.repeat&&e.code==='KeyE')this.rotate(Math.PI/8);this.keys.add(e.code);if(e.code.startsWith('Arrow'))e.preventDefault();};
 private keyup=(e:KeyboardEvent)=>this.keys.delete(e.code);
 private blur=()=>{this.clearHold();this.keys.clear();this.drag=undefined;this.pointers.clear();};

 // The menu vista is mostly static. Keep its ambience at film cadence so
 // background lobby views leave CPU/GPU time for input and other commanders.
 private loop=()=>{
  if(this.destroyed)return;
  if(!this.suspended){if(this.interactive)this.draw();else{const now=performance.now(),interval=1000/24,elapsed=now-this.previewFrameAt;if(elapsed>=interval){this.previewFrameAt=now-elapsed%interval;this.draw();}}}
  this.raf=requestAnimationFrame(this.loop);
 };
 /** Cosmetic clutter beside known, finished tribal buildings. It never touches
  * another footprint, a crossing or rough ground, and never blocks a unit. */
 private streetSites(s:Snapshot){
  const taken=new Set<number>(),out:typeof this.street=[];
  for(const e of s.entities)if(e.kind==='building'){const n=BUILDINGS[e.type as BuildingType].size;for(let y=0;y<n;y++)for(let x=0;x<n;x++)taken.add((e.y+y)*s.size+e.x+x);}
  for(const e of s.entities){
   const tribe=s.players[e.owner]?.faction;
   if(e.kind!=='building'||!isTribe(tribe)||e.progress<1||e.hp<=0||['wall','palisade','gate','farm','dock'].includes(e.type))continue;
   for(const p of propSites(e.id,e.x,e.y,BUILDINGS[e.type as BuildingType].size)){
    const tile=Math.floor(p.y)*s.size+Math.floor(p.x);
    if(p.x<1||p.y<1||p.x>=s.size-1||p.y>=s.size-1||taken.has(tile)||!isBuildableTerrain(s.terrain[tile])||s.terrain[tile]===TERRAIN.woodland)continue;
    out.push({...p,tribe});
   }
  }
  return out;
 }
 private indicator(p:Position,height:number,width:number,value:number,enemy=false,ring=false):void{
  const add=(geometry:PlaneGeometry|RingGeometry,material:MeshBasicMaterial)=>{let mesh=this.indicatorPool[this.indicatorCount];if(!mesh){mesh=new Mesh(geometry,material);mesh.renderOrder=10;this.indicatorPool.push(mesh);this.indicators.add(mesh);}mesh.geometry=geometry;mesh.material=material;mesh.visible=true;this.indicatorCount++;return mesh;};
  if(ring){const m=add(this.ring,this.selectionMaterials[enemy?1:0]);m.position.set(p.x,this.groundHeight(p.x,p.y)+.035,p.y);m.rotation.set(-Math.PI/2,0,0);m.scale.set(width,width,width);return;}
  const back=add(this.bar,this.barMaterials[0]);back.position.set(p.x,this.groundHeight(p.x,p.y)+height,p.y);back.quaternion.copy(this.view.camera.quaternion);back.scale.set(width,.075,1);
  const front=add(this.bar,this.barMaterials[enemy?2:1]),fraction=Math.max(0,Math.min(1,value));front.position.copy(back.position);front.quaternion.copy(back.quaternion);front.translateX((fraction-1)*width/2);front.scale.set(width*fraction,.058,1);front.renderOrder=11;
 }
 private draw():void{
  if(!this.snapshot||!this.renderer)return;const s=this.snapshot,now=performance.now(),dt=Math.min(.05,(now-this.lastTime)/1000);this.frameTimes.push(now-this.lastTime);if(this.frameTimes.length>120)this.frameTimes.shift();this.lastTime=now;
  if(this.interactive){const speed=600*dt;this.panScreen((this.keys.has('ArrowLeft')?speed:0)-(this.keys.has('ArrowRight')?speed:0),(this.keys.has('ArrowUp')?speed:0)-(this.keys.has('ArrowDown')?speed:0));}
  const focus=uniso(this.camera);focus.x=Math.max(0,Math.min(s.size,focus.x));focus.y=Math.max(0,Math.min(s.size,focus.y));this.camera=iso(focus);this.configureCamera();
  const worldTick=this.interactive?s.tick+(s.paused||s.winner!==null?0:Math.min(4,(now-this.snapshotAt)/50)):s.tick+(now-this.createdAt)*.12,env=environmentAt(worldTick,s.config.seed);this.atmosphere?.update(env,focus,worldTick,this.yaw);
  this.models.updateLighting(env.daylight);this.medieval?.updateLighting(env.daylight);this.groundCover?.update(s,focus,this.settlement);const landscapeKey=`${Math.floor(focus.x)}:${Math.floor(focus.y)}`;if(this.landscape&&(this.landscapeSnapshot!==s||this.landscapeFocusKey!==landscapeKey)){this.landscape.update(s,focus,this.settlement);this.app.canvas.dataset.landscapeDetails=JSON.stringify(this.landscape.metrics());this.landscapeSnapshot=s;this.landscapeFocusKey=landscapeKey;}this.rivers?.animate(worldTick,env.daylight,env.rain);
  if(this.ambient){this.ambient.intensity=1.6+env.daylight*.4;this.ambient.color.setHex(env.daylight<.12?0x9bb4d7:0xd4e2f1);}
  if(this.sun){const angle=(env.hour-6)/24*Math.PI*2;this.sun.position.set(focus.x+Math.cos(angle)*32,Math.max(12,Math.abs(Math.sin(angle))*38),focus.y+14);this.sun.target.position.set(focus.x,0,focus.y);this.sun.intensity=(.5*(1-env.daylight)+env.daylight*2.98)*(1-env.cloud*.6);this.sun.color.setHex(env.daylight<.12?0x91a9da:env.daylight<.45?0xffc58d:0xfff2dc);}
  if(this.terrain)this.terrain.material.roughness=1-env.rain*.34;
  const gateUnits=this.gateUnits,crowd=this.crowd;
  this.batches.setActorShadows(!crowd);
  if(this.rallyMarker){const producer=s.entities.find(e=>this.selection.includes(e.id)),show=producer?.owner===s.playerId&&producer.kind==='building'&&producer.rally&&producer.hp>0;this.rallyMarker.visible=!!show;if(show&&producer?.rally){this.rallyMarker.position.set(producer.rally.point.x,this.groundHeight(producer.rally.point.x,producer.rally.point.y),producer.rally.point.y);this.rallyMarker.rotation.y=this.yaw;}}
  this.batches.begin();this.battleEffects?.begin(worldTick);this.tribalEffects?.begin(worldTick);this.indicatorCount=0;const selected=new Set(this.selection),entities=this.entityIndex;
  for(const e of s.entities){if(e.garrisoned!==undefined||e.kind==='resource'&&e.amount<=0)continue;const n=e.kind==='building'?BUILDINGS[e.type as BuildingType].size:0,point={x:e.x+n*.5,y:e.y+n*.5};const projected=this.view.project(point,this.groundHeight(point.x,point.y));if(projected.x< -180||projected.x>this.app.screen.width+180||projected.y< -100||projected.y>this.app.screen.height+230)continue;
   let pose=this.poses.get(e.id);if(!pose){pose={...point,heading:0,seenAt:now};this.poses.set(e.id,pose);}if(now-pose.seenAt>500){pose.x=point.x;pose.y=point.y;}pose.seenAt=now;const distance=Math.hypot(point.x-pose.x,point.y-pose.y),moving=(e.kind==='unit'||isAnimal(e))&&distance>.015;const factor=1-Math.exp(-dt*12);const order=e.visualWork??e.order,target=order.target!==undefined?entities.get(order.target):undefined,facing=!moving&&(e.attackFx&&s.tick-e.attackFx.tick<8?e.attackFx:target&&!target.ghost&&['gather','build','repair','attack'].includes(order.kind)?{x:target.x+(target.kind==='building'?BUILDINGS[target.type as BuildingType].size/2:0),y:target.y+(target.kind==='building'?BUILDINGS[target.type as BuildingType].size/2:0)}:undefined);if(moving||facing){const dx=facing?facing.x-pose.x:point.x-pose.x,dy=facing?facing.y-pose.y:point.y-pose.y;if(Math.hypot(dx,dy)>.02)pose.heading=turnToward(pose.heading,Math.atan2(dx,dy),dt);}pose.x+=(point.x-pose.x)*factor;pose.y+=(point.y-pose.y)*factor;
   const pierYaw=e.type==='dock'?dockYaw(s.terrain,s.size,e.x,e.y,n):0,reach=e.type==='dock'?.85:0;this.root.position.set(pose.x+Math.sin(pierYaw)*reach,this.groundHeight(pose.x,pose.y)+flightHeight(e),pose.y+Math.cos(pierYaw)*reach);this.root.rotation.set(0,isAnimal(e)?pose.heading-Math.PI/2:e.kind==='unit'?pose.heading:e.type==='wood'?e.id*2.399:e.type==='dock'?pierYaw:this.wallYaws.get(e.id)?.yaw??0,0);const scale=e.hp<=0?.12:e.kind==='building'?Math.max(.08,e.progress):1;const variation=e.type==='wood'?.85+(e.id*13%17)/40:1;const actorScale=e.type==='zombie'||isShip(e.type)?1:e.kind==='unit'&&!['ram','trebuchet','warElephant','cannon','danduMonara'].includes(e.type)?(['cavalry','heavyCavalry','scout'].includes(e.type)?.88:.82):1;this.root.scale.set(variation*actorScale,scale*variation*actorScale,variation*actorScale);this.root.updateMatrix();const work=e.kind==='unit'&&['gather','build','repair'].includes(e.order.kind),attacking=!!e.attackFx&&s.tick-e.attackFx.tick<8;
   const gateOpen=gateUnits.get(e.id)??false;
   const faction=s.players[e.owner]?.faction,tribe=isTribe(faction)?faction:false; const animationTime=this.interactive?worldTick/20:(now-this.createdAt)/1000;
   const weapon=tribe&&e.kind==='unit'&&!e.ghost&&soldierWeapon(e.type,tribe);
   const civilian=tribe&&e.type==='villager'&&!e.ghost;
   if(weapon||civilian)advanceStride(pose,distance*factor,worldTick);
   const worker=civilian&&tribe&&!attacking?workerPose(e,tribe,pose,target,worldTick,moving):undefined;
   if(worker){
    poseWorker(this.root,worker);
    if(worker.job&&worker.phase>=.5&&worker.phase<.81&&!crowd)this.tribalEffects?.work(worker,this.root.position,pose.heading);
    if(this.interactive)workerSound(worker,projected.x/this.app.screen.width,projected.y/this.app.screen.height,this.zoom,this.hooks.unitSound);
   }
   const soldier=weapon&&tribe?soldierPose(e,tribe,weapon,s.players[e.owner],worldTick,pose):undefined;
   if(soldier){
    if(this.interactive&&this.hooks.unitSound)soldierCues(pose,soldier,e.id,worldTick,projected.x/this.app.screen.width,projected.y/this.app.screen.height,this.zoom,this.hooks.unitSound);
    if(e.attackFx&&soldier.age<22)this.tribalEffects?.soldier(soldier,e,this.root.position,this.groundHeight(e.attackFx.x,e.attackFx.y));
    poseSoldier(this.root,soldier);
   }
   const actorPose={time:animationTime,moving,working:worker?!!worker.job:work,job:worker?.job,unarmed:!!worker,attacking:soldier?.attacking??attacking,
    phase:worker&&(worker.job||moving)?worker.phase:soldier&&(soldier.attacking||moving)?soldier.phase:undefined,detail:crowd||this.zoom<.7?'crowd' as const:'full' as const};
   const figure=tribe?this.figures.get(e,tribe,actorPose):undefined;
   const parts=figure??this.fleet.get(e,s.players[e.owner]?.faction)??(e.type==='wood'&&isTribe(s.players[0]?.faction)?this.tropics.tree(speciesAt(s.config.mapType??'lowlands',e.x,e.y)):e.type==='zombie'?this.models.mara.get(e.maxHp>200):this.medieval?.get(e,e.visualAge??s.players[e.owner]?.age??1,this.wallYaws.get(e.id),!!tribe,tribe)??this.lanka?.get(e,s.players[e.owner]?.faction,actorPose)??this.historical?.get(e,actorPose)??this.imported?.get(e,actorPose)??this.historicalNature?.get(e)??this.scenery?.get(e,e.visualAge??s.players[e.owner]?.age??1,e.id)??this.models.get(e.type,e.owner,e.type==='wood'?e.id%4:0));
   const special=specialty(e.type);
   if(special&&!e.ghost){
    advanceStride(pose,distance*factor,worldTick);
    if(this.interactive&&this.hooks.unitSound)unitCues(pose,special.unit,e.id,worldTick,pose.travel??0,e.attackFx?.tick,
     projected.x/this.app.screen.width,projected.y/this.app.screen.height,this.zoom,this.hooks.unitSound);
    this.tribalMotion.draw(this.batches,this.models.tribal.get(special.unit,e.owner,true),this.root.matrix,special.unit,e.id,worldTick,pose,e.attackFx?.tick);
    if(e.attackFx&&worldTick-e.attackFx.tick<20)this.tribalEffects?.add(special.unit,e,this.root.position,this.groundHeight(e.attackFx.x,e.attackFx.y));
   }
   else if(afloat(e))this.fleet.draw(this.batches,this.root,e,s.players[e.owner]?.faction,{tick:worldTick,moving:moving&&distance>.03,hit:e.attackFx?.tick});
   else if(e.type==='zombie')this.models.mara.draw(this.batches,this.root.matrix,e.maxHp>200,e.id,worldTick,moving,e.attackFx?.tick);
   else for(const part of figure??this.costumes.dress(e,s.players[e.owner]?.faction,parts))this.batches.add(part,part.articulation==='maul'&&soldier?.attacking?this.maulSwing.apply(this.root.matrix,part.position,soldier):this.root.matrix,e.ghost?0x697466:e.hp<=0?0x615949:0xffffff,animationTime*12+e.id,moving?1:0,work,attacking,gateOpen,e.ghost?0:e.id);
   if(worker?.load&&this.imported?.status==='ready'){
    for(const part of this.imported.tools.carry(worker.load,tribe==='giants'))this.batches.add(part,this.root.matrix,0xffffff,0,0,false,false,false,e.id);
   }
   const adornments=tribe?undefined:this.lankaCities?.get(e,s.players[e.owner]?.faction,e.visualAge??s.players[e.owner]?.age??1);if(adornments)for(const part of adornments)this.batches.add(part,this.root.matrix,e.ghost?0x697466:0xffffff,animationTime*12+e.id,0,false,false,false,e.ghost?0:e.id);
   const height=isShip(e.type)?SHIP_HEIGHT[e.type]:e.type==='zombie'?(e.maxHp>200?2.56:2.27):e.kind==='building'?(e.type==='fortress'?4.4:3.6):e.type==='warElephant'?3.82:e.type==='cannon'?1.1:e.type==='champion'&&['giants','ravana'].includes(s.players[e.owner]?.faction??'')?2.9:['cavalry','heavyCavalry','scout'].includes(e.type)?(tribe==='giants'?2.84:2.42):s.players[e.owner]?.faction==='giants'?2.3:1.95;
   if(selected.has(e.id)){this.indicator(pose,.04,n?n*.65:isShip(e.type)?(e.type==='fishingBoat'?.8:1.15):.34,1,!allied(s,e.owner,s.playerId),true);this.indicator(pose,height+flightHeight(e),n?1.65:.85,e.hp/e.maxHp,!allied(s,e.owner,s.playerId));}
   else if(!e.ghost&&e.hp>0&&e.hp<e.maxHp*.99)this.indicator(pose,height+flightHeight(e),n?1.65:.85,e.hp/e.maxHp,!allied(s,e.owner,s.playerId));
   if(e.kind==='building'&&e.progress<1&&e.hp>0)this.indicator(pose,height,1.3,e.progress);
   if(e.occupation)this.indicator(pose,1.3,2,e.occupation.progress/30,true);
   if(!e.ghost&&!soldier)this.battleEffects?.add(e,pose,(isShip(e.type)?1.1:e.type==='musketeer'||e.type==='rifleman'?1.31*actorScale:e.type==='cannon'?.88:e.type==='danduMonara'?flightHeight(e)+.5:height)+this.groundHeight(pose.x,pose.y),e.attackFx?this.groundHeight(e.attackFx.x,e.attackFx.y)+(e.attackFx.height??0):0);
  }
  for(const item of this.street){
   const fog=s.fog[Math.floor(item.y)*s.size+Math.floor(item.x)];if(!fog)continue;
   const height=this.groundHeight(item.x,item.y),p=this.view.project(item,height);if(p.x<-60||p.x>this.app.screen.width+60||p.y<-60||p.y>this.app.screen.height+90)continue;
   this.root.position.set(item.x,height,item.y);this.root.rotation.set(0,item.yaw,0);this.root.scale.setScalar(.92);this.root.updateMatrix();
   for(const part of this.townProps.get(item.kind,item.tribe))this.batches.add(part,this.root.matrix,fog===2?0xffffff:0x697466,0,0,false,false,false,0);
  }
  for(const item of this.fixedScenery){
   const fog=s.fog[item.tile];if(!fog)continue;
   const height=this.groundHeight(item.x,item.y),p=this.view.project(item,height);if(p.x<-220||p.x>this.app.screen.width+220||p.y<-160||p.y>this.app.screen.height+260)continue;
   this.root.position.set(item.x,height-(item.kind==='boulder'?.12:0),item.y);this.root.rotation.set(0,item.yaw,0);this.root.scale.setScalar(item.scale);this.root.updateMatrix();
   for(const part of item.kind==='ruin'?this.tropics.ruin(item.variant):this.tropics.boulder(item.variant))this.batches.add(part,this.root.matrix,fog===2?0xffffff:0x697466,0,0,false,false,false,0);
  }
  for(const [id,pose] of this.fallenMara){
   const f=Math.max(0,(worldTick-pose.tick)/17);
   if(f>=1||s.fog[Math.floor(pose.y)*s.size+Math.floor(pose.x)]!==2){this.fallenMara.delete(id);continue;}
   this.root.position.set(pose.x,this.groundHeight(pose.x,pose.y)-f*f*.36,pose.y);
   this.root.rotation.set(.38*f,pose.heading,pose.siege?0:.49*f);
   this.root.scale.set(1,1-.86*f,1);this.root.updateMatrix();
   this.models.mara.draw(this.batches,this.root.matrix,pose.siege,id,worldTick,false,undefined,Math.max(.001,f));
  }
  this.batches.end();this.battleEffects?.end();this.tribalEffects?.end();
  if(this.mode==='wallLine'&&this.wallPlan){
   const tiles=this.wallPlan.preview?.tiles??[{...this.wallPlan.start,valid:scoutedFootprint(s,this.wallPlan.start.x,this.wallPlan.start.y,1),reused:false}];
   for(const tile of tiles){const valid=tile.valid&&!this.wallPlan.preview?.error;this.indicator({x:tile.x+.5,y:tile.y+.5},.04,.48,1,!valid,true);}
  }
  this.preview.visible=false;if(this.mode!=='wallLine'&&this.placement&&this.pointer){const p=this.screenToWorld(this.pointer),x=Math.floor(p.x),y=Math.floor(p.y),n=BUILDINGS[this.placement].size;const valid=scoutedFootprint(s,x,y,n)&&buildableSite(this.placement,s.terrain,s.size,x,y,n,s.elevation)&&!s.entities.some(e=>e.id!==this.movingBuilding&&(e.kind==='building'&&x<e.x+BUILDINGS[e.type as BuildingType].size&&x+n>e.x&&y<e.y+BUILDINGS[e.type as BuildingType].size&&y+n>e.y||e.kind==='resource'&&e.amount>0&&e.x>=x&&e.x<x+n&&e.y>=y&&e.y<y+n||this.movingBuilding!==undefined&&e.kind==='unit'&&e.hp>0&&e.garrisoned===undefined&&e.x>=x&&e.x<x+n&&e.y>=y&&e.y<y+n));this.preview.visible=true;this.preview.position.set(x+n/2,this.groundHeight(x+n/2,y+n/2)+.07,y+n/2);this.preview.scale.set(n,1,n);this.preview.material.color.setHex(valid?0xb8d491:0xe48872);}
  for(let i=this.indicatorCount;i<this.indicatorPool.length;i++)this.indicatorPool[i].visible=false;
  const drag=this.drag;if(this.selectionBox){const box=this.selectionBox,show=!!drag?.moved&&!drag.pan&&drag.button===0;box.style.display=show?'block':'none';if(show&&drag){box.style.left=Math.min(drag.point.x,drag.last.x)+'px';box.style.top=Math.min(drag.point.y,drag.last.y)+'px';box.style.width=Math.abs(drag.point.x-drag.last.x)+'px';box.style.height=Math.abs(drag.point.y-drag.last.y)+'px';}}
  // Sustained load lowers optional rendering costs; simulation timing stays authoritative.
  const frame=this.frameTimes[this.frameTimes.length-1];if(frame<150){this.frameAverage=this.frameAverage*.97+frame*.03;this.qualityFrames++;}
  if(this.interactive&&this.qualityFrames>90){this.qualityFrames=0;if(this.frameAverage>19&&this.pixelRatio>.75){this.pixelRatio=Math.max(.75,this.pixelRatio-.15);this.renderer.setPixelRatio(this.pixelRatio);}if(this.frameAverage>32&&this.renderer.shadowMap.enabled){this.renderer.shadowMap.enabled=false;}}
  // Resizing clears the drawing buffer; always present after quality changes.
  this.renderer.render(this.scene,this.view.camera);
 }
 metrics():{fps:number;renderer:string}{return{fps:1000/(this.frameTimes.reduce((a,b)=>a+b,0)/Math.max(1,this.frameTimes.length)),renderer:'3D WebGL'};}
 destroy():void{this.clearHold();this.destroyed=true;cancelAnimationFrame(this.raf);this.resize?.disconnect();window.removeEventListener('keydown',this.keydown);window.removeEventListener('keyup',this.keyup);window.removeEventListener('blur',this.blur);this.atmosphere?.dispose();this.batches.dispose();this.imported?.dispose();this.scenery?.dispose();this.lanka?.dispose();this.lankaCities?.dispose();this.historical?.dispose();this.historicalNature?.dispose();this.medieval?.dispose();this.rivers?.dispose();this.battleEffects?.dispose();this.tribalEffects?.dispose();this.groundCover?.dispose();this.landscape?.dispose();this.ground?.dispose();this.tropics.dispose();this.townProps.dispose();this.fleet.dispose();this.models.dispose();this.figures.dispose();this.costumes.dispose();this.terrain?.geometry.dispose();this.texture?.dispose();this.ring.dispose();this.bar.dispose();for(const m of [...this.barMaterials,...this.selectionMaterials])m.dispose();this.rallyMarker?.traverse(node=>{if(node instanceof Mesh){node.geometry.dispose();(node.material as MeshBasicMaterial).dispose();}});this.preview.geometry.dispose();this.preview.material.dispose();this.sun?.shadow.dispose();this.renderer?.dispose();this.renderer?.forceContextLoss();this.app.canvas?.remove();this.selectionBox?.remove();this.assetStatus?.remove();this.poses.clear();this.ready=false;}
}
