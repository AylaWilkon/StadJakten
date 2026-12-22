import { createClient } from '@supabase/supabase-js'
import { create } from 'zustand'
import { useGameStore as game } from './store'
import { decide, schema, snapshot, type Save } from './saveData'
import { isValidPin } from './game/pin'
const db = createClient(
  'https://sgzfoadeeujkqxgvasex.supabase.co',
  'sb_publishable_3JXO99XsXrd-f9pykhPmdQ_3rcxkX9V',
  { auth: { detectSessionInUrl: false } },
)
type Status = { email: string; message: string; busy: boolean; choice: boolean }
export const useCloud = create<Status>(() => ({
  email: '',
  message: 'Endast lokal sparning',
  busy: false,
  choice: false,
}))
const update = useCloud.setState
const key = 'stadjakten.cloud.base'
let applying = false
let stale = false
export function forgetBaseline() {
  localStorage.removeItem(key)
  pending = undefined
  update({ choice: false })
}
let pending:
  { uid: string; remote: Save; revision: number; local: string } | undefined
let timer: number
function schedule() {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => void sync(), 800)
}
function restore(data: Save, pin: string) {
  if (!isValidPin(pin)) throw Error()
  const { children, chores, bosses, completions, puzzleResults, settings } =
    data
  applying = true
  try {
    game.setState({
      children,
      chores,
      bosses,
      completions,
      puzzleResults,
      settings: { ...settings, pin },
    })
  } finally {
    applying = false
  }
}
export async function sync(
  action: 'auto' | 'local' | 'cloud' = 'auto',
  pin = '',
) {
  if (useCloud.getState().busy) return
  if (stale) {
    update({
      message:
        'En annan flik har ändrat spelet. Ladda om sidan innan du fortsätter.',
    })
    return
  }
  if (!navigator.onLine) {
    update({ message: 'Offline · sparar lokalt' })
    return
  }
  update({ busy: true, message: 'Synkroniserar…' })
  try {
    const {
      data: { session },
      error,
    } = await db.auth.getSession()
    if (error) throw error
    if (!session) {
      update({
        email: '',
        message: 'Endast lokal sparning · logga in för molnsparning',
        choice: false,
      })
      return
    }
    const uid = session.user.id
    update({ email: session.user.email || 'Familjekonto' })
    const meta = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (meta && meta.uid !== uid) {
      update({ message: 'Logga in med det ursprungliga familjekontot.' })
      return
    }
    const { data: row, error: readError } = await db
      .from('game_saves')
      .select('game_data,revision')
      .eq('user_id', uid)
      .maybeSingle()
    if (readError || stale) throw Error()
    const remote = row ? schema.parse(row.game_data) : null
    const local = snapshot(game.getState())
    const base = meta?.base ?? null
    let mode = decide(local, remote, base)
    if (action !== 'auto') {
      if (
        !pending ||
        pending.uid !== uid ||
        pending.revision !== row?.revision ||
        pending.local !== JSON.stringify(local)
      ) {
        update({
          message: 'Sparningen ändrades. Kontrollera igen.',
          choice: false,
        })
        return
      }
      mode = action === 'cloud' ? 'pull' : 'push'
    }
    pending = undefined
    update({ choice: false })
    if (mode === 'empty') {
      update({ message: 'Ansluten · starta spelet för att spara' })
      return
    }
    if (mode === 'conflict' || mode === 'restore') {
      if (remote && row)
        pending = {
          uid,
          remote,
          revision: row.revision,
          local: JSON.stringify(local),
        }
      update({
        choice: !!pending,
        message: remote
          ? 'Molnet har en annan sparning för ' +
            remote.children.map((c) => c.name).join(', ') +
            '.'
          : 'Molnsparningen saknas. Synkronisering pausad.',
      })
      return
    }
    let saved = local
    if (mode === 'pull' && remote) {
      restore(remote, game.getState().settings.pin ?? pin)
      saved = remote
    } else if ((mode === 'push' || mode === 'insert') && local) {
      const table = db.from('game_saves')
      const query =
        mode === 'insert'
          ? table.insert({ user_id: uid, game_data: local })
          : table
              .update({ game_data: local })
              .eq('user_id', uid)
              .eq('revision', row!.revision)
      const result = await query.select('revision').single()
      if (result.error || !result.data) throw Error()
    }
    if (stale || !game.getState().isSetUp()) return
    localStorage.setItem(
      key,
      JSON.stringify({ uid, base: JSON.stringify(saved) }),
    )
    if (JSON.stringify(snapshot(game.getState())) !== JSON.stringify(saved)) {
      schedule()
      return
    }
    update({ message: 'Synkroniserad' })
  } catch {
    update({
      message:
        'Synkroniseringsfel · kontrollera anslutning och lagringsutrymme. Försöker igen.',
    })
  } finally {
    update({ busy: false })
  }
}
export async function account(email?: string, password?: string) {
  if (useCloud.getState().busy) return
  update({ busy: true })
  try {
    const result =
      email && password
        ? await db.auth.signInWithPassword({ email, password })
        : await db.auth.signOut({ scope: 'local' })
    if (result.error) throw result.error
    update({
      choice: false,
      busy: false,
      email: email ?? '',
      message: 'Endast lokal sparning',
    })
    if (email) await sync()
  } catch {
    update({
      busy: false,
      message:
        'Kunde inte logga in eller ut. Kontrollera uppgifter och anslutning.',
    })
  }
}
export function startCloud() {
  window.addEventListener('storage', (e) => {
    if (e.key === 'stadjakten' || e.key === key || e.key === null) {
      stale = true
      update({
        message:
          'En annan flik har ändrat spelet. Ladda om sidan innan du fortsätter.',
      })
    }
  })
  game.subscribe(() => {
    if (!applying && useCloud.getState().email) {
      update({ message: 'Väntar på synkronisering' })
      schedule()
    }
  })
  db.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT')
      update({
        email: '',
        choice: false,
        message: 'Utloggad · lokala uppgifter finns kvar',
      })
    if (session) {
      update({ email: session.user.email || 'Familjekonto' })
      schedule()
    }
  })
  const refresh = () => {
    if (useCloud.getState().email && !document.hidden) void sync()
  }
  window.addEventListener('online', refresh)
  window.addEventListener('offline', () =>
    update({ message: 'Offline · sparar lokalt' }),
  )
  document.addEventListener('visibilitychange', refresh)
  window.setInterval(refresh, 60000)
}
