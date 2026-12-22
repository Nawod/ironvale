import {useEffect,useRef} from 'react';
import type {Position,Snapshot} from '../sim/types';
import {harvestedResource} from '../sim/nature';
import {COLORS} from '../sim/definitions';
import {TERRAIN} from '../sim/terrain';
import {clipMapViewport} from '../render/minimap-viewport';
import {fromChart,toChart} from '../render/minimap-projection';
const WIDTH=320;

export function Minimap({snapshot:s,center,viewport}:{snapshot:Snapshot;center:(p:Position)=>void;viewport?:()=>readonly Position[]|undefined}){
 const ref=useRef<HTMLCanvasElement>(null),background=useRef<HTMLCanvasElement|undefined>(undefined),latest=useRef({s,viewport});latest.current={s,viewport};
 useEffect(()=>{
  if(!background.current)background.current=document.createElement('canvas');const tile=background.current;tile.width=tile.height=160;const c=tile.getContext('2d')!,n=s.size,k=160/n,image=c.createImageData(n,n);
  for(let i=0;i<s.fog.length;i++){
   const t=s.terrain[i],known=s.fog[i]>0,dim=s.fog[i]===1?.55:1,color=!known?[16,28,30]:t===TERRAIN.water?[47,110,136]:t===TERRAIN.ford?[118,156,144]:t===TERRAIN.bridge?[209,182,126]:t===TERRAIN.mountain?[153,148,135]:t===TERRAIN.sand?[214,194,146]:t===TERRAIN.road?[186,168,128]:t===TERRAIN.maraWreck?[186,58,52]:t===TERRAIN.sigiriya?[226,150,84]:t>=TERRAIN.ruin?[205,190,168]:t===TERRAIN.woodland?[76,107,57]:[137,143,92];
   image.data[i*4]=color[0]*dim;image.data[i*4+1]=color[1]*dim;image.data[i*4+2]=color[2]*dim;image.data[i*4+3]=255;
  }
  const pixels=document.createElement('canvas');pixels.width=pixels.height=n;pixels.getContext('2d')!.putImageData(image,0,0);c.imageSmoothingEnabled=false;c.drawImage(pixels,0,0,160,160);
  // A faint chart grid gives unexplored land scale without revealing terrain.
  c.strokeStyle='#c6ae7530';c.lineWidth=.5;c.beginPath();
  for(let i=20;i<160;i+=20){c.moveTo(i,0);c.lineTo(i,160);c.moveTo(0,i);c.lineTo(160,i);}
  c.stroke();
  // A compass rose under the markers, aligned to the chart axes.
  c.save();c.translate(80,80);c.strokeStyle='#eac88455';c.fillStyle='#d6af652b';
  for(const r of [12,30,34]){
   c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
  }
  for(let i=0;i<8;i++){
   const tip=i%2?-28:-42;
   c.beginPath();c.moveTo(0,tip);c.lineTo(5,-8);c.lineTo(0,-4);c.lineTo(-5,-8);c.closePath();c.stroke();
   c.beginPath();c.moveTo(0,tip);c.lineTo(5,-8);c.lineTo(0,-4);c.fill();
   c.rotate(Math.PI/4);
  }
  c.restore();
  for(const e of s.entities){
   if(e.owner>=0){const size=e.type==='capital'?5:e.kind==='building'?3:2;c.fillStyle='#161d17';c.fillRect(e.x*k+1,e.y*k+1,size,size);c.fillStyle=e.hp<=0?'#9b927b':COLORS[e.owner%COLORS.length];c.fillRect(e.x*k,e.y*k,size,size);if(e.type==='capital'){c.strokeStyle='#e7d8ae';c.lineWidth=.6;c.strokeRect(e.x*k,e.y*k,size,size);}}
   else if(e.type==='zombie'&&e.hp>0&&!e.ghost){c.fillStyle='#ff3948';c.fillRect(e.x*k,e.y*k,3,3);}
   else if(e.kind==='resource'&&e.amount>0&&['gold','stone','food'].includes(harvestedResource(e)??'')){c.fillStyle=e.type==='gold'?'#dbc16c':harvestedResource(e)==='food'?'#a6bd71':'#bdc0ab';c.fillRect(e.x*k,e.y*k,2,2);}
  }
 },[s]);
 useEffect(()=>{
  const draw=()=>{const canvas=ref.current;if(document.hidden||!canvas?.getClientRects().length)return;const c=canvas.getContext('2d');if(c&&background.current){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,WIDTH,WIDTH);c.save();c.setTransform(WIDTH/320,WIDTH/320,-WIDTH/320,WIDTH/320,WIDTH/2,0);c.drawImage(background.current,0,0);c.restore();const{ s,viewport}=latest.current,points=clipMapViewport(viewport?.()??[],s.size);canvas.dataset.cameraView=points.length?'visible':'empty';if(points.length){c.beginPath();for(const[i,p]of points.entries()){const {x,y}=toChart(p,s.size,WIDTH);if(i)c.lineTo(x,y);else c.moveTo(x,y);}c.closePath();c.strokeStyle='#1a211b';c.lineWidth=5;c.stroke();c.strokeStyle='#fff0bf';c.lineWidth=2.25;c.stroke();}}};
  draw();const timer=setInterval(draw,100);return()=>clearInterval(timer);
 },[]);
 return <button className="minimap" aria-label="Navigate the map" title="Click or tap to navigate. Enter returns to your city." onClick={e=>{
  if(e.detail===0){const cap=s.entities.find(entity=>entity.id===s.players[s.playerId].capital);center(cap?{x:cap.x+1.5,y:cap.y+1.5}:{x:s.size/2,y:s.size/2});return;}
  const r=ref.current!.getBoundingClientRect();center(fromChart({x:e.clientX-r.left,y:(e.clientY-r.top)*r.width/r.height},s.size,r.width));
 }}><canvas ref={ref} width={WIDTH} height={WIDTH}/><span>Kingdom Lanka</span><i className="minimap-north" aria-hidden="true">N</i></button>;
}
