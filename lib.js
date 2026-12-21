import {createClient} from '@supabase/supabase-js';
const U=()=>(process.env.NEXT_PUBLIC_SUPABASE_URL||'').trim().replace(/\/+$/,'');
const A=()=>(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||'').trim();
export const db=()=>createClient(U(),(process.env.SUPABASE_SERVICE_ROLE_KEY||'').trim());
export const J=(o,s=200)=>Response.json(o,{status:s});
export async function who(req){
  const t=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'').trim();
  if(!t)return null;
  const r0=await fetch(U()+'/auth/v1/user',{headers:{Authorization:'Bearer '+t,apikey:A()}});
  const u=await r0.json().catch(()=>({}));
  if(!r0.ok||!u.id)return null;
  return (await db().from('profiles').select('*').eq('id',u.id).single()).data;
}
export const norm=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]/g,'');
export const mark=(qs,a)=>qs.filter(q=>(q.answers||[]).map(norm).includes(norm(a?.[q.id]))).length;
export const need=(pct,total)=>Math.ceil(pct*total/100);
export async function ctx(d){
  const {data:S}=await d.from('stages').select('*'),{data:Q}=await d.from('questions').select('stage'),T={};
  Q.forEach(q=>T[q.stage]=(T[q.stage]||0)+1);
  return {S:Object.fromEntries(S.map(s=>[s.id,s])),T};
}
export const passed=(c,a)=>!!(a&&a.submitted_at&&a.score>=need(c.S[a.stage].pass_pct,c.T[a.stage]||1));
