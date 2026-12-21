import {BufferGeometry,Color,Float32BufferAttribute,Vector3} from 'three';

export type V=[number,number,number];
export const tau=Math.PI*2;
export const gold=0xe5a74c,edge=0xffdf91,brass=0xad662c,ink=0x211617,leather=0x58301e,pearl=0xffead1;
const c=new Color();
// Indexed rings. Each ring may be asymmetrical, fluted or tilted in 3D.
export class FigureMesh{
 private pos:number[]=[];private colors:number[]=[];private faces:number[]=[];
 constructor(readonly low:boolean){}
 rings(color:number,n:number,m:number,point:(i:number,j:number,a:number)=>V,wrap=true){
  const start=this.pos.length/3;
  c.setHex(color);
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   const a=i*tau/(wrap?n:n-1),v=point(i,j,a);
   this.pos.push(...v);
   const f=(.81+.19*Math.cos(a*3+.6))*(j===0?.75:1);
   this.colors.push(c.r*f,c.g*f,c.b*f);
   if(j&& (wrap||i<n-1)){
    const a=start+j*n+i,b=start+j*n+(i+1)%n;
    this.faces.push(a-n,b-n,a,b-n,b,a);
   }
  }
 }
 // Vertical cross-sections: height, lateral radius, depth, forward offset, center.
 loft(color:number,rows:[number,number,number,number?,number?][],n=12,fold=0){
  this.rings(color,this.low?Math.max(5,n>>1):n,rows.length,(_,j,a)=>{
   const [y,w,d,z=0,x=0]=rows[j],r=1+fold*Math.sin(9*a+j*.55);
   return [x+w*r*Math.sin(a),y,z+d*r*Math.cos(a)];
  });
 }
 oval(color:number,x:number,y:number,z:number,w:number,h:number,d:number,n=9){
  const m=this.low?4:Math.max(5,Math.ceil(n*.65));
  this.rings(color,this.low?5:n,m,(_,j,a)=>{
   const b=Math.PI*(j/(m-1)-.5),r=Math.cos(b);
   return [x+w*r*Math.sin(a),y+h*Math.sin(b),z+d*r*Math.cos(a)];
  });
 }
 // Parallel transported frame for horns, braids, reins and tapered limbs.
 tube(color:number,path:V[],radius:number|number[],n=7,flat=1){
  const pts=path.map(p=>new Vector3(...p)),t=new Vector3(),u=new Vector3(),v=new Vector3();
  this.rings(color,this.low?4:n,path.length,(i,j,a)=>{
   if(!i){
    t.subVectors(pts[Math.min(path.length-1,j+1)],pts[Math.max(j-1,0)]).normalize();
    if(!j)u.set(0,0,1);
    if(Math.abs(t.dot(u))>.98)u.set(1,0,0);
    v.crossVectors(t,u).normalize();u.crossVectors(v,t).normalize();
   }
   const r=typeof radius==='number'?radius:radius[j];
   const dx=r*Math.cos(a),dy=r*flat*Math.sin(a);
   return [path[j][0]+dx*u.x+dy*v.x,path[j][1]+dx*u.y+dy*v.y,path[j][2]+dx*u.z+dy*v.z];
  });
 }
 line(color:number,p:V,q:V,r:number,end=r){this.tube(color,[p,q],[r,end]);}
 leaf(color:number,p:V,q:V,r:number){
  const mid:V=[p[0]*.55+q[0]*.45,p[1]*.55+q[1]*.45,p[2]*.55+q[2]*.45+.02];
  this.tube(color,[p,mid,q],[r*.25,r,.001],6,1.45);
  if(!this.low)this.tube(edge,[p,[mid[0],mid[1],mid[2]+r],q],.003,4);
 }
 loop(color:number,x:number,y:number,z:number,r:number,w:number,h=r){
  const n=this.low?10:24;
  this.tube(color,Array.from({length:n+1},(_,i)=>[x+Math.sin(i*tau/n)*r,y+Math.cos(i*tau/n)*h,z]),w,6);
 }
 jewel(x:number,y:number,z:number,r:number,gem:number){
  this.oval(brass,x,y,z,r,r,r*.36);
  this.loop(edge,x,y,z+r*.2,r*.87,r*.105);
  this.oval(gem,x,y,z+r*.38,r*.56,r*.61,r*.22);
 }
 finish(){
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(this.pos,3));
  g.setAttribute('color',new Float32BufferAttribute(this.colors,3));
  g.setIndex(this.faces);g.computeVertexNormals();g.computeBoundingSphere();g.userData.importedActor=true;
  return g;
 }
}
