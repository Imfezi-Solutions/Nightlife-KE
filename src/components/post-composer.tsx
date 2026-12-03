'use client'

import { useState } from 'react'
import { postAction } from '@/app/social/actions'

export default function PostComposer() {
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')
  const [selectedName, setSelectedName] = useState('')

  function onMediaChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const file = input.files?.[0]
    setError('')
    setSelectedName(file?.name || '')
    if (!file || !file.type.startsWith('video/')) {
      setChecking(false)
      return
    }
    if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type)) {
      input.value = ''
      setSelectedName('')
      setError('Choose an MP4, WebM or MOV video.')
      return
    }
    if (file.size > 60 * 1024 * 1024) {
      input.value = ''
      setSelectedName('')
      setError('Videos must be 60 MB or smaller.')
      return
    }
    setChecking(true)
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url)
      setChecking(false)
      if (video.duration > 60) {
        input.value = ''
        setSelectedName('')
        setError('Videos must be 60 seconds or shorter.')
      }
    }
    video.onerror = () => {
      URL.revokeObjectURL(url)
      setChecking(false)
      input.value = ''
      setSelectedName('')
      setError('This video could not be checked. Try an MP4 or WebM file.')
    }
    video.src = url
  }

  return (
    <form action={postAction} encType="multipart/form-data" className="glass rounded-2xl p-5">
      <label className="block text-sm font-semibold">Share something with the community
        <textarea name="body" maxLength={3000} rows={3} placeholder="What's on your mind?" className="mt-3 w-full resize-y rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:border-lime-300" />
      </label>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="cursor-pointer rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300">
            Add photo or video
            <input type="file" name="media" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" onChange={onMediaChange} className="sr-only" />
          </label>
          <select name="visibility" className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-xs text-zinc-300">
            <option value="public">Everyone</option>
            <option value="followers">Followers</option>
          </select>
        </div>
        <button disabled={checking || !!error} className="rounded-xl bg-lime-300 px-5 py-3 text-sm font-bold text-black disabled:cursor-not-allowed disabled:opacity-50">
          {checking ? 'Checking video…' : 'Publish post'}
        </button>
      </div>
      {selectedName && <p className="mt-3 text-xs text-zinc-400">Selected: {selectedName}</p>}
      <p className="mt-2 text-xs text-zinc-500">Photos up to 10 MB. Videos up to 60 seconds and 60 MB.</p>
      {error && <p role="alert" className="mt-2 text-xs text-red-300">{error}</p>}
    </form>
  )
}
