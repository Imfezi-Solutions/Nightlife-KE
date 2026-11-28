import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const TABLES = [
  'profiles',
  'clubs',
  'social_posts',
  'post_comments',
  'post_reactions',
  'platform_ads',
  'advertiser_enquiries',
  'affiliate_links',
  'affiliate_visits',
  'affiliate_signups',
  'wallets',
  'wallet_transactions',
  'payment_intents',
] as const

export async function GET() {
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub
  if (!userId) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })

  const [{ data: assignment }, { data: assurance }] = await Promise.all([
    supabase.from('platform_admins').select('role').eq('user_id', userId).maybeSingle(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ])
  if (assignment?.role !== 'super_admin') return NextResponse.json({ error: 'Super Admin access required.' }, { status: 403 })
  if (assurance?.currentLevel !== 'aal2') return NextResponse.json({ error: 'Complete MFA before exporting data.' }, { status: 403 })

  const db = supabase as any
  const results = await Promise.all(TABLES.map(async (table) => {
    const orderColumn = table === 'affiliate_signups' ? 'signed_up_at' : 'created_at'
    const { data, error } = await db.from(table).select('*').order(orderColumn, { ascending: true }).limit(10000)
    if (error) throw new Error('Could not export ' + table + ': ' + error.message)
    return [table, data ?? []] as const
  }))

  const snapshot = {
    product: 'Nightlife KE',
    exported_at: new Date().toISOString(),
    exported_by: userId,
    format: 'json-data-snapshot-v1',
    tables: Object.fromEntries(results),
    exclusions: [
      'Private direct messages and club chat are deliberately excluded from this administrative export.',
      'Authentication users, passwords, MFA factors, session tokens, storage file bytes and database schema are not included.',
      'This is an application-data snapshot, not a complete Supabase disaster-recovery backup.',
      'Each table is capped at 10,000 rows; verify counts before relying on it for recovery.',
    ],
  }

  return new NextResponse(JSON.stringify(snapshot, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="nightlife-ke-data-snapshot.json"',
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
