'use client';
import {useState,useEffect} from 'react';
import {createClient} from '@supabase/supabase-js';
const sb=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
let tok='';
const api=(o={})=>fetch('/api/admin',{...o,headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'}}).then(r=>r.json());
const toIn=t=>new Date(+new Date(t)+36e5).toISOString().slice(0,16);
const toIso=v=>new Date(v+':00+01:00').toISOString();
export default function Admin(){
  const [d,setD]=useState(null),[msg,setMsg]=useState(''),[em,setEm]=useState(''),[pw,setPw]=useState('');
  const load=async()=>{const {data}=await sb.auth.getSession();tok=data.session?.access_token||'';if(tok)setD(await api())};
  useEffect(()=>{load()},[]);
  if(!tok&&!d)return <main><h1>Admin login</h1><div className="card">
    <input placeholder="Email" value={em} onChange={e=>setEm(e.target.value)}/><input type="password" placeholder="Password" value={pw} onChange={e=>setPw(e.target.value)}/>
    <button onClick={async()=>{const r=await sb.auth.signInWithPassword({email:em,password:pw});r.error?setMsg(r.error.message):load()}}>Log in</button><p>{msg}</p></div></main>;
  if(!d)return null;
  if(d.e)return <main><h1>Not allowed</h1><p>This page is for Coach Joy only.</p></main>;
  async function save(s){
    const g=id=>document.getElementById(id+s.id).value;
    const r=await api({method:'POST',body:JSON.stringify({id:s.id,starts_at:toIso(g('a')),ends_at:toIso(g('b')),pass_pct:+g('p')})});
    setMsg(r.e||'Saved.');load();
  }
  return <main><h1>Admin</h1>{msg&&<p>{msg}</p>}
    {d.stages.map(s=><div className="card" key={s.id}><h2>{s.id===3?'Final':'Stage '+s.id} ({d.total[s.id]||0} questions)</h2>
      <label>Opens (Nigerian time)<input id={'a'+s.id} type="datetime-local" defaultValue={toIn(s.starts_at)}/></label>
      <label>Closes<input id={'b'+s.id} type="datetime-local" defaultValue={toIn(s.ends_at)}/></label>
      <label>Pass mark (%)<input id={'p'+s.id} type="number" defaultValue={s.pass_pct}/></label>
      <button onClick={()=>save(s)}>Save changes</button></div>)}
    <h2>Scores</h2>
    {[1,2,3].map(n=><div className="card" key={n}><h2>{n===3?'Final':'Stage '+n}</h2><table><tbody>
      {d.attempts.filter(a=>a.stage===n).map((a,i)=><tr key={i}><td>{i+1}</td><td>{a.profiles?.name}</td><td>{a.profiles?.email}</td><td>{a.score} / {d.total[n]||0}</td></tr>)}
    </tbody></table></div>)}
  </main>;
}
