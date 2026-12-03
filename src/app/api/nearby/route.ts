import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
 const supabase = await createClient()
 const { data: claims, error: authError } = await supabase.auth.getClaims()
 const userId = String(claims?.claims?.sub || '')
 if (authError || !userId) return NextResponse.json({ error: 'Sign in to use Nearby.' }, { status: 401 })
 const body = await request.json().catch(() => null)
 const latitude = Number(body?.latitude), longitude = Number(body?.longitude), radiusKm = Number(body?.radiusKm)
 const discoverable = body?.discoverable === true
 if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180 || ![1,5,10,25].includes(radiusKm)) {
  return NextResponse.json({ error: 'Invalid location or search radius.' }, { status: 400 })
 }
 const { data, error } = await (supabase as any).rpc('nearby_scan', { p_latitude: latitude, p_longitude: longitude, p_radius_km: radiusKm, p_discoverable: discoverable })
 if (error) return NextResponse.json({ error: 'Nearby scan is temporarily unavailable. Please try again.' }, { status: 500 })
 return NextResponse.json({ people: data?.people ?? [], clubs: data?.clubs ?? [] }, { headers: { 'Cache-Control': 'no-store' } })
}
