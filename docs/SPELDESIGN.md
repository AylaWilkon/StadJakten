# StädJakten – speldesign

> Status: utkast v1 (2026-11-28). Det här dokumentet är källan till sanning för vad spelet är.
> Ändra här först, bygg sedan.

## 1. Vision

**Varje barn har ett eget litet städmonster som växer när barnet hjälper till hemma.**
Klarade sysslor ger godis till monstret, monstret växer i steg, får nya saker att ha på sig,
och en gång i veckan samarbetar syskonen för att jaga bort Dammråttekungen.

### Målgrupp

| Profil       | Ålder    | Läser?            | Konsekvens för designen                                  |
| ------------ | -------- | ----------------- | -------------------------------------------------------- |
| Yngre barnet | 5 → 6 år | Nej / enstaka ord | Allt måste gå att förstå via bild, ikon och uppläst ljud |
| Äldre barnet | 7 → 8 år | Börjar läsa       | Korta ord + ikon, men fortfarande uppläsning             |

Barnens namn läggs in i appen av föräldern – de hårdkodas aldrig i koden.

### Designprinciper

1. **Bara positivt.** Monstret dör aldrig, blir aldrig ledset, tappar aldrig tillväxt.
   Värsta som händer om man inte städar är att monstret _sover_ tills man gör något.
2. **Bild före text.** Varje knapp har en ikon. Allt barnen behöver läsa har en lyssna-knapp.
3. **Stora mål att trycka på.** Minst 64 × 64 px, gärna större. Inga små kryssrutor.
4. **Korta pass.** Från "jag är klar" till belöning på under 10 sekunder.
5. **Inget syskonbråk.** Ingen topplista, inga jämförande siffror mellan barnen.
   Varje barn tävlar bara mot sig själv; syskonen spelar _tillsammans_ mot bossen.
6. **Föräldern har kontrollen.** Vilka sysslor, hur mycket de ger och vad som behöver
   godkännas bestäms i ett PIN-skyddat föräldraläge.
7. **Funkar offline på en delad surfplatta.** Ingen server, ingen inloggning.

## 2. Kärnloopen

```
 Välj mig (tryck på mitt monster)
        │
        ▼
 Dagens uppdrag (ikonkort)  ──►  Jag gjorde det! ✅
                                       │
                ┌──────────────────────┴───────────────────┐
                ▼ (syssla som litas på)                    ▼ (syssla som kräver godkännande)
        Får godis direkt 🍓                       Får en paketlåda 🎁 som öppnas
                │                                 när en vuxen godkänt
                ▼
 Mata monstret (dra godiset till munnen) → tuggljud, hjärtan, tillväxtmätaren fylls
                │
                ▼
 Mätaren full? → 🎉 Monstret utvecklas till nästa steg (stor fest-animation)
                │
                └──► Varje godis laddar också monstret med en bubbla till veckans boss på vinden
```

Att _själv mata_ monstret (i stället för att poäng bara räknas upp) är poängen: det är
den taktila stunden som gör belöningen konkret för en femåring.

## 3. Monstret

### Arter (väljs när ägget kläcks)

Egenritade SVG-figurer, ritade i kod – inga lånade figurer.

| Art         | Utseende                                                      | Personlighet (ljud/animation)     |
| ----------- | ------------------------------------------------------------- | --------------------------------- |
| **Dammis**  | Rund, fluffig boll med stora ögon                             | Studsar, fnissar                  |
| **Bubblis** | Genomskinlig såpbubbla med små armar                          | Svävar, "plopp"-ljud              |
| **Moppis**  | Droppformad, med långt fluffigt moppgarn som lugg över ögonen | Svänger med luggen, "svisch"-ljud |

Barnet väljer även färg (6 färdiga färger) och föräldern/barnet ger monstret ett namn.

### Tillväxtsteg

Tillväxt mäts i **godis som monstret ätit totalt** (räknas aldrig ned).

| Steg | Namn       | Godis totalt | Ungefär efter* |
| ---- | ---------- | ------------ | -------------- |
| 0    | Ägg 🥚     | 0            | start          |
| 1    | Bebis      | 3            | dag 1          |
| 2    | Liten      | 12           | ~3 dagar       |
| 3    | Stor       | 35           | ~1,5 vecka     |
| 4    | Mästare 👑 | 80           | ~3–4 veckor    |

\* vid ca 3–4 godis per dag. Konstanterna ligger på ett ställe i koden så att de lätt kan justeras.

Varje steg: monstret blir större, får nya detaljer (t.ex. antenner, svans) och en ny rörelse.
Efter _Mästare_: monstret kan få ett **syskonägg** – barnet börjar på ett nytt monster och
det gamla flyttar in i "Monsterhemmet" (samling). _(Senare milstolpe.)_

### Humör

| Läge    | När                            | Visas som                                                  |
| ------- | ------------------------------ | ---------------------------------------------------------- |
| Glad    | Ätit idag                      | Hoppar, ler                                                |
| Hungrig | Inte ätit idag, men det är dag | Tittar på barnet, mage som kurrar (gulligt, inte sorgligt) |
| Sover   | Inget ätet på 2+ dagar         | Sover med Zzz – vaknar direkt när det får godis            |

Inga negativa konsekvenser utöver det.

Barnet kan klappa monstret: det hoppar och låter som det känner sig. Ett sovande monster
gör bara sitt sömniga läte och vaknar bara av godis.

### Saker (accessoarer)

Hattar, glasögon, halsdukar, kronor, mantlar – SVG-lager ovanpå monstret.
Låses upp på tre sätt (ingen butik/valuta i v1 – för krångligt för en femåring):

1. **Vid varje nytt tillväxtsteg** – en garanterad sak.
2. **När bossen besegras** – båda barnen får en skattkista med en sak var.
3. **Märken** (se nedan) – vissa märken ger en sak.

## 4. Uppdrag (sysslor)

Föräldern skapar och redigerar uppdragen. Varje uppdrag har:

| Fält        | Exempel                                                   | Kommentar                      |
| ----------- | --------------------------------------------------------- | ------------------------------ |
| Ikon        | 🛏️                                                        | Emoji i v1, egna bilder senare |
| Namn        | "Bädda sängen"                                            | Läses upp med lyssna-knappen   |
| Vem         | Ena barnet / andra / båda                                 |                                |
| Storlek     | Liten 🍓 / Mellan 🍓🍓 / Stor 🍓🍓🍓                      | = antal godis                  |
| Upprepning  | Varje dag / vissa veckodagar / en gång i veckan / en gång |                                |
| Godkännande | Litas på / Kräver vuxen                                   | Standard: _litas på_           |

### Startbibliotek (förslag föräldern kan slå på/av)

| Ikon | Uppdrag                           | Storlek | Passar |
| ---- | --------------------------------- | ------- | ------ |
| 🛏️   | Bädda sängen                      | Liten   | båda   |
| 🧸   | Plocka upp leksakerna             | Mellan  | båda   |
| 👕   | Smutsiga kläder i tvättkorgen     | Liten   | båda   |
| 🍽️   | Duka bordet                       | Mellan  | båda   |
| 🧽   | Duka av efter maten               | Mellan  | båda   |
| 🪥   | Borsta tänderna (kväll)           | Liten   | båda   |
| 👟   | Ställa skorna på plats            | Liten   | båda   |
| 🪴   | Vattna blommorna                  | Liten   | båda   |
| 🍴   | Plocka ur bestick ur diskmaskinen | Mellan  | äldre  |
| 🧹   | Dammsuga mitt rum                 | Stor    | äldre  |
| 🧦   | Para ihop strumpor                | Mellan  | äldre  |
| 🗑️   | Gå ut med pappersåtervinning      | Mellan  | äldre  |
| 🧺   | Hämta ved                         | Mellan  | äldre  |

### Klar-flödet

1. Barnet trycker på kortet → en stämpel och en lapp med beröm, som går att lyssna på.
2. **Litas på:** godis flyger ut direkt.
   **Kräver vuxen:** en 🎁 läggs i monstrets hörna med ett timglas. Föräldern godkänner i
   föräldraläget → nästa gång barnet öppnar sin vy poppar paketet och godiset kommer ut.
3. Föräldern kan alltid **ångra** en avbockning (t.ex. om den inte gjordes).

Ett dagligt uppdrag kan bara bockas av en gång per dag. Avbockade kort stannar kvar
men blir gröna med en bock (känslan av "allt klart idag!" är viktig).

**Alla klara idag** → extra fest + 1 bonusgodis (högst en gång per barn och dag, även om
föräldern lägger till fler uppdrag efteråt).

## 4b. Kluringar – matte och quiz

Kluringar blandas in bland uppdragen: de hänger som **kuvert på tvättlinan**. De är alltid
frivilliga, och städningen kommer först.

- **Så får man en kluring:** varje avklarat uppdrag idag ger ett kuvert, upp till barnets antal
  per dag. Finns det inga uppdrag kvar idag (eller inga alls) kommer alla dagens kuvert.
- **Belöning:** varje löst kluring ger 1 godis, oavsett antal försök. Kluringar tar inga
  hjärtan från bossen och räknas inte till "allt klart".
- **Fel svar kostar ingenting.** Svaret som var fel släcks, en ledtråd visas och barnet får
  prova igen. Inga poäng, ingen tid, inga minus och inga jämförelser mellan barnen.
- **Samma kuvert, samma kluring:** frågan byts inte om barnet går därifrån och kommer
  tillbaka. Dagens frågor bestäms av barn, dag och plats.
- **Varierat:** om både matte och quiz är på varvas de. Quizfrågor som barnet nyligen har
  löst väljs sist.
- **Fast samling:** varje mattetyp har 24 fasta uppgifter, där några kan vara lika. Då kan
  alla frågor, ledtrådar, förklaringar och svar läsas in i förväg med berättarrösten.
- **Efteråt** visas en kort förklaring eller ett faktum, så att barnet lär sig något.

### Nivåer (väljs per barn av föräldern)

| Nivå | Ungefär | Matte                                                                        | Quiz             |
| ---- | ------- | ---------------------------------------------------------------------------- | ---------------- |
| 1    | 5–6 år  | Räkna till 10, flest eller minst, nästa tal, mönster, plus till 5 med bilder | Svaren är bilder |
| 2    | 7 år    | Plus och minus till 20, talkamrater till 10, dubbelt, jämföra tal till 100   | Korta ord        |
| 3    | 8 år    | Plus och minus till 100, udda och jämna tal, hälften, 2-, 5- och 10-gångerna | Längre frågor    |

Allt går att få uppläst. Matten på nivå 1 går alltid att lösa genom att räkna bilder.
På alla nivåer visar matteledtråden ett sätt att tänka, gärna med bilder, men aldrig svaret.

### Föräldern

Väljer per barn om matte och quiz ska vara på, vilken nivå och hur många per dag (1–5,
standard 3). Ser de senaste 7 dagarna per barn: hur många som lösts och hur många som
löstes på första försöket, uppdelat på matte och quiz. Det är ett stöd för att välja nivå.
Barnen ser det aldrig, och barnen jämförs aldrig.

## 5. Familjeuppdraget – veckans boss 👑

Ett gemensamt veckomål som alla barn bidrar till. Bossen **jagas bort med bubblor och
städning** – den blir renare och mer förvånad, aldrig skadad eller ledsen.

### Veckan

- En boss per vecka, måndag till och med **hela söndagen** (till midnatt, så att
  kvällsuppdragen räknas).
- Varje godis som ett barn tjänar på uppdrag (även bonusen för "allt klart") **laddar
  barnets monster med en bubbla**. Godis från skattkistor och kluringar laddar inga bubblor.
- **Anfallet:** barnet går upp på vinden och trycker på sitt eget monster. Varje tryck blåser
  iväg en bubbla som tar ett **hjärta** från bossen, så att barnen ser hjärtana försvinna.
  Utan bubblor vickar monstret bara lite. Bara det egna monstret går att trycka på.
- **Redo:** när monstret har bubblor lyser knappen till vinden (i rummet och på tvättlinan)
  och visar hur många bubblor som väntar.
- Bubblor som inte har använts när veckan tar slut försvinner med bossen. Ingen förlust
  utöver det.
- Bossskärmen visar alla barns monster _tillsammans_. Ingen visning av vem som gjort mest.
- Inte bortjagad i tid → bossen "gömmer sig" – ingen förlust, en ny boss kommer på måndag.
- Bossar i rotation: **Dammråttekungen, Smulfursten, Strumptrollet, Lerklumpen**. Alla är
  egna figurer och får inte likna kända figurer.

### Hjärtan (HP)

- Automatiskt: 70 % (avrundat uppåt) av det godis som **fortfarande går att tjäna** från och
  med idag till och med söndag, utan bonusar. Därför går bossen alltid att klara, även när
  familjen börjar mitt i veckan.
- Så länge bossen inte har tappat något hjärta och inget monster har laddat bubblor räknas
  antalet om när dagen eller uppdragen ändras. Därefter ligger det fast.
- Finns inget mer att tjäna den här veckan skapas ingen boss. Då visas "En ny boss kommer
  på måndag!".
- Föräldern kan ändra antalet själv (minst ett mer än det som redan är taget) eller gå
  tillbaka till det automatiska förslaget.

### Seger

- Bubblan som tar sista hjärtat startar festen direkt på vinden.
- Alla barn får varsin **skattkista** som de öppnar själva: 3 godis (i M4 även en sak).
  Oöppnade kistor sparas, även efter att veckan är slut.
- **Familjebelöningen** (valfri fritext, t.ex. "Glass på lördag") visas för barnen och ligger
  kvar hos föräldern tills den markerats som utdelad, även efter veckoskiftet.
- Uppdrag som görs efter segern ger godis som vanligt, men laddar inga bubblor. Bubblor
  som fanns kvar vid segern försvinner.

## 6. Märken och dagar

Inga _streaks_ som kan brytas (det skapar stress för små barn). I stället:

- **Solkalender:** veckan visas som 7 rutor; dagar med minst ett klart uppdrag får en ☀️.
  Missad dag = tom ruta, inget rött.
- **Märken** (exempel): "Första uppdraget", "5 soldagar i en vecka", "100 godis totalt",
  "Hjälpte till att besegra 3 bossar", "Bäddade sängen 10 gånger".

## 7. Föräldraläget

Nås via en diskret knapp (⚙️ uppe i hörnet) + 4-siffrig PIN.
PIN:en är ett barnlås, inte säkerhet – det sägs tydligt i appen.

- **Barn:** namn, färg, monster (art, namn), ta bort/lägga till barn.
- **Uppdrag:** skapa/redigera/arkivera, starta från startbiblioteket.
- **Att godkänna:** lista med väntande 🎁, godkänn/avslå med ett tryck.
- **Kluringar:** matte och quiz på/av, nivå och antal per dag för varje barn, och de senaste
  7 dagarna (se 4b).
- **Historik:** vad som gjorts per dag och barn, med ångra-knapp.
- **Veckans familjebelöning** och bossens HP.
- **Inställningar:** byt PIN, ljud på/av, uppläsning på/av, veckostart.
- **Säkerhetskopia:** exportera/importera all data som JSON-fil. Viktigt eftersom data bara
  finns i webbläsaren och kan försvinna om man rensar den.

## 8. Röst, ljud och känsla

### Monstren låter, de pratar inte

- Varje art har egna små läten för **glad, hungrig och sömnig**.
- Vad monstret vill visas med bilder i en **tankebubbla** (godis, hjärta, måne), aldrig som
  repliker. En kort hjälptext från berättaren finns bredvid, med en lyssna-knapp.

### Rösten är en läshjälp

- **Rösten hörs bara när någon trycker på Lyssna.** Den startar aldrig av sig själv, varken
  när en skärm öppnas, efter ett uppdrag eller vid en fest.
- Allt som barnet behöver läsa har en egen lyssna-knapp, även svarsalternativen i kluringar.
- **Busig och rolig, men konkret.** Korta meningar med ljudord och utrop, en sak i taget. Aldrig en lugn uppläsning som en ljudbok.
- **Beröm det barnet gjorde och vad det ledde till**, inte hur barnet är. Berömmet visas som
  en lapp som går att lyssna på.
- Uppdragens uppläsning ger ett konkret tips om hur man börjar.
- Aldrig skuld, stress, jämförelser eller hot.
- Repliker, quiz, matte och svar spelas
  som färdiga ljudfiler i `public/voice`. De sparas på enheten och fungerar offline.
- Enhetens bästa svenska röst läser familjens egna texter (t.ex. egna uppdrag och
  belöningar), och texter vars ljudfil saknas, har ett mätbart fel eller laddar för
  långsamt. Saknas en svensk röst visas bara texten.
- Replikerna läses av en AI-röst från ElevenLabs (modell v4, med regi som [viskar] och [fnissar]).
  Quiz, matte och svar har tills vidare kvar den lugnare VoxCPM2-rösten. Båda är AI-röster, inte
  inspelningar av någon.
- **En ändrad text behöver en ny ljudfil.** `src/lib/voice/clipSources.ts` listar alla texter
  och hur de läses (siffror och tecken som ord). Ett test stoppar ljud som inte stämmer med
  texten. Röstverktygen ligger utanför repot.
- Replikerna innehåller inga namn och ligger i `src/lib/voice/lines.ts`. Bara en röst hörs åt gången.

### Ljud och rörelse

- **Ljudeffekter:** egna, skapade med Web Audio API (inga ljudfiler, inga kända melodier).
- **Haptik:** `navigator.vibrate` där det stöds.
- **Animationer:** CSS/SVG. Inget blinkar. Respektera `prefers-reduced-motion`.

## 9. Stil: Dockhuset

Appen **är ett litet hus**. Varje skärm är ett rum, så att barn som inte läser hittar med hjälp
av platsen. Allt är eget: inga figurer, mönster eller bildstilar från kända verk, formgivare
eller varumärken.

### Rummen

1. **Hallen** (Vem är du?) – en dörr per barn i barnets färg, med monstret i dörrfönstret och en
   namnskylt. En nyckel på en krok leder till föräldraläget.
2. **Monstrets rum** – tapet i barnets färg, golv, matta och ett fönster där himlen följer
   klockan. Tillväxten visas som en **mätsticka på dörrkarmen**. Godiset ligger i en skål.
3. **Tvättlinan** (Mina uppdrag) – varje uppdrag är en lapp som hänger i klädnypor. När det är
   klart får lappen färg och en stämpel.
4. **Vinden** (Bossen) – takbjälkar, lådor och ett runt fönster. Bossen i mitten, barnens monster
   tillsammans med såpbubblor.
5. **Köket** (Kluring) – kakelvägg och köksbord. Frågan är en lapp på väggen, och monstret
   står på bordet.
6. **Garderoben** (Mina saker, M4).
7. **Föräldraläget** – en lugn pärm med flikar, utan spelgrafik.
8. **Första start** – husets framsida, där ett fönster tänds för varje steg.

### Bildspråk

- **Feltryck:** former har mörk, rundad kontur och en platt färg som ligger några enheter snett
  under konturen, som i en handtryckt bilderbok. Det gäller ikoner, möbler och knappar.
- **Samma mörka plommonton** (`#2d2440`) i kontur och text som i monstren, så att allt hör ihop.
- **Färger:** vägg `#bfe0d8`, papper `#fffaf0`, tall `#1f6f63` (huvudknapp), senap `#f2b83b`,
  tomat `#d9472f`, himmel `#8cc4dd`, ros `#f0a3a0`, trä `#d99a5b`. Ingen lila, inga
  övertoningar på knappar, inget glas och inga svävande vita kort.
- **Lite sneda, handgjorda former** i stället för identiska rundade rektanglar. Tryckytor är
  ändå stora (minst 64 px) och tydliga.
- **Typsnitt:** Andika (gjort för nybörjarläsare) för text och Grandstander för rubriker. Båda
  följer med appen.
- **Inga emojier i gränssnittet.** Egna illustrationer för allt. Uppdragens emoji sparas
  fortfarande som nyckel i datan, men visas som en egen bild. En okänd emoji visas som den är.

### Tillgänglighet

Text mot bakgrund har minst kontrasten 4,5:1. Färg är aldrig den enda signalen. Allt ryms på
375×667, 768×1024 och 1024×768.

## 10. Teknik

- **State:** Zustand med `persist` till `localStorage`, versionerat schema med `migrate`.
  All läs/skriv-logik bakom ett litet _repository_-lager i `src/lib/storage` så att det går
  att byta till synk/backend senare utan att röra UI.
- **Ren spellogik** (tillväxt, humör, boss-HP, vilka uppdrag som gäller idag) som rena
  funktioner i `src/lib/game` – enhetstestas med Vitest.
- **Datum:** lokala datum som `YYYY-MM-DD`-strängar, vecka börjar måndag (ISO-vecka).
  "Idag" hämtas från en injicerbar klocka så att logiken går att testa.
- **Routing:** enkel tillståndsbaserad navigering (inga URL:er behövs i en kiosk-app)
  – eller `react-router` om det blir många skärmar.
- **Grafik:** monster, saker och bossar som React-SVG-komponenter i
  `src/features/pet/art` – parametriserade på art, färg, steg och humör.

### Datamodell (utkast)

```ts
type ISODate = string // 'YYYY-MM-DD'

interface Child {
  id: string
  name: string
  color: string
  pet: Pet
  badges: string[] // badge-id:n
  lastBonusOn: ISODate | null // senaste dagen med bonus för "allt klart"
  puzzles: PuzzleSettings
  createdAt: string
}

interface PuzzleSettings {
  math: boolean
  quiz: boolean
  level: 1 | 2 | 3
  perDay: number // 1..5
}

// En löst kluring. Bara en per barn, dag och plats. Sparas i 60 dagar.
interface PuzzleResult {
  id: string
  childId: string
  date: ISODate
  slot: number // 0..perDay-1
  key: string // vilken kluring det var
  kind: 'math' | 'quiz'
  level: 1 | 2 | 3
  tries: number // bara för föräldern
  createdAt: string
}

interface Pet {
  species: 'dammis' | 'bubblis' | 'moppis'
  name: string
  color: string
  treatsEaten: number // styr tillväxtsteg, minskar aldrig
  treatsInPocket: number // tjänat men inte matat än
  lastFedOn: ISODate | null // styr humör
  unlockedItems: string[]
  equippedItems: string[]
}

interface Chore {
  id: string
  icon: string
  title: string
  childIds: string[]
  size: 1 | 2 | 3
  schedule:
    | { kind: 'daily' }
    | { kind: 'weekdays'; days: number[] } // 1 = mån … 7 = sön
    | { kind: 'weekly' }
    | { kind: 'once' }
  requiresApproval: boolean
  archived: boolean
}

interface Completion {
  id: string
  choreId: string
  childId: string
  date: ISODate
  status: 'pending' | 'approved' | 'rejected'
  treats: number
  createdAt: string
}

interface WeeklyBoss {
  weekStart: ISODate // måndag, unik per boss
  bossId: 'dammrattekungen' | 'smulfursten' | 'strumptrollet' | 'lerklumpen'
  maxHp: number
  damage: number // 0..maxHp
  charges: Record<string, number> // laddade bubblor per barn, väntar på anfall
  hpMode: 'auto' | 'manual'
  familyReward: string | null
  rewardGiven: boolean
  defeatedAt: string | null
  chestChildIds: string[] // barn som har en oöppnad kista
}

interface Settings {
  pin: string // barnlås, inte säkerhet
  soundOn: boolean
  speechOn: boolean
}
```

## 11. Milstolpar

| #          | Namn                    | Innehåll                                                                                                                                                                                                                                  | Klart när                                              |
| ---------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| **M1** ✅  | Spelbar kärna           | Datamodell + store + spellogik (testad), första-start-guide, välj barn, dagens uppdrag, bocka av, få godis, mata monstret, tillväxtsteg, enkelt föräldraläge (PIN, barn, uppdrag från startbiblioteket). Ett enkelt SVG-monster (en art). | Barnen kan använda appen en vanlig dag på surfplattan. |
| **M2** ✅  | Känsla                  | Alla tre arterna med 5 steg, humör, animationer, utvecklingsfest, ljudeffekter, uppläsning, "alla klara idag".                                                                                                                            | Det känns som ett spel, inte en checklista.            |
| **M3** ✅  | Familjeuppdraget        | Veckoboss, HP-beräkning, bossskärm, skattkista, familjebelöning.                                                                                                                                                                          | En hel vecka med boss fungerar.                        |
| **M3b** ✅ | Dockhuset och kluringar | Ny stil och egna ikoner, monsterläten, rösten som läshjälp, matte och quiz med nivåer per barn.                                                                                                                                           | Barnen vill öppna ett kuvert efter uppdragen.          |
| **M4**     | Saker och märken        | Accessoarer, garderob, märken, solkalender.                                                                                                                                                                                               | Barnen kan klä ut sina monster.                        |
| **M5**     | Vuxenverktyg            | Godkännandeflöde med 🎁, historik + ångra, export/import av säkerhetskopia.                                                                                                                                                               | Föräldern kan lita på datan.                           |
| **M6**     | Polering                | PWA-installation på surfplattan, offline-test, `prefers-reduced-motion`, syskonägg/monsterhem.                                                                                                                                            | Klar för vardagsbruk.                                  |

## 12. Öppna frågor

- Ska det finnas **riktiga belöningar per barn** (t.ex. 20 min skärmtid för X godis) utöver
  familjebelöningen? Designen är byggd för att klara sig utan, men det går att lägga till
  som en "önskelista" i M5+.
- Ska äldre barnet få **svårare/större uppdrag** automatiskt, eller räcker det att föräldern
  väljer storlek per uppdrag? (Förslag: föräldern väljer.)
- Vilken surfplatta/webbläsare används? (Påverkar svensk uppläsningsröst och PWA-installation.)
