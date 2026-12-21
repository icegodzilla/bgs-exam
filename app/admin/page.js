
'use client';
import {useState,useEffect} from 'react';
import {createClient} from '@supabase/supabase-js';
const sb=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
let tok='';
const api=(o={})=>fetch('/api/admin',{...o,headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'}}).then(r=>r.json());
const toIn=t=>new Date(+new Date(t)+36e5).toISOString().slice(0,16);
const toIso=v=>new Date(v+':00+01:00').toISOString();
const blank={stage:1,kind:'mcq',body:'',o:['','','',''],ans:''};
export default function Admin(){
  const [d,setD]=useState(null),[msg,setMsg]=useState(''),[em,setEm]=useState(''),[pw,setPw]=useState(''),[q,setQ]=useState(blank);
  const load=async()=>{const {data}=await sb.auth.getSession();tok=data.session?.access_token||'';setD(tok?await api():{login:true})};
  useEffect(()=>{load()},[]);
  const out=async()=>{await sb.auth.signOut();tok='';setD({login:true})};
  if(!d)return null;
  if(d.login)return <main><h1>Admin login</h1><div className="card">
    <input placeholder="Email" value={em} onChange={e=>setEm(e.target.value)}/><input type="password" placeholder="Password" value={pw} onChange={e=>setPw(e.target.value)}/>
    <button onClick={async()=>{const r=await sb.auth.signInWithPassword({email:em,password:pw});r.error?setMsg(r.error.message):load()}}>Log in</button><p>{msg}</p></div></main>;
  if(d.e)return <main><h1>This page is for Coach Joy only</h1><button onClick={out}>Log out</button></main>;
  async function save(s){
    const g=id=>document.getElementById(id+s.id).value;
    const r=await api({method:'POST',body:JSON.stringify({id:s.id,starts_at:toIso(g('a')),ends_at:toIso(g('b')),pass_pct:+g('p')})});
    setMsg(r.e||'Saved.');load();
  }
  async function add(){
    const b={stage:+q.stage,kind:q.kind,body:q.body.trim()};
    if(!b.body)return setMsg('Type the question first.');
    if(q.kind==='mcq'){
      b.options=q.o.map(x=>x.trim());
      if(b.options.some(x=>!x))return setMsg('Fill in all four options.');
      b.answers=[q.ans.trim().toUpperCase()];
      if(!'ABCD'.includes(b.answers[0])||!q.ans.trim())return setMsg('The correct answer must be A, B, C or D.');
    }
    if(q.kind==='tf'){b.options=['True','False'];b.answers=[q.ans||'True']}
    if(q.kind==='text'){
      b.answers=q.ans.split(',').map(x=>x.trim()).filter(Boolean);
      if(!b.answers.length)return setMsg('Type the accepted answer. Separate several with commas.');
    }
    const r=await api({method:'PUT',body:JSON.stringify(b)});
    setMsg(r.e||'Question added.');if(!r.e)setQ({...blank,stage:q.stage,kind:q.kind,ans:q.kind==='tf'?'True':''});load();
  }
  async function del(id){const r=await api({method:'DELETE',body:JSON.stringify({id})});setMsg(r.e||'Deleted.');load()}
  return <main><h1>Admin</h1>{msg&&<p><b>{msg}</b></p>}
    {d.stages.map(s=><div className="card" key={s.id}><h2>{s.id===3?'Final':'Stage '+s.id} ({d.total[s.id]||0} questions)</h2>
      <label>Opens (Nigerian time)<input id={'a'+s.id} type="datetime-local" defaultValue={toIn(s.starts_at)}/></label>
      <label>Closes<input id={'b'+s.id} type="datetime-local" defaultValue={toIn(s.ends_at)}/></label>
      <label>Pass mark (%)<input id={'p'+s.id} type="number" defaultValue={s.pass_pct}/></label>
      <button onClick={()=>save(s)}>Save changes</button></div>)}
    <h2>Add a question</h2>
    <div className="card">
      <label>Stage<select value={q.stage} onChange={e=>setQ({...q,stage:e.target.value})}><option value={1}>Stage 1</option><option value={2}>Stage 2</option><option value={3}>Final</option></select></label>
      <label>Type<select value={q.kind} onChange={e=>setQ({...q,kind:e.target.value,ans:e.target.value==='tf'?'True':''})}><option value="mcq">Multiple choice</option><option value="text">Typed answer</option><option value="tf">True or False</option></select></label>
      <label>Question<textarea style={{width:'100%',minHeight:80}} value={q.body} onChange={e=>setQ({...q,body:e.target.value})}/></label>
      {q.kind==='mcq'&&['A','B','C','D'].map((L,i)=><input key={L} placeholder={'Option '+L} value={q.o[i]} onChange={e=>{const o=[...q.o];o[i]=e.target.value;setQ({...q,o})}}/>)}
      {q.kind==='mcq'&&<input placeholder="Correct option (A, B, C or D)" value={q.ans} onChange={e=>setQ({...q,ans:e.target.value})}/>}
      {q.kind==='tf'&&<label>Correct answer<select value={q.ans} onChange={e=>setQ({...q,ans:e.target.value})}><option>True</option><option>False</option></select></label>}
      {q.kind==='text'&&<input placeholder="Accepted answers, separated by commas" value={q.ans} onChange={e=>setQ({...q,ans:e.target.value})}/>}
      <button onClick={add}>Add question</button>
    </div>
    <h2>Questions</h2>
    {[1,2,3].map(n=><div className="card" key={n}><h2>{n===3?'Final':'Stage '+n}</h2>
      {d.questions.filter(x=>x.stage===n).map(x=><p key={x.id}><b>{x.pos}.</b> {x.body.slice(0,90)} <i>(answer: {x.answers.join(' or ')})</i> <button onClick={()=>del(x.id)}>Delete</button></p>)}</div>)}
    <h2>Scores</h2>
    {[1,2,3].map(n=><div className="card" key={n}><h2>{n===3?'Final':'Stage '+n}</h2><table><tbody>
      {d.attempts.filter(a=>a.stage===n).map((a,i)=><tr key={i}><td>{i+1}</td><td>{a.profiles?.name}</td><td>{a.profiles?.email}</td><td>{a.score} / {d.total[n]||0}</td></tr>)}
    </tbody></table></div>)}
    <button onClick={out}>Log out</button>
  </main>;
}
