import type {Difficulty} from './types';

const SECOND=20,MINUTE=1200;
/** How a computer rival spends its attention. Costs, timers and income are the
 * same for everyone; only habits differ, so a slower rival really is slower. */
export interface Pace {
 think:number;            // ticks between looks at the realm
 actions:number;          // economic orders given per look
 workers:number;          // largest workforce
 workerGap:number;        // ticks between additions to it
 buildGap:number;         // ticks between new building sites (houses excepted)
 age:[number,number];     // earliest start of each age advance
 army:number;             // largest standing army
 armyStart:number;        // first soldiers
 armyGap:number;          // ticks between additional soldiers
 firstWave:number;        // earliest planned attack
 waveGap:number;          // rest between attacks
 waveSize:number;         // soldiers in the first attack
 waveGrowth:number;       // more in each later attack
 waveTime:number;         // how long an attack is pressed
 courage:number;          // share of a wave that may fall before it turns back
 techGap:number;          // ticks between smithy upgrades
}
export const PACES:Record<Difficulty,Pace>={
 easy:{think:6*SECOND,actions:2,workers:16,workerGap:34*SECOND,buildGap:55*SECOND,age:[7*MINUTE,16*MINUTE],army:11,armyStart:3*MINUTE,armyGap:55*SECOND,firstWave:12*MINUTE,waveGap:5*MINUTE,waveSize:5,waveGrowth:1,waveTime:75*SECOND,courage:.4,techGap:7*MINUTE},
 normal:{think:3.5*SECOND,actions:3,workers:24,workerGap:20*SECOND,buildGap:32*SECOND,age:[4.5*MINUTE,10*MINUTE],army:25,armyStart:2*MINUTE,armyGap:26*SECOND,firstWave:8*MINUTE,waveGap:3.5*MINUTE,waveSize:8,waveGrowth:3,waveTime:2.5*MINUTE,courage:.55,techGap:3.5*MINUTE},
 hard:{think:2*SECOND,actions:4,workers:30,workerGap:12*SECOND,buildGap:16*SECOND,age:[3*MINUTE,7*MINUTE],army:50,armyStart:1.25*MINUTE,armyGap:12*SECOND,firstWave:5.5*MINUTE,waveGap:2*MINUTE,waveSize:11,waveGrowth:5,waveTime:5*MINUTE,courage:.7,techGap:1.5*MINUTE},
};
/** Rivals in one match keep different schedules, so they do not all arrive at once. */
export const temper=(seed:number,player:number):number=>1+(Math.abs(seed)*7+player*37)%41/100;
export const workersWanted=(pace:Pace,tick:number):number=>Math.min(pace.workers,7+Math.floor(tick/pace.workerGap));
export const armyWanted=(pace:Pace,tick:number):number=>tick<pace.armyStart?0:Math.min(pace.army,2+Math.floor((tick-pace.armyStart)/pace.armyGap));
export const waveSize=(pace:Pace,waves:number):number=>Math.min(Math.floor(pace.army*.75),pace.waveSize+waves*pace.waveGrowth);
