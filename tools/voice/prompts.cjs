// The game's lines with ElevenLabs direction tags. The tags are only for the
// voice: the game shows the text without them. Writes tools/voice/work/prompts.json.
// Run from the repo root: node tools/voice/prompts.cjs
// No shouting tags: louder delivery hurt the ears in earlier tests.
const fs = require('fs')
const path = require('path')
const WORK = path.join(__dirname, 'work')
const src = fs.readFileSync(
  path.join(__dirname, '../../src/lib/voice/lines.ts'),
  'utf8',
)
const body = src.slice(
  src.indexOf('{', src.indexOf('export const LINES')),
  src.indexOf('} as const') + 1,
)
// Reads the game's own lines file, never outside input.
// oxlint-disable-next-line no-eval
const LINES = eval('(' + body + ')')

// key -> leading tag, or a function giving the whole prompt
const T = {
  'who.prompt': '[excited]',
  'pet.egg.empty': (t) => t.replace('Psst! ', '[whispering] Psst! [excited] '),
  'pet.egg.treats': '[excited]',
  'pet.happy': '[happy]',
  'pet.hungry.treats': (t) =>
    '[playful] ' + t.replace('Dra ett', '[giggles] Dra ett'),
  'pet.hungry.empty': '[playful]',
  'pet.sleeping.treats': (t) =>
    '[whispering] ' + t.replace('Ge det', '[playful] Ge det'),
  'pet.sleeping.empty': (t) =>
    '[whispering] ' + t.replace('Gör ett', '[playful] Gör ett'),
  'evolve.1': (t) =>
    '[whispering] ' + t.replace('krasch!', '[excited] krasch! [laughs]'),
  'evolve.2': '[amazed]',
  'evolve.3': '[excited]',
  'evolve.4': '[proud]',
  'chores.prompt': '[cheerful]',
  'chores.empty': '[surprised]',
  'chores.allDone.banner': '[happy]',
  'chores.allDone.party': '[excited]',
  'praise.1': '[cheerful]',
  'praise.2': '[excited]',
  'praise.3': '[warmly]',
  'praise.4': '[playful]',
  'praise.5': '[proud]',
  'chore.badda-sangen.how': '[cheerful]',
  'chore.badda-sangen.done': '[proud]',
  'chore.smutsiga-klader-i-tvattkorgen.how': '[curious]',
  'chore.smutsiga-klader-i-tvattkorgen.done': '[playful]',
  'chore.borsta-tanderna.how': '[playful]',
  'chore.borsta-tanderna.done': '[happy]',
  'chore.vattna-blommorna.how': '[curious]',
  'chore.vattna-blommorna.done': '[playful]',
  'chore.dammsuga-mitt-rum.done': '[playful]',
  'chore.para-ihop-strumpor.how': '[curious]',
  'chore.ga-ut-med-pappersatervinningen.done': '[playful]',
  'puzzle.arrived': (t) => t.replace('Psst! ', '[whispering] Psst! [excited] '),
  'puzzle.prompt': '[curious]',
  'puzzle.again.1': '[warmly]',
  'puzzle.again.2': '[warmly]',
  'puzzle.again.3': '[warmly]',
  'puzzle.solved.1': '[excited]',
  'puzzle.solved.2': '[cheerful]',
  'puzzle.solved.3': '[happy]',
  'puzzle.reward': '[playful]',
  'puzzle.late': '[surprised]',
  'puzzle.none': '[curious]',
  'boss.half': '[excited]',
  'boss.almost': '[excited]',
  'boss.won': '[excited]',
  'boss.after': (t) =>
    '[happy] ' + t.replace('spännande!', '[whispering] spännande!'),
  'boss.hid': '[playful]',
  'boss.none': (t) =>
    '[calm] ' + t.replace('spännande!', '[whispering] spännande!'),
  'boss.reward': '[excited]',
  'boss.charged': (t) =>
    '[excited] ' +
    t
      .replace('Tryck på', '[playful] Tryck på')
      .replace('Plopp, plopp!', '[giggles] Plopp, plopp!'),
  'boss.recharge': (t) =>
    '[warmly] ' + t.replace('Gör ett', '[cheerful] Gör ett'),
  'chest.ready': '[excited]',
  'chest.opened': '[excited]',
}
const out = Object.entries(LINES).map(([key, text]) => {
  let tag = T[key]
  if (!tag) {
    if (key.startsWith('boss.intro.'))
      tag = (t) =>
        '[gasps] ' + t.replace('Plopp, plopp!', '[giggles] Plopp, plopp!')
    else if (key.endsWith('.done')) tag = '[happy]'
    else tag = '[cheerful]'
  }
  const prompt = typeof tag === 'function' ? tag(text) : tag + ' ' + text
  return { key, text, prompt }
})
fs.mkdirSync(WORK, { recursive: true })
fs.writeFileSync(path.join(WORK, 'prompts.json'), JSON.stringify(out, null, 1))
console.log(
  out.length,
  'lines,',
  out.reduce((n, o) => n + o.prompt.length, 0),
  'characters with tags',
)
