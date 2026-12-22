import {describe,expect,it} from 'vitest';
import {Publisher} from '../server/publisher';

describe('publishing a match to its players',()=>{
 it('never queues more than one round for a server that is behind',()=>{
  let sent=0;const p=new Publisher(()=>sent++);for(let i=0;i<500;i++)p.publish();expect(sent).toBe(1);
  p.seen();expect(sent).toBe(2);p.seen();expect(sent).toBe(2);
 });
 it('sends the newest state, including the last one of a match',()=>{
  let tick=0;const got:number[]=[],p=new Publisher(()=>got.push(tick));p.publish();tick=4;p.publish();tick=8;p.publish();p.seen();expect(got).toEqual([0,8]);
 });
 it('keeps the normal pace when the server keeps up',()=>{let sent=0;const p=new Publisher(()=>sent++);for(let i=0;i<20;i++){p.publish();p.seen();}expect(sent).toBe(20);});
});
