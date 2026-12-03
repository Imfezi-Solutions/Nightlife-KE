'use client'

import { useState } from 'react'

export default function ConfirmSignupButton({ confirmationUrl }: { confirmationUrl: string }) {
  const [opening, setOpening] = useState(false)

  return (
    <button
      type="button"
      disabled={opening}
      onClick={() => {
        setOpening(true)
        window.location.assign(confirmationUrl)
      }}
      className="mt-8 w-full rounded-xl bg-lime-300 px-5 py-4 font-bold text-black disabled:opacity-60"
    >
      {opening ? 'Confirming…' : 'Confirm email'}
    </button>
  )
}
