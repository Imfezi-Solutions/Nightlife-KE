'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function updateAffiliateProgramSettings(formData: FormData) {
  const supabase = await createClient()
  const { data: claims, error: claimsError } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub
  if (claimsError || !userId) redirect('/login?next=/admin')

  const { data: assignment } = await supabase
    .from('platform_admins')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle()

  if (assignment?.role !== 'super_admin') redirect('/')

  const commission = Number(formData.get('commission_kes'))
  if (!Number.isInteger(commission) || commission < 0 || commission > 10000) {
    redirect('/admin?affiliate_error=commission#affiliate-performance')
  }

  const { error } = await (supabase as any)
    .from('affiliate_program_settings')
    .update({
      enabled: formData.get('enabled') === 'on',
      allow_new_affiliates: formData.get('allow_new_affiliates') === 'on',
      commission_kes: commission,
      updated_at: new Date().toISOString(),
      updated_by: userId,
    })
    .eq('singleton', true)

  if (error) redirect('/admin?affiliate_error=save#affiliate-performance')
  revalidatePath('/admin')
  revalidatePath('/affiliate')
  redirect('/admin?affiliate_saved=1#affiliate-performance')
}
