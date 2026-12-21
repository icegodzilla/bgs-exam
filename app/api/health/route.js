import {db} from '../../../lib.js';
export async function GET(){
  const k=process.env.SUPABASE_SERVICE_ROLE_KEY||'';
  const out={url:!!process.env.NEXT_PUBLIC_SUPABASE_URL,keyLength:k.length,keyStart:k.slice(0,6)};
  try{const {data,error}=await db().from('stages').select('id');out.stages=data?.length;out.error=error?.message||null}catch(e){out.crash=String(e.message)}
  return Response.json(out);
}
