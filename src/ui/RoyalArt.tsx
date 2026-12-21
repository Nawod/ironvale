import type {Resource} from '../sim/types';

export function SealMark(){
 return <svg viewBox="-54 -54 108 108" width="52" height="52" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
  <circle r="43"/><circle r="39" strokeDasharray="1 4.1"/><circle r="32"/>
  {Array.from({length:8},(_,i)=><g key={i} transform={'rotate('+45*i+')'}>
   <path d="M0 -49 L4 -43 0 -37 -4 -43 Z" fill="currentColor"/>
   <path d="M0 -4 Q-14 -19 0 -34 Q14 -19 0 -4Z"/><path d="M0 -9 L-3 -18 0 -26 3 -18Z" fill="currentColor"/>
  </g>)}
  <circle r="7" fill="#135954"/><circle r="3" stroke="none" fill="#a9ffea"/>
 </svg>;
}

export function StockIcon({kind}:{kind:Resource|'population'}){
 return <svg viewBox="0 0 36 36" width="30" height="30" aria-hidden="true" strokeWidth="1.2" strokeLinejoin="round" stroke="#382511">
  {kind==='food'?<>
   <path fill="#bf791c" d="M6 33 20 6 9 33zm9-1 15-21-13 22z"/>
   {[0,1].map(i=><g key={i} transform={i?'translate(16 0) rotate(16) scale(.85)':'rotate(21 17 16)'}>
    <path fill="#ffdd76" d="M17 10Q11 5 17 0Q23 6 17 10"/>
    {[0,6,12].map(y=><path key={y} transform={'translate(0 '+y+')'} d="M17 14Q9 14 10 5Q17 7 17 14M17 14Q25 14 24 5Q17 7 17 14" fill={y===6?'#edaa2e':'#ffda67'}/>)}
   </g>)}
  </>:kind==='wood'?<>
   {[[7,24],[16,27],[12,17]].map(([x,y])=><g key={x} transform={'translate('+x+' '+y+') rotate(-32)'}>
    <rect x="0" y="-6" width="19" height="12" rx="3" fill="#8e492c"/><path d="M2 -4H17M2 -1H14" stroke="#d69354"/><ellipse rx="5" ry="6" fill="#ffc47a"/><ellipse rx="2.5" ry="3.5" stroke="#af622c" fill="none"/>
   </g>)}
  </>:kind==='stone'?<g stroke="#2c3443">
   <path fill="#8193ab" d="M2 25 5 12 17 5 27 8 34 25 25 31 9 30Z"/>
   <path fill="#dce9f9" d="M5 12 17 5 27 8 16 17Z"/><path fill="#53627b" d="M16 17 27 8 34 25 25 31Z"/><path fill="#b6c8dc" d="M2 25 10 17 20 23 19 31 8 31Z"/>
  </g>:kind==='gold'?<>
   {[0,1,2].map(i=><g key={i} transform={'translate('+(i===0?1:i===1?15:8)+' '+(i===2?5:17)+')'}>
    <path d="M0 10 4 2 13 0 19 7 15 14 4 14Z" fill="#d99407"/><path fill="#fff09d" d="M0 10 4 2 13 0 11 8Z"/><path fill="#ffcb17" d="M11 8 13 0 19 7 15 14Z"/>
   </g>)}
  </>:<>
   {[[10,14],[26,14],[18,10]].map(([x,y])=><g key={x} transform={'translate('+x+' '+y+')'} fill={x===18?'#ffe6b7':'#be9969'}><circle cy="1" r="5"/><path d="M-8 17Q-8 7 0 7T8 17L0 20Z"/></g>)}
  </>}
 </svg>;
}
