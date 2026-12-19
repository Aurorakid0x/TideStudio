import React from "react"
export function City(){
 return <svg viewBox="0 0 210 100" width="100%" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x2="0" y2="1"><stop stopColor="#234354"/><stop offset=".61" stopColor="#81acb1"/><stop offset="1" stopColor="#152838"/></linearGradient></defs><rect width="210" height="100" fill="url(#sky)"/>
 {[0,1,2].map(i=>Array.from({length:15},(_,j)=>{
 let x=j*(14+5*i)-i*9,h=15+((j*19+i*7)%39)+i*3+(j===1?12:0),y=108-h+i*7
 return <g key={j} fill={['#466977','#294656','#10212e'][i]}><rect x={x} y={y} width={12+i*5} height="80"/><rect x={x+2} y={y-3} width="6" height="4"/><path stroke="currentColor" opacity=".4" d={'M'+(x+5)+' '+y+'v-12'}/>{Array.from({length:24},(_,k)=><rect key={k} x={x+2+k%3*5} y={y+4+Math.floor(k/3)*6} width="2.8" height="2" fill={(k*13+j*5)%11<2?'#f7cc89':'#56838a'} opacity={i===0?.2:.84}/>)}</g>}))}
 {Array.from({length:78},(_,i)=><path key={i} d={'M'+(i*31%218)+' '+(i*37%100)+'l-4 11'} stroke="white" opacity=".14" strokeWidth=".6"/>)}</svg>
}
