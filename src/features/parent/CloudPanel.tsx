import { useState } from 'react'
import { account, sync, useCloud } from '../../lib/cloud'
import { useGameStore } from '../../lib/store'
import './cloud.css'
export function CloudPanel({ welcome = false }: { welcome?: boolean }) {
  const { email, message, busy, choice } = useCloud()
  const hasPin = useGameStore((s) => !!s.settings.pin)
  const [pin, setPin] = useState('')
  const [open, setOpen] = useState(false)
  if (!open && !email && welcome)
    return (
      <div className="cloud">
        <button onClick={() => setOpen(true)}>Logga in med familjekonto</button>
      </div>
    )
  return (
    <section className="parent-card cloud">
      <h3>Molnsparning</h3>
      <p aria-live="polite">{message}</p>
      <fieldset disabled={busy}>
        {email ? (
          <>
            {!welcome && <p>{email}</p>}
            {choice && (
              <>
                <p>
                  Den kopia du väljer ersätter den andra. Ändringar slås inte
                  ihop.
                </p>
                {!hasPin && (
                  <label>
                    Välj lokal PIN-kod (4 siffror)
                    <input
                      type="password"
                      autoComplete="new-password"
                      inputMode="numeric"
                      maxLength={4}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                    />
                  </label>
                )}
                <button
                  disabled={!hasPin && !/^\d{4}$/.test(pin)}
                  onClick={() => {
                    if (confirm('Ersätt lokala framsteg med molnets kopia?'))
                      void sync('cloud', pin)
                  }}
                >
                  Hämta från molnet
                </button>
                {!welcome && (
                  <button
                    onClick={() => {
                      if (
                        confirm(
                          'Ersätt molnets sparning med den här enhetens framsteg?',
                        )
                      )
                        void sync('local')
                    }}
                  >
                    Behåll denna enhets kopia
                  </button>
                )}
              </>
            )}
            <button onClick={() => void sync()}>Synkronisera nu</button>
            <button onClick={() => void account()}>Logga ut</button>
            <small>Vid utloggning finns spelet kvar på enheten.</small>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget)
              void account(
                String(form.get('email')).trim(),
                String(form.get('password')),
              )
            }}
          >
            <p>Logga in för att hämta eller spara familjens spel i Supabase.</p>
            <label>
              E-post
              <input
                required
                name="email"
                type="email"
                autoComplete="username"
              />
            </label>
            <label>
              Lösenord
              <input
                required
                name="password"
                type="password"
                autoComplete="current-password"
              />
            </label>
            <button type="submit">Logga in</button>
            {welcome && (
              <button type="button" onClick={() => setOpen(false)}>
                Stäng
              </button>
            )}
          </form>
        )}
      </fieldset>
    </section>
  )
}
