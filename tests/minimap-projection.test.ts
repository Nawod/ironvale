import {expect,it} from 'vitest';
import {fromChart,toChart} from '../src/render/minimap-projection';
import {RTSCamera} from '../src/render/camera3d';
it('draws the map corners as a diamond inside its square',()=>{
 expect(toChart({x:0,y:0},160,200)).toEqual({x:100,y:0});expect(toChart({x:160,y:0},160,200)).toEqual({x:200,y:100});
 expect(toChart({x:160,y:160},160,200)).toEqual({x:100,y:200});expect(toChart({x:0,y:160},160,200)).toEqual({x:0,y:100});
});
it('turns a click back into the same place and keeps corner clicks on the map',()=>{
 for(const p of [{x:20,y:140},{x:80,y:80},{x:3,y:9}]){const c=fromChart(toChart(p,160,216),160,216);expect(c.x).toBeCloseTo(p.x);expect(c.y).toBeCloseTo(p.y);}
 for(const c of [{x:0,y:0},{x:216,y:216},{x:0,y:216}]){const p=fromChart(c,160,216);for(const v of [p.x,p.y]){expect(v).toBeGreaterThanOrEqual(0);expect(v).toBeLessThanOrEqual(160);}}
});
it('shares its bearing with the default camera',()=>{
 const camera=new RTSCamera();camera.configure({width:1000,height:800,focus:{x:80,y:80},zoom:1,yaw:Math.PI/4,origin:.42});
 const o=camera.project({x:80,y:80}),chart=toChart({x:80,y:80},160,200);
 for(const p of [{x:90,y:70},{x:90,y:90},{x:70,y:84}]){const a=camera.project(p),b=toChart(p,160,200);expect(Math.sign(Math.round(a.x-o.x))).toBe(Math.sign(Math.round(b.x-chart.x)));expect(Math.sign(Math.round(a.y-o.y))).toBe(Math.sign(Math.round(b.y-chart.y)));}
});
