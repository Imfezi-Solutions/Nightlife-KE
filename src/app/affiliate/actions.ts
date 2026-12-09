'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function activateAffiliate() {
  const supabase = await createClient()
  const { data: claims, error: claimsError } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub
  if (claimsError || !userId) redirect('/login?next=/affiliate')

  const db = supabase as any
  const { data: programme } = await db.from('affiliate_program_settings').select('enabled,allow_new_affiliates').eq('singleton', true).maybeSingle()
  if (!programme?.enabled) redirect('/affiliate?error=paused')
  const { data: existing, error: lookupError } = await db
    .from('affiliate_links')
    .select('id,active')
    .eq('owner_user_id', userId)
    .maybeSingle()

  if (lookupError) redirect('/affiliate?error=lookup')

  // Reuse an existing affiliate record and referral code so past attribution is preserved.
  if (existing) {
    if (!existing.active) {
      const { error } = await db.from('affiliate_links').update({ active: true }).eq('id', existing.id)
      if (error) redirect('/affiliate?error=activate')
    }
    redirect('/affiliate')
  }

  if (!programme.allow_new_affiliates) redirect('/affiliate?error=closed')

  const { data: profile } = await db
    .from('profiles')
    .select('username,display_name')
    .eq('id', userId)
    .maybeSingle()

  if (!profile?.username) redirect('/onboarding')

  const base = String(profile.username).toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 24) || 'member'
  const code = `${base}-${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`
  const { error: insertError } = await db.from('affiliate_links').insert({
    owner_user_id: userId,
    code,
    label: profile.display_name || profile.username,
    active: true,
  })

  if (insertError) redirect('/affiliate?error=create')
  redirect('/affiliate')
}


export async function saveAffiliatePayoutPhone(formData: FormData) {
  const supabase = await createClient()
  const { data: claims, error: claimsError } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub
  if (claimsError || !userId) redirect('/login?next=/affiliate')

  const phone = String(formData.get('payout_phone') || '').trim()
  if (!phone) redirect('/affiliate?error=phone')
  const { error } = await (supabase as any).rpc('set_affiliate_payout_phone', { p_phone: phone })
  if (error) redirect('/affiliate?error=phone')
  redirect('/affiliate?saved=phone')
}
