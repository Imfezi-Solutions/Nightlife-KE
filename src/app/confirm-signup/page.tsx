import ConfirmSignupButton from './confirm-signup-button'

export default async function ConfirmSignupPage({
  searchParams,
}: {
  searchParams: Promise<{ confirmation_url?: string }>
}) {
  const params = await searchParams
  let confirmationUrl = ''

  try {
    const candidate = new URL(params.confirmation_url ?? '')
    const redirectTo = candidate.searchParams.get('redirect_to') ?? ''
    const valid =
      candidate.protocol === 'https:' &&
      candidate.hostname === 'sauyklppapnsmxcifavq.supabase.co' &&
      candidate.pathname === '/auth/v1/verify' &&
      ['signup', 'email'].includes(candidate.searchParams.get('type') ?? '') &&
      redirectTo.startsWith('https://nightlife.co.ke/auth/callback')

    if (valid) confirmationUrl = candidate.toString()
  } catch {
    // Show the resend guidance when the email link is missing or malformed.
  }

  return (
    <main className="noise flex min-h-screen items-center justify-center px-5 py-12">
      <section className="glass w-full max-w-md rounded-[2rem] p-8 sm:p-10">
        <img src="/icons/nightlife-ke.svg" alt="" className="h-12 w-12 rounded-xl" />
        <p className="mt-10 text-xs font-bold uppercase tracking-[.25em] text-lime-300">Nightlife KE account</p>
        <h1 className="mt-3 text-3xl font-black">Confirm your email.</h1>
        <p className="mt-4 leading-7 text-zinc-300">
          One last step. Tap the button below to verify your email and continue setting up your profile.
        </p>
        {confirmationUrl ? (
          <ConfirmSignupButton confirmationUrl={confirmationUrl} />
        ) : (
          <div className="mt-7 rounded-xl border border-amber-300/20 bg-amber-300/10 p-4 text-sm leading-6 text-amber-100">
            This confirmation link is missing or no longer valid. Return to Nightlife KE, sign in if your account is already confirmed, or request a fresh confirmation email. Always use the newest email.
            <a href="/login" className="mt-4 block font-bold text-lime-300 underline">Return to Nightlife KE</a>
          </div>
        )}
        <p className="mt-8 text-xs leading-6 text-zinc-500">
          If you requested another confirmation email, use the newest message in your inbox. Older links may no longer work.
        </p>
      </section>
    </main>
  )
}
