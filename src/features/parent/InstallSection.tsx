import { useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { Icon } from '../../components/icons'
import { promptInstall, useInstall } from '../../lib/install'
import './parent.css'

const NOTES = {
  ios: 'På iPad och iPhone: tryck på Dela-knappen i Safari och välj Lägg till på hemskärmen.',
  insecure:
    'Den här adressen är inte säker (http), så webbläsaren kan inte installera spelet som en riktig app. Du kan lägga till en genväg: öppna webbläsarens meny och välj Lägg till på startskärmen. Spelet fungerar då bara när datorn som kör spelet är igång.',
  manual:
    'Öppna webbläsarens meny och välj Installera app eller Lägg till på startskärmen.',
} as const

export function InstallSection() {
  const state = useInstall()
  const [accepted, setAccepted] = useState(false)

  const installed = state === 'installed' || accepted

  return (
    <div className="parent-card">
      <h2 className="parent-section-title">Installera som app</h2>
      {installed ? (
        <p role="status" className="parent-ok">
          <Icon name="check" size={26} /> Spelet är installerat på den här
          enheten.
        </p>
      ) : state === 'ready' ? (
        <>
          <p className="parent-note">
            Då hamnar spelet på hemskärmen och öppnas i helskärm, som en vanlig
            app.
          </p>
          <BigButton
            icon={<Icon name="plus" size={30} />}
            onClick={async () => {
              if ((await promptInstall()) === 'accepted') setAccepted(true)
            }}
          >
            Installera appen
          </BigButton>
        </>
      ) : (
        <p className="parent-note">{NOTES[state]}</p>
      )}
    </div>
  )
}
