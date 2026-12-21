import {db,who,J,ctx} from '../../../lib.js';
const started=async(d,stage)=>{const {data:s}=await d.from('stages').select('starts_at').eq('id',stage).single();return Date.now()>=+new Date(s.starts_at)};
export async function GET(req){
  const u=await who(req);if(u?.role!=='admin')return J({e:'no'},403);
  const d=db(),c=await ctx(d);
  const {data:A}=await d.from('attempts').select('stage,score,submitted_at,profiles(name,email)').order('score',{ascending:false}).order('submitted_at');
  const {data:Q}=await d.from('questions').select('id,stage,pos,kind,body,answers').order('stage').order('pos');
  return J({stages:Object.values(c.S),total:c.T,attempts:A,questions:Q});
}
export async function POST(req){
  const u=await who(req);if(u?.role!=='admin')return J({e:'no'},403);
  const b=await req.json(),d=db();
  if(await started(d,b.id))return J({e:'This stage has already started and cannot be changed.'},400);
  await d.from('stages').update({starts_at:b.starts_at,ends_at:b.ends_at,pass_pct:b.pass_pct}).eq('id',b.id);
  return J({ok:true});
}
export async function PUT(req){
  const u=await who(req);if(u?.role!=='admin')return J({e:'no'},403);
  const b=await req.json(),d=db();
  if(await started(d,b.stage))return J({e:'This stage has started. Its questions are locked.'},400);
  const {data:last}=await d.from('questions').select('pos').eq('stage',b.stage).order('pos',{ascending:false}).limit(1);
  const {error}=await d.from('questions').insert({stage:b.stage,pos:(last?.[0]?.pos||0)+1,kind:b.kind,body:b.body,options:b.kind==='text'?null:b.options,answers:b.answers});
  return error?J({e:error.message},400):J({ok:true});
}
export async function DELETE(req){
  const u=await who(req);if(u?.role!=='admin')return J({e:'no'},403);
  const {id}=await req.json(),d=db(),{data:q}=await d.from('questions').select('stage').eq('id',id).single();
  if(await started(d,q.stage))return J({e:'This stage has started. Its questions are locked.'},400);
  await d.from('questions').delete().eq('id',id);
  return J({ok:true});
}
