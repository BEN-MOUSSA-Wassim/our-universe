import type {ReactNode} from 'react'
import {useId} from 'react'

function Sparks({seed=1}:{seed?:number}){
 return <g aria-hidden="true">{Array.from({length:64},(_,i)=>{
  const x=(i*137.1+seed*17)%500,y=(i*79.2+seed*31)%470
  return <circle key={i} className="tn-firefly" cx={x} cy={y} r={i%7===0?2:1} fill={i%4?'#ffe6be':'#fec9e9'} opacity={.28+(i%7)*.1} style={{animationDelay:-i*.888+'s'}}/>
 })}</g>
}

const heart='M250 414C225 393 60 294 60 191C60 83 181 52 250 142C319 52 440 83 440 191C440 294 275 393 250 414Z'
export function HeartLocket({src,beats,name}:{src?:string,beats:number,name:string}){
 const id=useId()
 const paint=(key:string)=>'url(#'+id+key+')'
 return <svg viewBox="0 0 500 500" aria-hidden="true">
  <defs>
   <clipPath id={id+'shape'}><path d={heart}/></clipPath>
   <radialGradient id={id+'rose'} cx=".38" cy=".24" r=".75">
    <stop stopColor="#ffd6bd"/><stop offset=".14" stopColor="#f98e8d"/>
    <stop offset=".59" stopColor="#922839"/><stop offset=".91" stopColor="#4c1421"/><stop offset="1" stopColor="#a64b61"/>
   </radialGradient>
   <linearGradient id={id+'gold'} x1=".1" x2=".87" y1=".25" y2=".85">
    <stop stopColor="#f9aea4"/><stop offset=".2" stopColor="#fff1bc"/><stop offset=".48" stopColor="#d97c79"/>
    <stop offset=".72" stopColor="#fff1d9"/><stop offset="1" stopColor="#ebaf83"/>
   </linearGradient>
   <linearGradient id={id+'shine'} x2="0" y2="1"><stop stopColor="white" stopOpacity=".8"/><stop offset=".85" stopColor="white" stopOpacity="0"/></linearGradient>
  </defs>
  <Sparks/>
  {[0,1,2].map(i=><g key={i} transform={'rotate('+(i*60-24)+' 250 250)'}>
    <ellipse rx="245" ry="193" cx="250" cy="250" fill="none" stroke="#ffcbbd" opacity=".33" strokeDasharray={i===1?'2 6':undefined}/>
    <path transform="translate(250 57)" d="M0 -13Q1 0 10 0Q1 0 0 13Q-1 0 -10 0Q-1 0 0 -13Z" fill="#ffdda4"/>
    <circle cx="250" cy="443" r="3" fill="#ffe9ab"/>
  </g>)}
  <circle className="tn-wave" cx="250" cy="250" r="170" stroke="#ffad95" fill="none" strokeWidth="1.6"/>
  <g className="tn-jewel">
   <path d={heart} fill={paint('rose')} stroke="#4c1421" strokeWidth="13"/>
   <path d={heart} fill="none" stroke={paint('gold')} strokeWidth="9"/>
   <g clipPath={paint('shape')}>
    <path d="M60 130L132 204L250 140L347 210L440 165L279 375L162 230L250 141L368 336L272 299L211 390L63 230L357 152L176 168L227 403L419 260L80 249Z" fill="#ffdfc0" opacity=".16" stroke="#ffdbbb"/>
    <path d="M74 184C70 103 176 59 237 142Q134 124 89 228Z" fill={paint('shine')}/>
    <path d="M274 137Q363 47 425 162Q354 107 274 137" fill={paint('shine')}/>
    <path d="M80 267Q164 360 250 393Q294 381 425 259Q337 392 250 431Z" fill="#051b20" opacity=".37"/>
    {src&&<image className="tn-memory" href={src} x="60" y="77" width="380" height="345" preserveAspectRatio="xMidYMid slice" opacity={beats/5}/>}
    <path d={heart} fill="none" stroke={paint('gold')} strokeWidth="3"/>
    {(!src||beats!==5)&&<text x="250" y="256" textAnchor="middle" fill="#fff6d9" style={{font:'50px var(--script)',textShadow:'0 2px 14px #581037'}}>{name}</text>}
   </g>
   <path transform="translate(131 111)" d="M0 -28Q1 -1 26 0Q1 1 0 28Q-1 1 -26 0Q-1 -1 0 -28" fill="#fff8dc"/>
  </g>
 </svg>
}

export function WindowFrame({still,children}:{still:boolean,children:ReactNode}){
 return <div className="tn-window">
  <div className="tn-casement">
   {children}
   <div className="tn-drizzle" aria-hidden="true">
    {Array.from({length:still?18:66},(_,i)=><i key={i} style={{left:(i*37.3)%100+'%',top:(i*29.76)%100+'%',height:(i%7+3)*4+'px',animationDelay:-i*.13+'s',animationDuration:(1+i%4*.4)+'s'}}/>)}
   </div>
   <i className="tn-brass"/>
  </div>
  <div className="tn-sill" aria-hidden/>
  <svg className="tn-coffee" aria-hidden="true" viewBox="0 0 500 180">
   <defs>
    <linearGradient id="tnCeramic"><stop stopColor="#623643"/><stop offset=".2" stopColor="#ce8e70"/><stop offset=".42" stopColor="#ffe5b6"/><stop offset=".78" stopColor="#d99e77"/><stop offset="1" stopColor="#773c43"/></linearGradient>
   </defs>
   <ellipse cx="104" cy="144" rx="86" ry="10" fill="#100b1c" opacity=".58"/>
   <ellipse cx="91" cy="138" rx="79" ry="12" fill="url(#tnCeramic)" stroke="#ffce8d"/>
   <ellipse cx="91" cy="137" rx="66" ry="8" fill="#522932" opacity=".63"/>
   <path d="M130 91C175 60 166 126 120 117" fill="none" stroke="#ffc88c" strokeWidth="8"/>
   <path d="M41 84Q42 141 91 141Q141 141 141 84Z" fill="url(#tnCeramic)"/>
   <path d="M43 97Q91 114 139 97M44 101Q91 118 138 101" stroke="#99422f" strokeWidth="1.7" fill="none"/>
   <ellipse cx="91" cy="84" rx="49" ry="11" fill="#532b2a" stroke="#ffe9ba" strokeWidth="4"/>
   <ellipse cx="91" cy="86" rx="42" ry="7" fill="#251319" stroke="#b56e43"/>
   <path d="M90 90Q70 82 79 81Q84 79 90 83Q98 77 102 82Q106 86 90 90" fill="#eab282"/>
   {[0,1,2].map(i=><path key={i} className="tn-steam" d={'M'+(70+i*21)+' 75q-16 -17 1 -33t-2 -32'} stroke="#fff7e0" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity=".52" style={{animationDelay:-i*1.4+'s'}}/>)}
   <g transform="translate(385 140)">
    <path d="M-87 -7L-64 -30L79 -24L97 -8L96 6L-87 11Z" fill="#622b42" stroke="#f29484"/>
    <path d="M-82 -5L93 -9L93 1L-82 7Z" fill="#dbaa79"/>
    <path d="M-24 -6L-22 28L-14 21L-9 28L-11 -6Z" fill="#be4449"/>
    <path d="M-68 -24L-28 -45L86 -38L80 -24L79 -12L-68 -9Z" fill="#193243" stroke="#d19966"/>
    <path d="M-65 -22L-65 -13L72 -16L72 -24Z" fill="#edc690"/>
    <path d="M-40 -27Q17 -34 59 -91 M29 -61Q35 -86 6 -90Q5 -75 29 -61 M9 -48Q33 -37 47 -54Q34 -61 9 -48" stroke="#98af94" strokeWidth="2" fill="#48706c"/>
    {Array.from({length:6},(_,i)=><ellipse key={i} transform={'rotate('+i*60+' 59 -91)'} cx="59" cy="-101" rx="5" ry="13" fill="#fff2d5"/>)}
    <circle cx="59" cy="-91" r="4" fill="#ffb562"/>
   </g>
  </svg>
 </div>
}

export function Embrace(){
 const id=useId()
 const paint=(key:string)=>'url(#'+id+key+')'
 return <svg viewBox="0 0 500 500" aria-hidden="true">
  <defs>
   <radialGradient id={id+'moon'} cx=".65" cy=".32" r=".7">
    <stop stopColor="#fffbe0"/><stop offset=".5" stopColor="#ffd399"/><stop offset="1" stopColor="#e68489"/>
   </radialGradient>
   <linearGradient id={id+'him'} x1="0" x2="1" y1="0" y2=".3">
    <stop stopColor="#103636"/><stop offset=".38" stopColor="#103636"/><stop offset=".8" stopColor="#103636"/><stop offset="1" stopColor="#103636"/>
   </linearGradient>
   <linearGradient id={id+'her'} x1="0" x2=".9" y1=".2" y2="1">
    <stop stopColor="#742234"/><stop offset=".52" stopColor="#16443d"/><stop offset="1" stopColor="#09282a"/>
   </linearGradient>
   <linearGradient id={id+'fade'} x2="0" y2="1"><stop offset=".68" stopColor="#fff"/><stop offset=".98" stopColor="#000"/></linearGradient>
   <mask id={id+'base'}><rect width="500" height="500" fill={paint('fade')}/></mask>
   <clipPath id={id+'rim'}><circle cx="250" cy="215" r="173"/></clipPath>
  </defs>
  <g mask={paint('base')}>
   <circle className="tn-sun" cx="250" cy="215" r="173" fill={paint('moon')}/>
   <circle cx="250" cy="215" r="188" fill="none" stroke="#fae6ba" strokeWidth="1" opacity=".65"/>
   <circle cx="250" cy="215" r="196" fill="none" stroke="#fae6ba" strokeDasharray="2 7" opacity=".5"/>
   <g clipPath={paint('rim')} opacity=".43">
    <path d="M59 306L124 221L199 265L303 229L365 287L450 231V408H49Z" fill="#d8c3a4"/>
    <path d="M27 322Q280 236 471 321L449 388H36Z" fill="#286050"/>
    <path d="M133 124Q190 140 203 128T336 110M234 171Q325 176 385 151" stroke="#fffcdd" strokeWidth="2" fill="none"/>
   </g>
   <Sparks seed={4}/>
   <g className="tn-him" fill={paint('him')} stroke="#ffdfaf" strokeWidth="1.6" strokeLinejoin="round">
    <path d="M122 462C117 376 112 262 137 220Q148 201 179 189L184 163C166 150 170 112 181 101L173 97Q181 91 194 92L188 87Q200 80 216 86Q235 78 250 97L260 96Q259 111 245 116Q249 126 246 132L254 144L247 147L247 153L244 156L246 159Q244 162 244 166Q242 177 224 174L220 193C245 214 252 240 250 290Q257 368 240 452Z"/>
    <path d="M181 170Q199 191 220 191L208 212L165 193Z" fill="#16443d"/>
    <path d="M229 129L241 131M227 134Q234 138 240 134M243 155L237 154" fill="none" stroke="#ffc294" strokeWidth="1.2"/>
    <path d="M149 245Q172 198 195 243Q199 291 203 328L213 400L162 419L144 342Z" stroke="none"/>
    <path d="M173 248Q165 287 184 317M200 117Q189 130 202 145M180 205Q155 200 138 234" stroke="#936886" fill="none"/>
   </g>
   <g className="tn-her" fill={paint('her')} stroke="#ffe6cc" strokeWidth="1.6" strokeLinejoin="round">
    <path d="M247 464Q251 404 264 348Q263 318 251 296Q225 273 245 246Q253 230 263 218L260 207Q247 214 241 210Q238 208 237 204L233 202L232 198L228 197L227 191L220 190L225 177Q218 148 234 137C252 119 288 123 300 143Q314 156 313 194Q310 214 332 235Q364 267 332 303Q321 324 354 370Q396 405 411 470Z"/>
    <path d="M233 180Q239 182 245 175M230 174L238 170M230 198L237 197" stroke="#f6ae9a" strokeWidth="1.2" fill="none"/>
    <path d="M226 153Q247 155 263 176Q278 204 259 225Q289 207 298 186Q302 237 330 250Q351 278 324 307Q341 255 307 250Q263 249 264 276Q245 233 270 220Q294 192 271 157Z" stroke="none" fill="#09282a"/>
    <path d="M237 145Q288 145 280 200Q285 220 300 226M298 159Q295 199 322 233Q355 266 323 289M253 346Q296 354 331 341" stroke="#ce858c" strokeWidth="1" fill="none"/>
    <path className="tn-arm-her" d="M298 253Q281 240 258 262L222 295L174 270Q170 259 159 257L145 247L142 251L152 260L132 255Q125 256 133 262L146 267Q126 262 134 270L152 282L160 284L221 337Q234 342 296 281Q308 266 298 253Z"/>
   </g>
   <g className="tn-him" stroke="#ffdea7" strokeWidth="1.5" fill={paint('him')}>
    <path className="tn-arm-him" d="M141 238C125 255 153 329 184 351Q211 362 307 320L330 313L346 298Q349 292 338 297L322 304L345 288Q348 283 342 282L323 293Q340 276 329 277L310 289Q316 277 310 277L299 295L205 310Q193 276 177 240Q160 218 141 238Z"/>
   </g>
  </g>
  <Sparks seed={7}/>
  <path className="tn-smallheart" d="M245 89C213 65 239 49 245 64C257 47 275 68 245 89" fill="#ffdda7" stroke="#fff2c2"/>
 </svg>
}
