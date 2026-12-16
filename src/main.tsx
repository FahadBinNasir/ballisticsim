import React,{useEffect,useMemo,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Orbit,Play,Pause,RotateCcw,Bookmark,Download} from 'lucide-react'
import Ground from './Ground'
import Analysis from './Analysis'
import {simulate,solve,type Config} from './physics'
import './style.css'
const initial={speed:31,angle:35,height:1.5,mass:156,diameter:72,wind:0,cd:.45,dt:.05}
type Run={c:Config,date:string,range:number,time:number,peak:number}
function App(){
 const [page,P]=useState('Simulator'),[c,C]=useState(initial),[target,T]=useState(60),[inverse,I]=useState(false),[side,S]=useState(false),[play,B]=useState(false),[p,U]=useState(0),[runs,H]=useState<Run[]>(()=>JSON.parse(localStorage.runs||'[]')),[msg,M]=useState('')
 const speed=useMemo(()=>inverse?solve(c,target):c.speed,[inverse,c,target])
 const config=useMemo(()=>({...c,speed:speed??c.speed}),[c,speed])
 const r=useMemo(()=>simulate(config),[config])
 useEffect(()=>{B(false);U(0);M('')},[c,target,inverse,page])
 useEffect(()=>{if(!play)return;let id=0,start=performance.now(),base=p>=1?0:p
 function tick(now:number){let next=Math.min(1,base+(now-start)/1000/r.time);U(next);if(next<1)id=requestAnimationFrame(tick);else B(false)}
 id=requestAnimationFrame(tick);return()=>cancelAnimationFrame(id)},[play,r])
 function slider(k:keyof Config,label:string,min:number,max:number,step:number,unit:string){return <label>{label}<b>{c[k]} {unit}</b><input type="range" min={min} max={max} step={step} value={c[k]} onChange={e=>C({...c,[k]:+e.target.value})}/></label>}
 async function save(){const item={c:config,date:new Date().toISOString(),range:r.range,time:r.time,peak:r.peak},list=[item,...runs].slice(0,100);localStorage.runs=JSON.stringify(list);H(list);M('Saved locally')
 try{const res=await fetch('/api/runs',{method:'POST',body:JSON.stringify(item)});if(res.status===201)M('Saved to D1')}catch{}}
 useEffect(()=>{fetch('/api/runs').then(a=>a.json()).then((items:Run[])=>{if(Array.isArray(items))H(old=>Array.from(new Map([...old,...items].map(x=>[x.date,x])).values()).sort((a,b)=>b.date.localeCompare(a.date)))}).catch(()=>{})},[])
 const csv=['date,speed_m_s,angle_deg,height_m,mass_g,diameter_mm,wind_m_s,cd,step_s,range_m,time_s,peak_m',...runs.map(({date,c,range,time,peak})=>[date,c.speed,c.angle,c.height,c.mass,c.diameter,c.wind,c.cd,c.dt,range,time,peak].join(','))].join('\n')
 return <><header><strong><Orbit/> BallisticSim</strong><nav>{['Simulator','Analysis','History'].map(x=><button key={x} className={page===x?'active':''} onClick={()=>P(x)}>{x}</button>)}</nav><small>NUMERICAL ANALYSIS LAB</small></header>
 <main>{page==='Analysis'?<Analysis config={config}/>:page==='History'?<section><h2>Saved experiments</h2>{runs.length?<a download="runs.csv" href={'data:text/csv;charset=utf-8,'+encodeURIComponent(csv)}><Download size={16}/> Export CSV</a>:<p>Save a simulation to compare runs here.</p>}{runs.map(x=><article key={x.date}>{new Date(x.date).toLocaleString()} · {x.c.speed.toFixed(2)} m/s · {x.c.angle}° · Range {x.range.toFixed(2)} m · Peak {x.peak.toFixed(2)} m · {x.time.toFixed(2)} s <button onClick={()=>{I(false);C(x.c);P('Simulator')}}>Restore</button></article>)}</section>:<div className="layout">
 <aside><div className="row"><h2>Flight settings</h2><button title="Reset" onClick={()=>{C({...initial});I(false);T(60);S(false)}}><RotateCcw size={16}/></button></div>
 <div className="toggle">{['Forward','Find speed'].map((x,i)=><button key={x} className={inverse===!!i?'active':''} onClick={()=>I(!!i)}>{x}</button>)}</div>
 {inverse?<label>Landing distance<b>{target} m</b><input type="range" min="2" max="120" step=".1" value={target} onChange={e=>T(+e.target.value)}/></label>:slider('speed','Initial speed',5,55,.5,'m/s')}
 {slider('angle','Launch angle',5,80,1,'°')}{slider('height','Release height',.1,3,.1,'m')}{slider('wind','Wind along flight',-10,10,.5,'m/s')}
 <details><summary>Cricket ball & air</summary>{slider('mass','Mass',100,200,1,'g')}{slider('diameter','Diameter',55,85,1,'mm')}{slider('cd','Drag coefficient',0,.7,.01,'')}<p>Set drag to zero for ideal flight. Positive wind follows the ball.</p></details>
 <label>Time step<select value={c.dt} onChange={e=>C({...c,dt:+e.target.value})}>{[.01,.025,.05,.1,.2].map(x=><option value={x} key={x}>{x} s</option>)}</select></label>
 <button className="primary" disabled={speed===null} onClick={save}><Bookmark size={16}/>{msg||'Save experiment'}</button></aside>
 <div className="right"><div className="view">{speed===null?<p>No solution up to 80 m/s. Reduce distance or change the angle.</p>:<Ground points={r.points} progress={p} side={side} onPick={x=>{I(true);T(Math.max(2,Math.min(120,Math.round(x*10)/10)))}}/>}
 <div className="overlay"><span>● &nbsp; RK4 &nbsp; / &nbsp; Cricket</span><button onClick={()=>S(!side)}>{side?'3D view':'Side view'}</button></div></div>
 <div className="controls"><button disabled={speed===null} aria-label="Play or pause" onClick={()=>B(!play)}>{play?<Pause/>:<Play/>}</button><input aria-label="Playback" type="range" min="0" max="1" step=".001" value={p} onChange={e=>{B(false);U(+e.target.value)}}/><code>{(p*r.time).toFixed(2)} s</code></div>
 <div className="stats">{[['Range',r.range,'m'],['Peak height',r.peak,'m'],['Flight time',r.time,'s'],[inverse?'Required speed':'Initial speed',config.speed,'m/s']].map(([k,v,u])=><div key={k}>{k}<strong>{speed===null?'—':Number(v).toFixed(2)} <em>{u}</em></strong></div>)}</div>
 <p>Click the field to find the speed for that distance at the current angle. Distances follow the pitch axis.</p></div></div>}</main></>}
createRoot(document.getElementById('root')!).render(<App/>)
