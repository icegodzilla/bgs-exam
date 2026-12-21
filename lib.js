import {createClient} from '@supabase/supabase-js';
export const db=()=>createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY);
export const J=(o,s=200)=>Response.json(s===401?{...o,why:globalThis.__why}:o,{status:s});
export async function who(req){
  globalThis.__why='';
  const t=(req.headers.get('authorization')||'').replace('Bearer ','');
  const a=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const {data,error}=await a.auth.getUser(t);
  if(!data?.user){globalThis.__why='getUser: '+(error?.message||'no user')+' | anonSet='+!!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;return null}
  const r=await db().from('profiles').select('*').eq('id',data.user.id).single();
  if(!r.data){globalThis.__why='profile: '+(r.error?.message||'none');return null}
  return r.data;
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
