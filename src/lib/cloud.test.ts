import { useGameStore as game, PET_COLORS } from './store'
import { snapshot, type Save } from './saveData'
import { sync, useCloud, account } from './cloud'
const db = vi.hoisted(() => ({
  auth: { getSession: vi.fn(), signInWithPassword: vi.fn(), signOut: vi.fn() },
  from: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  single: vi.fn(),
  maybeSingle: vi.fn(),
}))
vi.mock('@supabase/supabase-js', () => ({ createClient: () => db }))
function create() {
  game.getState().setPin('1234')
  game
    .getState()
    .addChild({
      name: 'Test',
      color: PET_COLORS[0],
      species: 'dammis',
      petName: 'M',
    })
  game.getState().ensureWeeklyBoss()
  return snapshot(game.getState())!
}
function remote(data: Save, revision = 1) {
  db.maybeSingle.mockResolvedValue({ data: { game_data: data, revision } })
}
beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  game.getState().resetAll()
  db.auth.getSession.mockResolvedValue({
    data: { session: { user: { id: 'a', email: 'a@example.org' } } },
  })
  db.maybeSingle.mockResolvedValue({ data: null })
  db.single.mockResolvedValue({ data: { revision: 1 } })
})
it('inserts the existing game without the local PIN on login and retains it on logout', async () => {
  const data = create()
  db.auth.signInWithPassword.mockResolvedValue({})
  db.auth.signOut.mockResolvedValue({})
  await account('a@example.org', 'example')
  expect(db.insert).toHaveBeenCalledWith({ user_id: 'a', game_data: data })
  expect(data.settings).not.toHaveProperty('pin')
  await account()
  expect(snapshot(game.getState())).toEqual(data)
  expect(useCloud.getState().email).toBe('')
})
it('requires a local PIN to restore on a fresh device', async () => {
  const data = create()
  remote(data)
  game.getState().resetAll()
  await sync()
  expect(useCloud.getState().choice).toBe(true)
  await sync('cloud', '4567')
  expect(game.getState().checkPin('4567')).toBe(true)
  expect(snapshot(game.getState())).toEqual(data)
})
it('pulls cloud changes and guards subsequent writes with the revision', async () => {
  const data = create()
  await sync()
  data.settings.soundOn = false
  remote(data, 4)
  await sync()
  expect(game.getState().settings.soundOn).toBe(false)
  game.getState().setSettings({ speechOn: false })
  db.single.mockResolvedValue({ error: true })
  await sync()
  expect(db.eq).toHaveBeenCalledWith('revision', 4)
  expect(useCloud.getState().message).toContain('fel')
})
it('does not silently replace divergent or newly changed saves', async () => {
  const data = create()
  await sync()
  data.settings.soundOn = false
  remote(data, 2)
  game.getState().setSettings({ speechOn: false })
  await sync()
  expect(useCloud.getState().choice).toBe(true)
  remote(data, 3)
  await sync('local')
  expect(db.update).not.toHaveBeenCalled()
  expect(game.getState().settings.soundOn).toBe(true)
})
it('keeps offline changes and syncs after reconnection', async () => {
  create()
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  await sync()
  expect(db.from).not.toHaveBeenCalled()
  online.mockRestore()
  await sync()
  expect(db.insert).toHaveBeenCalledOnce()
})
