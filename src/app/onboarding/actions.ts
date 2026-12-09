'use server'

import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const profileSchema = z.object({ username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/), display_name: z.string().trim().min(2).max(50), bio: z.string().trim().max(240).optional().default(''), gender: z.enum(['male','female','rather_not_say']), county_id: z.coerce.number().int().min(1).max(47) })

export async function saveProfile(formData: FormData) {
  const parsed = profileSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) redirect('/onboarding?error=invalid')
  const supabase = await createClient()
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims()
  if (claimsError || !claimsData?.claims?.sub) redirect('/login')
  const avatar = formData.get('avatar')
  let avatar_url: string | undefined
  if (avatar instanceof File && avatar.size > 0) {
    if (!['image/jpeg','image/png','image/webp'].includes(avatar.type) || avatar.size > 5 * 1024 * 1024) redirect('/onboarding?error=avatar')
    const ext = avatar.type === 'image/png' ? 'png' : avatar.type === 'image/webp' ? 'webp' : 'jpg'
    const path = `${claimsData.claims.sub}/avatars/${crypto.randomUUID()}.${ext}`
    const { error: uploadError } = await supabase.storage.from('social-media').upload(path, avatar, { contentType: avatar.type, upsert: false })
    if (uploadError) redirect('/onboarding?error=avatar')
    avatar_url = supabase.storage.from('social-media').getPublicUrl(path).data.publicUrl
  }
  const { data: savedProfile, error } = await supabase.from('profiles').update({ ...parsed.data, ...(avatar_url ? { avatar_url } : {}), updated_at: new Date().toISOString() }).eq('id', claimsData.claims.sub).select('id,username,display_name').maybeSingle()
  if (error || !savedProfile || savedProfile.username !== parsed.data.username || savedProfile.display_name !== parsed.data.display_name) redirect('/onboarding?error=save')
  const cookieStore = await cookies()
  const affiliateDb = supabase as any
  const referralCode = cookieStore.get('nightlife_ref')?.value
  if (referralCode) {
    const { data: affiliate } = await affiliateDb.from('affiliate_links').select('id,owner_user_id').eq('code', referralCode).eq('active', true).maybeSingle()
    if (affiliate && affiliate.owner_user_id !== claimsData.claims.sub) {
      await affiliateDb.from('affiliate_signups').upsert({ affiliate_link_id: affiliate.id, user_id: claimsData.claims.sub }, { onConflict: 'affiliate_link_id,user_id' })
    }
    cookieStore.delete('nightlife_ref')
  }
  const isAffiliateApplication = cookieStore.get('nightlife_affiliate_apply')?.value === '1'
  if (isAffiliateApplication) {
    const { data: existingLink } = await affiliateDb.from('affiliate_links').select('id').eq('owner_user_id', claimsData.claims.sub).maybeSingle()
    if (!existingLink) {
      const code = `${parsed.data.username.toLowerCase().replace(/[^a-z0-9_-]/g, '')}-${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`
      const { error: affiliateError } = await affiliateDb.from('affiliate_links').insert({ owner_user_id: claimsData.claims.sub, code, label: parsed.data.display_name, active: true })
      if (affiliateError) redirect('/onboarding?error=affiliate')
    }
    cookieStore.delete('nightlife_affiliate_apply')
  }
  redirect(isAffiliateApplication ? '/affiliate' : '/community')
}
