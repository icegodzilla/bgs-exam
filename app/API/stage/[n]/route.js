import {db,who,mark,J,ctx,passed} from '../../../../lib.js';
const info=s=>({starts_at:s.starts_at,ends_at:s.ends_at,results_at:new Date(+new Date(s.ends_at)+36e5).toISOString()});
async function load(req,params){
  const n=+(await params).n,u=await who(req);
  if(!u)return {err:J({e:'auth'},401)};
  const d=db(),c=await ctx(d),{data:A}=await d.from('attempts').select('*').eq('user_id',u.id);
  return {n,u,d,c,mine:Object.fromEntries((A||[]).map(a=>[a.stage,a])),s:c.S[n]};
}
export async function GET(req,{params}){
  const x=await load(req,params);if(x.err)return x.err;
  const {n,d,c,mine,s}=x,now=Date.now(),st=+new Date(s.starts_at),en=+new Date(s.ends_at),base={stage:info(s)};
  let a=mine[n];
  // Leaving the exam page submits it. If that signal never arrived, finalise here.
  if(a&&!a.submitted_at)a=(await d.from('attempts').update({submitted_at:new Date().toISOString(),score:0}).eq('id',a.id).select().single()).data;
  if(!(n===1||passed(c,mine[n-1])))return J({...base,phase:'eliminated'});
  if(now<st)return J({...base,phase:'soon'});
  if(!a)return J({...base,phase:now<en?'open':'eliminated'});
  if(now<en+36e5)return J({...base,phase:'waiting'});
  const pass=n<3?passed(c,a):null;
  return J({...base,phase:'result',score:a.score,total:c.T[n]||0,pass,next:pass?info(c.S[n+1]):null});
}
export async function POST(req,{params}){
  const x=await load(req,params);if(x.err)return x.err;
  const {n,u,d,c,mine,s}=x,now=Date.now();
  if(!(n===1||passed(c,mine[n-1]))||mine[n]||now<+new Date(s.starts_at)||now>=+new Date(s.ends_at))return J({e:'closed'},403);
  const {error}=await d.from('attempts').insert({user_id:u.id,stage:n});
  if(error)return J({e:'closed'},403);
  const {data}=await d.from('questions').select('id,kind,body,options').eq('stage',n).order('pos');
  return J({questions:data,ends_at:s.ends_at});
}
export async function PUT(req,{params}){
  const x=await load(req,params);if(x.err)return x.err;
  const {n,d,mine,s}=x,a=mine[n],now=Date.now(),en=+new Date(s.ends_at);
  if(!a||a.submitted_at)return J({ok:true});
  const {data:qs}=await d.from('questions').select('id,answers').eq('stage',n);
  const ans=now>en+2e4?{}:await req.json().catch(()=>({}));
  await d.from('attempts').update({submitted_at:new Date(Math.min(now,en)).toISOString(),answers:ans,score:mark(qs,ans)}).eq('id',a.id);
  return J({ok:true});
}
