'use client';
import {useState,useEffect,useRef,useCallback} from 'react';
import {createClient} from '@supabase/supabase-js';
const sb=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
let tok='';
const api=(p,o={})=>fetch('/api/'+p,{...o,headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'}}).then(r=>r.json());
const O={timeZone:'Africa/Lagos'};
const day=t=>new Date(t).toLocaleDateString('en-NG',{...O,weekday:'long',day:'numeric',month:'short'});
const tm=t=>new Date(t).toLocaleTimeString('en-NG',{...O,hour:'numeric',minute:'2-digit'});
const LOSS="You've been eliminated. Don't give up.";
const RULE='Once you start, do not leave the page. Leaving, switching tabs or refreshing submits your exam immediately.';

export default function Home(){
  const [s,setS]=useState(null),[ready,setReady]=useState(false);
  useEffect(()=>{
    sb.auth.getSession().then(({data})=>{tok=data.session?.access_token||'';setS(data.session);setReady(true)});
    const {data}=sb.auth.onAuthStateChange((_,x)=>{tok=x?.access_token||'';setS(x)});
    return()=>data.subscription.unsubscribe();
  },[]);
  if(!ready)return null;
  return <main>{s?<Dash/>:<Auth/>}</main>;
}

function Auth(){
  const [up,setUp]=useState(false),[f,setF]=useState({name:'',email:'',password:''}),[m,setM]=useState('');
  const set=k=>e=>setF({...f,[k]:e.target.value});
  async function go(){
    setM('');
    const r=up?await sb.auth.signUp({email:f.email,password:f.password,options:{data:{name:f.name}}}):await sb.auth.signInWithPassword({email:f.email,password:f.password});
    if(r.error)setM(r.error.message);else if(up)setM('Account created. Open the confirmation email we sent you, then log in here.');
  }
  return <>
    <h1>Best Graduating Student Exam</h1>
    <div className="card">
      <h2>{up?'Create your account':'Log in'}</h2>
      {up&&<><label>Full name<input value={f.name} onChange={set('name')}/></label></>}
      <label>Email<input type="email" value={f.email} onChange={set('email')}/></label>
      <label>Password<input type="password" value={f.password} onChange={set('password')}/></label>
      <button onClick={go}>{up?'Create account':'Log in'}</button>
      {m&&<p>{m}</p>}
      <p><button style={{background:'none',color:'inherit',textDecoration:'underline',padding:0}} onClick={()=>setUp(!up)}>{up?'I already have an account':'I need an account'}</button></p>
    </div>
  </>;
}

function Dash(){
  const [st,setSt]=useState({}),[board,setBoard]=useState(null),[exam,setExam]=useState(null),[err,setErr]=useState('');
  const load=useCallback(async()=>{
    try{
      const r={};
      for(const n of [1,2,3]){
        const res=await fetch('/api/stage/'+n,{headers:{Authorization:'Bearer '+tok}});
        const t=await res.text();
        try{r[n]=JSON.parse(t)}catch{setErr('Server said '+res.status+': '+t.slice(0,200));return}
      }
      setErr(r[1].e?'Server said: '+JSON.stringify(r[1])+' (token length '+tok.length+')':'');
      setSt(r);
      try{setBoard(await api('board'))}catch{}
    }catch(e){setErr('Problem: '+String(e))}
  },[]);
  useEffect(()=>{load();const t=setInterval(()=>{if(!exam)load()},20000);return()=>clearInterval(t)},[load,exam]);
  async function start(n){
    const r=await api('stage/'+n,{method:'POST'});
    if(r.questions)setExam({n,qs:r.questions,ends:r.ends_at});else load();
  }
  if(exam)return <Exam {...exam} done={()=>{setExam(null);load()}}/>;
  return <>
    <h1>Your exams</h1>
    <button onClick={()=>sb.auth.signOut()}>Log out</button>
    {err&&<div className="warn">{err}</div>}
    {[1,2,3].map(n=>{const x=st[n];if(!x||x.e)return null;const g=x.stage;return <div key={n} className={'card'+(x.phase==='result'?' done':'')}>
      <h2>{n===3?'Final':'Stage '+n}</h2>
      <p>{day(g.starts_at)}, {tm(g.starts_at)} to {tm(g.ends_at)} (Nigerian time)</p>
      {x.phase==='soon'&&<p>This exam opens at {tm(g.starts_at)} on {day(g.starts_at)}.</p>}
      {x.phase==='open'&&<><div className="warn">{RULE}</div><button onClick={()=>start(n)}>Start exam</button></>}
      {x.phase==='eliminated'&&<p>{LOSS}</p>}
      {x.phase==='waiting'&&<p>Congratulations on submitting. Your result will drop by {tm(g.results_at)}.</p>}
      {x.phase==='result'&&<>
        <p>Your score: {x.score} out of {x.total}</p>
        {n===3&&<p>Thank you for taking part. Winners are announced by Coach Joy.</p>}
        {n<3&&!x.pass&&<p>{LOSS}</p>}
        {n<3&&x.pass&&x.next&&<><p>Congratulations, you passed!</p>
          <p>Next exam: {day(x.next.starts_at)}, {tm(x.next.starts_at)} to {tm(x.next.ends_at)}. Results drop at {tm(x.next.results_at)}.</p>
          <p>{RULE}</p></>}
      </>}
    </div>})}
    {board?.rows?.length>0&&<div className="card"><h2>Leaderboard: Stage 1 and 2 combined</h2>
      <table><tbody>{board.rows.map((r,i)=><tr key={i}><td>{i+1}</td><td>{r.name}</td><td>{r.score} / {board.total}</td></tr>)}</tbody></table></div>}
  </>;
}

function Exam({n,qs,ends,done}){
  const ref=useRef({}),sent=useRef(false),[a,setA]=useState({});
  const left=()=>Math.max(0,Math.floor((+new Date(ends)-Date.now())/1000)),[t,setT]=useState(left());
  const send=useCallback(()=>{
    if(sent.current)return;sent.current=true;
    api('stage/'+n,{method:'PUT',body:JSON.stringify(ref.current),keepalive:true}).finally(done);
  },[n,done]);
  useEffect(()=>{
    const h=()=>{if(document.hidden)send()};
    document.addEventListener('visibilitychange',h);window.addEventListener('pagehide',send);
    const i=setInterval(()=>setT(left()),1000);
    return()=>{document.removeEventListener('visibilitychange',h);window.removeEventListener('pagehide',send);clearInterval(i)};
  },[send]);
  useEffect(()=>{if(t<=0)send()},[t,send]);
  const pick=(id,v)=>{ref.current={...ref.current,[id]:v};setA(ref.current)};
  return <>
    <div className="timer">{Math.floor(t/60)}:{String(t%60).padStart(2,'0')} left</div>
    <h1>{n===3?'Final':'Stage '+n}</h1>
    {qs.map((q,i)=><div className="card" key={q.id}>
      <p><b>{i+1}.</b> {q.body}</p>
      {q.kind==='text'?<input value={a[q.id]||''} onChange={e=>pick(q.id,e.target.value)} placeholder="Type your answer"/>
      :q.options.map((o,j)=>{const v=q.kind==='tf'?o:'ABCD'[j];return <label className="o" key={j}>
        <input type="radio" name={'q'+q.id} checked={a[q.id]===v} onChange={()=>pick(q.id,v)}/>{q.kind==='tf'?o:'ABCD'[j]+'. '+o}</label>})}
    </div>)}
    <button onClick={send}>Submit exam</button>
  </>;
}
