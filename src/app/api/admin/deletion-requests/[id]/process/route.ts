import {NextResponse} from 'next/server'
import {createClient} from '@/lib/supabase/server'
import {createAdminClient} from '@/lib/supabase/admin'

export const runtime='nodejs'

async function removeUserFiles(admin:any,userId:string){
 const bucket=admin.storage.from('social-media')
 async function walk(prefix:string,depth:number):Promise<void>{
  if(depth>4)return
  const{data,error}=await bucket.list(prefix,{limit:1000})
  if(error)throw error
  const files:string[]=[]
  for(const item of data||[]){
   const path=prefix?prefix+'/'+item.name:item.name
   if(item.id===null){await walk(path,depth+1)}else{files.push(path)}
  }
  if(files.length){const{error:removeError}=await bucket.remove(files);if(removeError)throw removeError}
 }
 await walk(userId,0)
}

export async function POST(_request:Request,{params}:{params:Promise<{id:string}>}){
 const{id}=await params
 const session=await createClient()
 const{data:claims,error:claimsError}=await session.auth.getClaims()
 const actorId=String(claims?.claims?.sub||'')
 if(claimsError||!actorId)return NextResponse.json({error:'Sign in required.'},{status:401})
 const{data:assurance}=await session.auth.mfa.getAuthenticatorAssuranceLevel()
 if(assurance?.currentLevel!=='aal2')return NextResponse.json({error:'Complete administrator MFA before processing deletion.'},{status:403})
 const{data:assignment}=await session.from('platform_admins').select('role').eq('user_id',actorId).maybeSingle()
 if(assignment?.role!=='super_admin')return NextResponse.json({error:'Super Admin access required.'},{status:403})
 const admin=createAdminClient() as any
 const{data:request,error:requestError}=await admin.from('account_deletion_requests').select('id,user_id,reason,status').eq('id',id).maybeSingle()
 if(requestError||!request)return NextResponse.json({error:'Deletion request not found.'},{status:404})
 if(request.user_id===actorId)return NextResponse.json({error:'The owner account cannot be deleted through this workflow.'},{status:400})
 if(!['requested','reviewing'].includes(request.status))return NextResponse.json({error:'This request is not awaiting deletion.'},{status:409})
 const now=new Date().toISOString()
 const{error:auditError}=await admin.from('platform_audit_logs').insert({actor_id:actorId,action:'account_deletion_processed',target_type:'user_account',target_id:request.user_id,details:{request_id:request.id,reason:request.reason,started_at:now,method:'verified_user_request',mfa_level:assurance.currentLevel}})
 if(auditError)return NextResponse.json({error:'Could not create the required audit record. No account was deleted.'},{status:500})
 const{error:statusError}=await admin.from('account_deletion_requests').update({status:'completed',updated_at:now}).eq('id',request.id)
 if(statusError)return NextResponse.json({error:'Could not update deletion request. No account was deleted.'},{status:500})
 try{
  const{data:officialId,error:officialError}=await admin.rpc('get_official_profile_id')
  if(officialError||!officialId)throw new Error('Official owner account could not be resolved; no account data was deleted.')
  const{error:clubsError}=await admin.from('clubs').update({created_by:officialId}).eq('created_by',request.user_id)
  if(clubsError)throw clubsError
  const{error:djError}=await admin.from('dj_queue').update({added_by:officialId}).eq('added_by',request.user_id)
  if(djError)throw djError
  await removeUserFiles(admin,request.user_id)
  const{error:deleteError}=await admin.auth.admin.deleteUser(request.user_id)
  if(deleteError)throw deleteError
  return NextResponse.json({success:true,message:'Account and associated social-media files were deleted. The audit event remains in the platform audit log.'})
 }catch(error){
  await admin.from('account_deletion_requests').update({status:'reviewing',updated_at:new Date().toISOString()}).eq('id',request.id)
  await admin.from('platform_audit_logs').insert({actor_id:actorId,action:'account_deletion_failed',target_type:'user_account',target_id:request.user_id,details:{request_id:request.id,error:error instanceof Error?error.message:'Unknown deletion error'}})
  return NextResponse.json({error:'Deletion could not be completed. The request remains under review; check storage and database references.'},{status:500})
 }
}
