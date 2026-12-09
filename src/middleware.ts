import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/lib/supabase/database.types'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return response

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        Object.entries(headers ?? {}).forEach(([name, value]) => response.headers.set(name, value))
      },
    },
  })


  const { data } = await supabase.auth.getClaims()
  const user = data?.claims
  const referralCode = request.nextUrl.searchParams.get('ref')?.trim()
  const affiliateApplication = request.nextUrl.searchParams.get('affiliate') === '1'
  const affiliateDb = supabase as any
  if (referralCode && /^[a-z0-9_-]{3,80}$/i.test(referralCode)) {
    const { data: affiliate } = await affiliateDb.from('affiliate_links').select('id,code').eq('code', referralCode).eq('active', true).maybeSingle()
    if (affiliate) {
      await affiliateDb.from('affiliate_visits').insert({ affiliate_link_id: affiliate.id, landing_path: request.nextUrl.pathname })
      response.cookies.set('nightlife_ref', affiliate.code, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 })
    }
  }
  if (affiliateApplication) response.cookies.set('nightlife_affiliate_apply', '1', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 })
  const pathname = request.nextUrl.pathname
  const protectedPath = pathname.startsWith('/discover') || pathname.startsWith('/onboarding')
  if (protectedPath && !user) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = '/login'
    redirectUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(redirectUrl)
  }

  // A self-declaration permits discovery only. It never satisfies the separate
  // age_verifications checks enforced by club RPCs, room access, and wallet APIs.
  const declarationGatedPath = pathname.startsWith('/discover') || pathname.startsWith('/clubs') || pathname.startsWith('/wallet')
  if (declarationGatedPath && user?.sub) {
    const { data: declaration, error } = await supabase
      .from('age_declarations')
      .select('user_id')
      .eq('user_id', user.sub)
      .maybeSingle()

    if (error || !declaration) {
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/age-gate'
      redirectUrl.search = ''
      redirectUrl.searchParams.set('next', pathname + request.nextUrl.search)
      return NextResponse.redirect(redirectUrl)
    }
  }

  return response
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'] }
