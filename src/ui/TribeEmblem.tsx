import type {ReactNode} from 'react';
import type {TribeId} from '../sim/types';

const I='#f6e8c9',S='#1c110d',T='#e5a92c',R='#b8321f';
const at=(n:number,r:number,turn=0)=>Array.from({length:n},(_,i)=>{const a=(i+turn)/n*Math.PI*2-Math.PI/2;return[Math.cos(a)*r,Math.sin(a)*r] as const;});
/** Each figure is painted flat, in the manner of a temple wall. */
const FIGURES:Record<TribeId,{field:string;art:ReactNode}>={
 yakka:{field:'#17605a',art:<>
  <path d="M-15 -9Q-17 -21 -9 -17Q-8 -25 0 -23Q8 -25 9 -17Q17 -21 15 -9Z" fill={R}/>
  <path d="M-14 -9H14Q18 4 10 14Q5 19 0 19T-10 14Q-18 4 -14 -9Z" fill={T}/>
  <path d="M-13 -8Q-6 -11 -2 -5M13 -8Q6 -11 2 -5" stroke={S} strokeWidth="2.6" fill="none"/>
  <circle cx="-7" r="5" fill={I}/><circle cx="7" r="5" fill={I}/><circle cx="-6.4" cy=".6" r="2.3" fill={S}/><circle cx="6.4" cy=".6" r="2.3" fill={S}/>
  <path d="M-3 6Q0 2 3 6L0 8Z" fill={R}/><path d="M-9 10H9Q6 16 0 16T-9 10Z" fill={S}/><path d="M-8 10L-6.500 16.500 -4 10ZM8 10L6.500 16.500 4 10Z" fill={I}/><path d="M-3.500 10H3.500V12.300H-3.500Z" fill={I}/>
 </>},
 raksha:{field:'#8f2418',art:<>
  {at(11,16,0).filter(([,y])=>y<9).map(([x,y],i)=><g key={i}><path d={`M0 6L${x} ${y}`} stroke={T} strokeWidth="1.8"/><circle cx={x} cy={y} r="4.300" fill={T}/><circle cx={x} cy={y} r="2.400" fill="#1d5d78"/><circle cx={x} cy={y} r="1" fill={I}/></g>)}
  <path d="M-3 18Q-9 9 -3 1Q0 -3 -1 -8Q0 -13 4 -11L8 -8 3.500 -7.500Q5 -1 6 5Q7 14 2 18Z" fill={I}/><circle cx="2.200" cy="-9" r="1" fill={S}/><path d="M0 -12L-2 -16M1.500 -12.500L1.500 -17" stroke={I} strokeWidth="1.300"/>
 </>},
 naga:{field:'#2f5a35',art:<>
  <path d="M0 -20Q17 -17 15 -3Q13 6 5 9Q14 12 11 17Q7 21 -8 19Q-15 17 -11 12Q-8 9 0 11Q-3 8 -8 6Q-14 3 -15 -3Q-17 -17 0 -20Z" fill={I}/>
  <path d="M0 -14Q11 -12 9.500 -3Q8 3 0 7Q-8 3 -9.500 -3Q-11 -12 0 -14Z" fill="#c98a1f"/>
  <path d="M-5 -2A3 3 0 1 1 -1 -3M5 -2A3 3 0 1 0 1 -3" stroke={S} strokeWidth="1.700" fill="none"/>
  <path d="M-4 -17Q0 -23 4 -17L2.500 -10H-2.500Z" fill={R}/><circle cx="-1.600" cy="-15" r=".9" fill={I}/><circle cx="1.600" cy="-15" r=".9" fill={I}/><path d="M0 -10V-7M0 -7L-1.500 -5M0 -7L1.500 -5" stroke={S} strokeWidth=".9"/>
 </>},
 deva:{field:'#b87514',art:<>
  <circle cy="-8" r="9" fill={R}/><path d="M-22 6Q-14 4 -9 12Q-17 14 -22 6ZM22 6Q14 4 9 12Q17 14 22 6Z" fill="#e9bfa5"/>
  <path d="M-16 -4Q-6 -1 -4 13Q-14 10 -16 -4ZM16 -4Q6 -1 4 13Q14 10 16 -4Z" fill={I}/><path d="M-9 -10Q1 -4 0 13Q-10 6 -9 -10ZM9 -10Q-1 -4 0 13Q10 6 9 -10Z" fill="#f0cdb4"/><path d="M0 -14Q7 -3 0 13Q-7 -3 0 -14Z" fill={I}/>
  <path d="M-15 15Q0 21 15 15" stroke={S} strokeWidth="2.200" fill="none"/>
 </>},
 giants:{field:'#5b4433',art:<>
  <path d="M-8 -11Q-22 -15 -20 2Q-18 11 -8 6ZM8 -11Q22 -15 20 2Q18 11 8 6Z" fill="#cbbda3"/><path d="M-10 -7Q-17 -9 -16 1Q-14 6 -9 3ZM10 -7Q17 -9 16 1Q14 6 9 3Z" fill="#a98b74"/>
  <path d="M0 -19Q12 -18 10 -4Q9 4 5 7Q5 15 8 17Q3 22 -1 17Q-4 13 -5 7Q-9 4 -10 -4Q-12 -18 0 -19Z" fill={I}/>
  <path d="M0 -19Q6 -13 0 -4Q-6 -13 0 -19Z" fill={R}/><circle cy="-11" r="1.500" fill={T}/><circle cx="-6" cy="-3" r="1.200" fill={S}/><circle cx="6" cy="-3" r="1.200" fill={S}/>
  <path d="M-6 7Q-9 13 -13 13M7 7Q10 12 14 12" stroke="#fff8e6" strokeWidth="2.600" fill="none"/><path d="M-3 9H4M-2.500 12H4" stroke="#bda98a" strokeWidth="1"/>
 </>},
 humans:{field:'#24507c',art:<>
  <path d="M-1 -21V9" stroke={S} strokeWidth="1.800"/><path d="M1 -19Q15 -11 13 6H1Z" fill={I}/><path d="M1 -19Q8 -15 11 -8L1 -9ZM1 -2H13.500L13 6H1Z" fill={R}/><path d="M-3 -15Q-12 -6 -12 6H-3Z" fill={T}/>
  <path d="M-19 7Q0 11 19 5Q16 15 8 16H-9Q-16 15 -19 7Z" fill="#8d4c26"/><circle cx="-13" cy="10.500" r="1.200" fill={I}/>
  <path d="M-20 17Q-15 13 -10 17T0 17T10 17T20 17" stroke={I} strokeWidth="2" fill="none"/>
 </>}
};
/** A sesath: the painted ceremonial disc carried before a tribe. */
export function TribeEmblem({tribe,className=''}:{tribe:TribeId;className?:string}){
 const {field,art}=FIGURES[tribe];
 return <svg viewBox="-32 -32 64 64" className={'tribe-emblem '+className} aria-hidden="true">
  {at(20,26.5).map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4.700" fill={i%2?R:T}/>)}
  <circle r="27" fill={S}/><circle r="25.400" fill={I}/><circle r="24" fill={field}/>{art}
 </svg>;
}
