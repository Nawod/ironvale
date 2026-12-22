import type {Position} from '../sim/types';
/** The chart is a diamond with the same bearing as the default camera: moving
 * right on screen moves right on the chart. `width` is its bounding square. */
export function toChart(p:Position,size:number,width:number):Position{
 return {x:width/2+(p.x-p.y)/size*width/2,y:(p.x+p.y)/size*width/2};
}
/** The nearest map position to a point in the bounding square. */
export function fromChart(p:Position,size:number,width:number):Position{
 const across=(p.x-width/2)/(width/2)*size,down=p.y/(width/2)*size,clamp=(v:number)=>Math.max(0,Math.min(size,v));
 return {x:clamp((across+down)/2),y:clamp((down-across)/2)};
}
