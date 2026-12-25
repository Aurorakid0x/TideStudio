import React from 'react'
import {stickers} from './media'

export function Sticker({b,id}){
 const item=b.stickers?.find(s=>s.id===id)
 if(item)return <img className="tide-sticker" src={item.src} alt={item.name}/>
 const mood=id.slice(5),name=stickers[id]
 const accent={love:'#ff7294',ok:'#19b895',laugh:'#ff8b37',cry:'#569ed9',shock:'#e0a024',hmm:'#956ad4',angry:'#ef6246',sleep:'#576bb1'}[mood]
 const ink='#243145'
 const heart=<path fill="#ff7393" stroke="#c43c68" strokeWidth="2" d="M0 10 C-5 4-15 0-11-7 Q-7-13 0-6 Q7-13 11-7 C15 0 5 4 0 10Z"/>
 return <svg className="tide-sticker" role="img" aria-label={name} viewBox="0 0 120 120">
 <ellipse cx="60" cy="99" rx="47" ry="7" fill="#28416c" opacity=".15"/>
 <g strokeLinejoin="round" strokeLinecap="round">
 <path fill={mood==='angry'?'#ffddce':'#fcf8e7'} stroke={ink} strokeWidth="3.5" d="M16 66C10 19 44 17 60 17S110 19 104 66C122 85 103 100 91 92Q62 106 29 92C17 100-2 85 16 66Z"/>
 <path d="M16 70Q24 79 36 80M104 70Q96 79 84 80" stroke={ink} fill="none" strokeWidth="3"/>
 {[0,1].map(i=><g key={i} transform={i?'translate(120 0) scale(-1 1)':''}>
 <ellipse cx="30" cy="61" rx="9" ry="5" fill="#ffa49a" opacity=".85"/>
 {mood==='love'?<g transform="translate(37 46) scale(.86)">{heart}</g>:mood==='sleep'||mood==='cry'?<path d="M29 45Q37 53 44 45" stroke={ink} strokeWidth="4" fill="none"/>:mood==='laugh'?<path d="M29 38L44 47L29 50" stroke={ink} strokeWidth="4" fill="none"/>:<>
 <circle cx="37" cy="47" r={mood==='shock'?10:5} fill={ink}/><circle cx="36" cy="45" r="1.8" fill="white"/></>}
 {mood==='angry'&&<path d="M29 35L45 42" stroke={ink} strokeWidth="4"/>}
 {mood==='cry'&&<path d="M33 51Q28 63 24 77Q31 87 38 77L41 51" fill="#7acaff" opacity=".9"/>}
 <path d="M18 56L6 53M18 61L5 62" stroke={ink} strokeWidth="2.4"/>
 </g>)}
 {mood==='laugh'||mood==='shock'||mood==='cry'?<path d="M48 59Q60 54 72 59C70 80 50 80 48 59Z" fill="#ff8190" stroke={ink} strokeWidth="3"/>:<path d="M48 57Q54 65 60 56Q67 65 73 57" stroke={ink} fill="none" strokeWidth="3"/>}
 <path d="M56 51Q60 49 64 51L60 55Z" fill={ink} stroke={ink} strokeWidth="2"/>
 {mood==='love'?<g transform="translate(94 18) rotate(18)">{heart}</g>:<text x="93" y="28" textAnchor="middle" fontSize="29" fontWeight="900" stroke="white" strokeWidth="4" paintOrder="stroke" fill={accent}>{({ok:'✓',hmm:'?',shock:'!',sleep:'zZ',angry:'✦',laugh:'✧',cry:'…'})[mood]}</text>}
 <rect x="27" y="78" width="66" height="35" rx="16" stroke={ink} strokeWidth="2.6" fill={accent}/>
 <text x="60" y="103" textAnchor="middle" fontSize="22" fill="white" stroke="white" strokeWidth=".6" fontWeight="bold">{name}</text>
 </g></svg>
}
