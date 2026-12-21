import {db,who,J,ctx} from '../../../lib.js';
export async function GET(req){
  const u=await who(req);if(u?.role!=='admin')return J({e:'no'},403);
  const d=db(),c=await ctx(d);
  const {data:A}=await d.from('attempts').select('stage,score,submitted_at,profiles(name,email)').order('score',{ascending:false}).order('submitted_at');
  return J({stages:Object.values(c.S),total:c.T,attempts:A});
}
export async function POST(req){
  const u=await who(req);if(u?.role!=='admin')return J({e:'no'},403);
  const b=await req.json(),d=db(),{data:s}=await d.from('stages').select('starts_at').eq('id',b.id).single();
  if(Date.now()>=+new Date(s.starts_at))return J({e:'This stage has already started and cannot be changed.'},400);
  await d.from('stages').update({starts_at:b.starts_at,ends_at:b.ends_at,pass_pct:b.pass_pct}).eq('id',b.id);
  return J({ok:true});
}
