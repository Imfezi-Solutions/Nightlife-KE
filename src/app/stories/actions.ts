'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

async function context() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub
  if (!userId) redirect('/login')
  return { db: supabase as any, userId: String(userId) }
}

export async function createStoryAction(formData: FormData) {
  const { db, userId } = await context()
  const body = String(formData.get('body') || '').trim()
  const visibility = String(formData.get('visibility') || 'public')
  const file = formData.get('media')
  if (body.length > 500 || !['public', 'followers'].includes(visibility)) redirect('/community?storyError=content')
  let mediaUrl: string | null = null
  let mediaType: 'image' | 'video' | null = null
  if (file instanceof File && file.size > 0) {
    const isImage = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)
    const isVideo = ['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type)
    if ((!isImage && !isVideo) || file.size > (isVideo ? 30 : 8) * 1024 * 1024) redirect('/community?storyError=media')
    const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || (isVideo ? 'mp4' : 'jpg')
    const path = userId + '/stories/' + crypto.randomUUID() + '.' + extension
    const { error: uploadError } = await db.storage.from('social-media').upload(path, file, { contentType: file.type })
    if (uploadError) redirect('/community?storyError=upload')
    mediaUrl = db.storage.from('social-media').getPublicUrl(path).data.publicUrl
    mediaType = isVideo ? 'video' : 'image'
  }
  if (!body && !mediaUrl) redirect('/community?storyError=content')
  const { error } = await db.from('social_stories').insert({
    user_id: userId, body, media_url: mediaUrl, media_type: mediaType,
    visibility, expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  })
  if (error) redirect('/community?storyError=save')
  revalidatePath('/community')
  redirect('/community?storyPosted=1')
}

export async function deleteStoryAction(formData: FormData) {
  const { db, userId } = await context()
  const storyId = String(formData.get('story_id') || '')
  if (storyId) await db.from('social_stories').delete().eq('id', storyId).eq('user_id', userId)
  revalidatePath('/community')
  redirect('/community')
}
