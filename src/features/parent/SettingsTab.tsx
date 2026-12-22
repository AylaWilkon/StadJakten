import { forgetBaseline } from '../../lib/cloud'
import { CloudPanel } from './CloudPanel'
import { useEffect, useState } from 'react'
import { BigButton } from '../../components/BigButton'
import { Icon } from '../../components/icons'
import { playSound, unlockAudio } from '../../lib/sound'
import { useGameStore } from '../../lib/store'
import {
  listSwedishVoices,
  onVoicesChanged,
  previewVoice,
  stopVoice,
  unlockVoice,
} from '../../lib/voice'
import { useNav } from '../app/navigation'
import { InstallSection } from './InstallSection'
import { PinPad } from './PinPad'
import { Switch } from './Switch'
import './parent.css'

function ChangePin({ onDone }: { onDone: () => void }) {
  const setPin = useGameStore((s) => s.setPin)
  const [first, setFirst] = useState<string | null>(null)
  const [error, setError] = useState<string | undefined>()

  return (
    <div className="parent-card">
      <PinPad
        title={first === null ? 'Välj ny PIN-kod' : 'Skriv samma PIN igen'}
        error={error}
        onComplete={(pin) => {
          if (first === null) {
            setFirst(pin)
            setError(undefined)
          } else if (pin === first) {
            setPin(pin)
            onDone()
          } else {
            setFirst(null)
            setError('Koderna var inte likadana, försök igen')
          }
        }}
      />
      <BigButton variant="secondary" onClick={onDone}>
        Avbryt
      </BigButton>
    </div>
  )
}

function VoiceSection({ enabled }: { enabled: boolean }) {
  const voiceUri = useGameStore((s) => s.settings.voiceUri)
  const setSettings = useGameStore((s) => s.setSettings)
  const [voices, setVoices] = useState(() => listSwedishVoices())

  useEffect(() => {
    const refresh = () => setVoices(listSwedishVoices())
    refresh()
    const off = onVoicesChanged(refresh)
    return () => {
      off()
      stopVoice()
    }
  }, [])

  const saved = voiceUri !== null && voices.some((v) => v.uri === voiceUri)
  const missing = voiceUri !== null && voices.length > 0 && !saved

  const preview = (uri: string | null) => {
    unlockVoice()
    previewVoice(uri)
  }

  return (
    <fieldset className="parent-card parent-voice" disabled={!enabled}>
      <legend className="parent-section-title">Röst för egna texter</legend>
      <p className="parent-note">
        Spelets färdiga repliker har sin egen röst när ljudfilerna finns. Den
        här rösten läser dina egna uppdrag och belöningar, siffrorna i
        mattekluringarna och allt som saknar ljudfil.
      </p>
      {!enabled && (
        <p className="parent-note">
          Uppläsningen är avstängd. Slå på den för att välja röst.
        </p>
      )}
      {voices.length === 0 ? (
        <p className="parent-note" role="status">
          Den här enheten har ingen svensk röst. Titta efter röster eller
          talsyntes i enhetens inställningar.
        </p>
      ) : (
        <>
          {missing && (
            <p className="parent-warning" role="status">
              Rösten du valde finns inte på den här enheten. Den automatiska
              rösten används i stället.
            </p>
          )}
          <ul className="parent-voices">
            <li className="parent-voice-row">
              <label className="parent-voice-pick">
                <input
                  type="radio"
                  name="voice"
                  className="parent-radio"
                  checked={voiceUri === null || missing}
                  onChange={() => setSettings({ voiceUri: null })}
                />
                <span>
                  Automatiskt (rekommenderas)
                  <small className="parent-note">
                    {' '}
                    Appen väljer den bästa svenska rösten.
                  </small>
                </span>
              </label>
              <BigButton
                variant="secondary"
                aria-label="Provlyssna automatiska rösten"
                onClick={() => preview(null)}
              >
                Provlyssna
              </BigButton>
            </li>
            {voices.map((v) => (
              <li key={v.uri} className="parent-voice-row">
                <label className="parent-voice-pick">
                  <input
                    type="radio"
                    name="voice"
                    className="parent-radio"
                    checked={voiceUri === v.uri}
                    onChange={() => setSettings({ voiceUri: v.uri })}
                  />
                  <span>
                    {v.name}
                    <small className="parent-note">
                      {' '}
                      {v.local ? 'fungerar utan internet' : 'kräver internet'}
                    </small>
                  </span>
                </label>
                <BigButton
                  variant="secondary"
                  aria-label={`Provlyssna ${v.name}`}
                  onClick={() => preview(v.uri)}
                >
                  Provlyssna
                </BigButton>
              </li>
            ))}
          </ul>
        </>
      )}
    </fieldset>
  )
}

export function SettingsTab() {
  const speechOn = useGameStore((s) => s.settings.speechOn)
  const soundOn = useGameStore((s) => s.settings.soundOn)
  const setSettings = useGameStore((s) => s.setSettings)
  const resetAll = useGameStore((s) => s.resetAll)
  const [changingPin, setChangingPin] = useState(false)
  const [pinChanged, setPinChanged] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  return (
    <div>
      <CloudPanel />
      <InstallSection />

      <div className="parent-card">
        <Switch
          label="Uppläsning"
          note="Rösten läser bara när någon trycker på Lyssna. Den startar aldrig av sig själv."
          checked={speechOn}
          onChange={(v) => setSettings({ speechOn: v })}
        />
        <Switch
          label="Ljud och monsterläten"
          checked={soundOn}
          onChange={(v) => {
            setSettings({ soundOn: v })
            if (v) {
              unlockAudio()
              playSound('done')
            }
          }}
        />
      </div>

      <VoiceSection enabled={speechOn} />

      {changingPin ? (
        <ChangePin
          onDone={() => {
            setChangingPin(false)
            setPinChanged(true)
          }}
        />
      ) : (
        <div className="parent-card">
          <BigButton
            icon={<Icon name="key" size={30} />}
            variant="secondary"
            onClick={() => {
              setPinChanged(false)
              setChangingPin(true)
            }}
          >
            Byt PIN-kod
          </BigButton>
          {pinChanged && (
            <p role="status" className="parent-ok">
              <Icon name="check" size={26} /> PIN-koden är ändrad
            </p>
          )}
        </div>
      )}

      <div className="parent-card">
        {confirmReset ? (
          <>
            <p className="parent-warning">
              All data raderas lokalt: barn, monster och uppdrag. Molnkopian finns kvar.
            </p>
            <div className="parent-row">
              <BigButton
                variant="danger"
                onClick={() => {
                  forgetBaseline()
                  resetAll()
                  useNav.getState().home()
                }}
              >
                Ja, radera allt
              </BigButton>
              <BigButton
                variant="secondary"
                onClick={() => setConfirmReset(false)}
              >
                Avbryt
              </BigButton>
            </div>
          </>
        ) : (
          <BigButton
            icon={<Icon name="warning" size={30} />}
            variant="danger"
            onClick={() => setConfirmReset(true)}
          >
            Återställ allt
          </BigButton>
        )}
      </div>
    </div>
  )
}
