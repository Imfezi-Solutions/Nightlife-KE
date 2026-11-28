import {NextRequest,NextResponse} from 'next/server'
import {createClient} from '@/lib/supabase/server'

export async function GET(request:NextRequest,{params}:{params:Promise<{code:string}>}){
  const{code}=await params
  const db=await createClient()
  const{data:link}=await(db as any).from('affiliate_links').select('id,active').eq('code',code).maybeSingle()
  const destination=new URL('/community',request.url)
  const response=NextResponse.redirect(destination)
  if(link?.active){
    await(db as any).from('affiliate_visits').insert({affiliate_link_id:link.id,landing_path:'/community'})
    response.cookies.set('nightlife_ref',code,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',maxAge:60*60*24*30})
  }
  return response
}
