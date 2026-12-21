import {db} from '../../../lib.js';

export async function GET(){
  try{
    const {error}=await db().from('stages').select('id').limit(1);
    if(error)return Response.json({ok:false},{status:503});
    return Response.json({ok:true});
  }catch{
    return Response.json({ok:false},{status:503});
  }
}
