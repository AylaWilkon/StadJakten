/**
 * Everything the game says out loud, in one place.
 *
 * Rules (docs/SPELDESIGN.md section 8):
 * - Playful and fun: short sentences, sound words and exclamations. Never a
 *   calm reading voice.
 * - Praise what the child did and what it led to, not what the child is.
 * - Help the child forward. Never guilt, stress, comparisons or threats.
 * - Everything here is the narrator. Monsters never talk.
 * - Nothing is spoken by itself, only when someone presses listen.
 * - No names (children, monsters): these lines become audio files.
 * - Write numbers as words, and only use words a 5-year-old knows.
 *
 * Every line has a matching audio file named after its id. Changing a text
 * means its audio file must be generated again.
 */
export const LINES = {
  // Hallen
  'who.prompt': 'Hallå, hallå! Vem kommer där? Tryck på din dörr, så kör vi!',

  // Monstrets rum. Monstren pratar inte: de låter och visar bilder i en
  // tankebubbla. De här raderna är hjälp från berättaren.
  'pet.egg.empty':
    'Psst! I ägget sover ett litet monster. Gör ett uppdrag, så får du godis som hjälper det att kläckas!',
  'pet.egg.treats':
    'Jippi, du har godis! Dra det till ägget, så hjälper du monstret att kläckas.',
  'pet.happy': 'Mmm, monstret är glatt och mätt. Klappa det lite, det kittlas!',
  'pet.hungry.treats':
    'Kurr, kurr! Hör du? Monstrets mage morrar. Dra ett godis från skålen, snabbt!',
  'pet.hungry.empty':
    'Kurr, kurr! Monstret är hungrigt. Gör ett uppdrag, så får du godis att ge det!',
  'pet.sleeping.treats':
    'Sch, monstret snarkar. Ge det ett godis, så vaknar det!',
  'pet.sleeping.empty':
    'Sch, monstret snarkar. Gör ett uppdrag, så får du godis att väcka det med!',

  // Monstret växer
  'evolve.1':
    'Knack, knack... krasch! Ägget kläcktes! Säg hej till ditt nya monster!',
  'evolve.2':
    'Oj, oj, oj! Monstret har vuxit! Det är all din hjälp som gör det.',
  'evolve.3':
    'Wow, nu är monstret stort! Det växte lite varje gång du hjälpte till.',
  'evolve.4':
    'Tadaa! Titta så stort monstret är! Nu är det en riktig mästare, och det är tack vare all din hjälp!',

  // Tvättlinan
  'chores.prompt':
    'Titta, dina uppdrag hänger på linan! Välj ett och gör det. När du är klar, tryck på lappen!',
  'chores.empty':
    'Oj, linan är tom i dag! Fråga en vuxen om ni ska hitta på något kul tillsammans.',
  'chores.allDone.banner': 'Alla uppdrag är klara! Nu får du vila. Skönt!',
  'chores.allDone.party':
    'Hurra! Alla dagens uppdrag är klara! Du höll på ända till slutet. Här får du ett extra godis!',

  // Beröm för egna uppdrag (och som variation)
  'praise.1': 'Klart! Tack för att du hjälpte till!',
  'praise.2': 'Jippi! Du gjorde hela uppdraget. Det märks här hemma!',
  'praise.3': 'Tack för hjälpen! Nu blev det lättare för alla. Toppen!',
  'praise.4': 'Puh! Du tog i och blev klar. Hur känns det?',
  'praise.5': 'Tadaa! Titta vad du har gjort! Nu blev det fint här.',

  // Uppdragen: så börjar man, och beröm för just det man gjorde
  'chore.badda-sangen.how':
    'Bädda sängen! Dra upp täcket och lägg kudden överst. Fluffa, fluffa!',
  'chore.badda-sangen.done':
    'Tadaa! Sängen är bäddad. Den ser så mjuk ut att jag vill hoppa i den. Boing!',
  'chore.plocka-upp-leksakerna.how':
    'Plocka upp leksakerna! Börja med en sort, till exempel alla klossar.',
  'chore.plocka-upp-leksakerna.done':
    'Hurra, leksakerna har kommit hem! Nu är de lätta att hitta nästa gång.',
  'chore.smutsiga-klader-i-tvattkorgen.how':
    'Smutsiga kläder i tvättkorgen! Kika på golvet och på stolen. Hittar du någon strumpa?',
  'chore.smutsiga-klader-i-tvattkorgen.done':
    'Plopp, ner i korgen! Snart blir kläderna rena och mjuka igen.',
  'chore.duka-bordet.how':
    'Duka bordet! Räkna hur många som ska äta, och ställ fram en tallrik var. Behövs det vassa knivar hjälper en vuxen till.',
  'chore.duka-bordet.done':
    'Bordet är dukat! Nu kan alla sätta sig och äta. Smaklig måltid!',
  'chore.duka-av-efter-maten.how':
    'Duka av efter maten! Bär en sak i taget. En vuxen tar det som är varmt, tungt eller vasst.',
  'chore.duka-av-efter-maten.done':
    'Bordet är tomt! Tack, det var en jättehjälp!',
  'chore.borsta-tanderna.how':
    'Borsta tänderna! Uppe och nere, fram och bak. Skrubb, skrubb! Be en vuxen hjälpa till på slutet.',
  'chore.borsta-tanderna.done':
    'Bling! Nu är tänderna rena och blanka. Visa ett stort leende!',
  'chore.stalla-skorna-pa-plats.how':
    'Ställ skorna på plats! Hitta två som hör ihop och ställ dem bredvid varandra.',
  'chore.stalla-skorna-pa-plats.done':
    'Skorna står på rad! Då hittar du dem lätt nästa gång.',
  'chore.vattna-blommorna.how':
    'Vattna blommorna! Känn på jorden först. Är den torr? Då vill blomman ha lite vatten.',
  'chore.vattna-blommorna.done':
    'Glugg, glugg! Blommorna har fått dricka. Nu kan de växa sig stora.',
  'chore.plocka-ur-diskmaskinen.how':
    'Plocka ur besticken! Be en vuxen ta bort de vassa knivarna först. Sen lägger du skedar för sig och gafflar för sig.',
  'chore.plocka-ur-diskmaskinen.done':
    'Klirr, klirr! Besticken ligger på plats. Du sorterade allihop!',
  'chore.dammsuga-mitt-rum.how':
    'Dammsug ditt rum! Plocka först undan småsaker från golvet. Börja sen längst in i rummet.',
  'chore.dammsuga-mitt-rum.done':
    'Brum, brum! Nu är golvet rent. Känn så skönt det är under fötterna!',
  'chore.para-ihop-strumpor.how':
    'Para ihop strumpor! Leta efter två som ser likadana ut.',
  'chore.para-ihop-strumpor.done':
    'Strumporna har hittat sina kompisar! Du tittade riktigt noga.',
  'chore.ga-ut-med-pappersatervinningen.how':
    'Gå ut med pappret! Gör det tillsammans med en vuxen.',
  'chore.ga-ut-med-pappersatervinningen.done':
    'Hej då, papper! Nu kan det bli något nytt. Tack för hjälpen!',
  'chore.hamta-ved.how':
    'Hämta ved! Bär några vedträn i taget, inte för många. Fråga en vuxen var veden ska ligga.',
  'chore.hamta-ved.done':
    'Duns, duns! Veden ligger på plats. Nu kan det bli varmt och mysigt!',

  // Kluringar: matte och quiz
  'puzzle.arrived':
    'Psst! Det har kommit ett kuvert med en kluring! Öppna det om du vill.',
  'puzzle.prompt':
    'Hmm, en kluring! Titta noga och välj ett svar. Du får testa hur många gånger du vill.',
  'puzzle.again.1': 'Hoppsan! Inte riktigt. Titta på ledtråden och testa igen!',
  'puzzle.again.2': 'Bra försök! Ledtråden kan hjälpa dig vidare.',
  'puzzle.again.3': 'Nästan! Ta den tid du behöver, du klarar det.',
  'puzzle.solved.1': 'Jaaa, rätt! Du tänkte och tänkte, och så knäckte du den!',
  'puzzle.solved.2': 'Där satt den! Nu vet du lite mer.',
  'puzzle.solved.3':
    'Du hittade svaret! Vill du berätta för någon hur du tänkte?',
  'puzzle.reward': 'Här är ett godis till ditt monster. Mums!',
  'puzzle.late':
    'Oj, den här kluringen är gammal eller har bytts ut. Kika på tvättlinan, där finns det kanske en ny!',
  'puzzle.none': 'Hmm, här finns ingen kluring just nu.',

  // Vinden: veckans boss
  'boss.intro.dammrattekungen':
    'Hjälp! Dammråttekungen har flyttat in på vinden! Varje uppdrag ni gör blir bubblor som gör honom ren. Plopp, plopp!',
  'boss.intro.smulfursten':
    'Hjälp! Smulfursten har flyttat in på vinden, och det smular överallt! Varje uppdrag ni gör blir bubblor. Plopp, plopp!',
  'boss.intro.strumptrollet':
    'Hjälp! Strumptrollet har flyttat in på vinden! Strumpor överallt, till och med i taklampan! Varje uppdrag ni gör blir bubblor. Plopp, plopp!',
  'boss.intro.lerklumpen':
    'Hjälp! Lerklumpen har flyttat in på vinden, och det är lera överallt! Varje uppdrag ni gör blir bubblor. Plopp, plopp!',
  'boss.half': 'Titta, det börjar glittra på vinden! Ni hjälps åt så bra.',
  'boss.almost': 'Nästan helt rent! Bara lite till, ni klarar det!',
  'boss.won':
    'Hurra, hurra, hurra! Vinden är skinande ren, och ni gjorde det tillsammans! En skattkista väntar på er var.',
  'boss.after':
    'Så fint det är på vinden nu! På måndag händer något nytt... spännande!',
  'boss.hid':
    'Förra veckans gäst smög iväg och gömde sig. Det gör ingenting! Nu har en ny flyttat in.',
  'boss.none':
    'Det är tyst och lugnt på vinden. På måndag händer något nytt... spännande!',
  'boss.charged':
    'Ditt monster är fullt av bubblor! Tryck på monstret, så blåser det iväg dem. Plopp, plopp!',
  'boss.recharge':
    'Bubblorna är slut för nu. Gör ett uppdrag, så laddas monstret med nya bubblor!',
  'boss.reward': 'Ni har en belöning att se fram emot tillsammans! Jippi!',
  'chest.ready': 'Titta, en skattkista! Tryck på den, så öppnas den.',
  'chest.opened': 'Tre godisar! De är dina, för att ni hjälptes åt med vinden.',
} as const

export type LineId = keyof typeof LINES
