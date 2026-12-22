/** Pure seeded noise shared by every battlefield generator. */
export function seeded(seed:number):()=>number{let state=(seed>>>0)||1;return()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return (state>>>0)/4294967296;};}
export const smooth=(t:number)=>t*t*(3-2*t);
export function noise(seed:number,x:number,y:number):number{
 const ix=Math.floor(x),iy=Math.floor(y),u=smooth(x-ix),v=smooth(y-iy);
 const hash=(a:number,b:number)=>{let h=Math.imul(a^seed,374761393)^Math.imul(b,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
 const a=hash(ix,iy)*(1-u)+hash(ix+1,iy)*u,b=hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u;return a*(1-v)+b*v;
}
