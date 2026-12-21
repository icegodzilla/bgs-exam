import {db,who,J,ctx,passed} from '../../../lib.js';
export async function GET(req){
  const u=await who(req);if(!u)return J({e:'auth'},401);
  const d=db(),c=await ctx(d),now=Date.now();
  if(now>=+new Date(c.S[3].starts_at))return J({locked:true});
  if(now<+new Date(c.S[2].ends_at)+36e5)return J({rows:[]});
  const {data:A}=await d.from('attempts').select('user_id,stage,score,submitted_at,profiles(name)').in('stage',[1,2]);
  const by={};A.forEach(a=>{(by[a.user_id]??={id:a.user_id,name:a.profiles.name})[a.stage]=a});
  const rows=Object.values(by).filter(r=>passed(c,r[1])&&passed(c,r[2])).map(r=>({id:r.id,name:r.name,score:r[1].score+r[2].score})).sort((x,y)=>y.score-x.score);
  if(!rows.some(r=>r.id===u.id))return J({rows:[]});
  return J({rows:rows.map(({name,score})=>({name,score})),total:(c.T[1]||0)+(c.T[2]||0)});
}
