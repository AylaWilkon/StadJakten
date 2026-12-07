import type { PuzzleLevel } from '../types'
import type { PictureId } from './pictures'

/**
 * The quiz questions ("kluringar"), written and checked by hand.
 *
 * Rules:
 * - One clearly right answer, listed FIRST. The game shuffles the options.
 * - Level 1 answers are pictures with a word, for children who can't read.
 * - The hint helps the child think and never gives the answer away.
 * - The fact is shown after the question is solved. It teaches something.
 * - Never scary, never about the child's family, body shape or performance.
 */
export interface QuizOption {
  text: string
  picture?: PictureId
}

export interface QuizQuestion {
  id: string
  level: PuzzleLevel
  prompt: string
  /** The right answer is always first. */
  options: readonly [QuizOption, QuizOption, QuizOption]
  hint: string
  fact: string
}

type Pic = readonly [text: string, picture: PictureId]
type Three<T> = readonly [T, T, T]

function pics(
  id: string,
  prompt: string,
  [a, b, c]: Three<Pic>,
  hint: string,
  fact: string,
): QuizQuestion {
  const o = ([text, picture]: Pic): QuizOption => ({ text, picture })
  return { id, level: 1, prompt, options: [o(a), o(b), o(c)], hint, fact }
}

function words(
  level: 2 | 3,
  id: string,
  prompt: string,
  [a, b, c]: Three<string>,
  hint: string,
  fact: string,
): QuizQuestion {
  return {
    id,
    level,
    prompt,
    options: [{ text: a }, { text: b }, { text: c }],
    hint,
    fact,
  }
}

// prettier-ignore
export const QUIZ_BANK: readonly QuizQuestion[] = [
  // ---------------------------------------------- Nivå 1: ungefär 5–6 år
  pics('fotter', 'Vad har du på fötterna när du går ut?', [['Skor', 'shoes'], ['Tallrik', 'plate'], ['Böcker', 'books']], 'Man brukar ha två som hör ihop.', 'Skor skyddar fötterna när du går.'),
  pics('tander', 'Vad borstar du tänderna med?', [['Tandborste', 'toothbrush'], ['Bestick', 'cutlery'], ['Svamp', 'sponge']], 'Den har små strån och får plats i munnen.', 'Det är bra att borsta tänderna morgon och kväll.'),
  pics('sova', 'Vad kan du sova i?', [['Säng', 'bed'], ['Ryggsäck', 'backpack'], ['Hink', 'bucket']], 'Där finns en kudde.', 'När du sover vilar både kroppen och hjärnan.'),
  pics('hander', 'Vad har du på händerna när det är kallt?', [['Vantar', 'mittens'], ['Strumpor', 'socks'], ['Tallrik', 'plate']], 'Det finns plats för tummen.', 'Vantar håller kvar värmen från händerna.'),
  pics('mat', 'Vad kan du lägga maten på?', [['Tallrik', 'plate'], ['Skor', 'shoes'], ['Böcker', 'books']], 'Den står på bordet när vi äter.', 'När vi dukar får var och en sin egen tallrik.'),
  pics('lasa', 'Vad kan du läsa?', [['Böcker', 'books'], ['Tvål', 'soap'], ['Nyckel', 'key']], 'De har sidor att bläddra i.', 'I böcker finns både sagor och fakta.'),
  pics('vatten', 'Vad behöver vatten för att växa?', [['Blomma', 'plant'], ['Nallebjörn', 'teddy'], ['Nyckel', 'key']], 'Den är levande och har blad.', 'En blomma suger upp vatten med sina rötter.'),
  pics('lasa-upp', 'Vad kan du låsa upp en dörr med?', [['Nyckel', 'key'], ['Tandborste', 'toothbrush'], ['Jordgubbe', 'strawberry']], 'Den passar i låset.', 'Olika lås behöver ofta olika nycklar.'),
  pics('ata', 'Vad kan du äta?', [['Jordgubbe', 'strawberry'], ['Tvål', 'soap'], ['Strumpor', 'socks']], 'Den är röd och smakar sött.', 'De små prickarna på jordgubben är dess frukter.'),
  pics('tvatta', 'Vad kan du tvätta händerna med?', [['Tvål', 'soap'], ['Böcker', 'books'], ['Nallebjörn', 'teddy']], 'Det blir lödder av den.', 'Tvål och vatten hjälper till att få bort smuts.'),
  pics('hund', 'Vad kan en hund äta ur?', [['Hundskål', 'dogBowl'], ['Säng', 'bed'], ['Böcker', 'books']], 'Man kan lägga hundmat i den.', 'En hund behöver både mat och friskt vatten.'),
  pics('natt', 'Vad kan du se på himlen på natten?', [['Månen', 'moon'], ['Skor', 'shoes'], ['Tallrik', 'plate']], 'Ibland är den rund och ibland smal.', 'Månen ser ut att lysa, men ljuset kommer från solen.'),
  pics('damm', 'Vad suger upp damm från golvet?', [['Dammsugare', 'vacuum'], ['Blomma', 'plant'], ['Jordgubbe', 'strawberry']], 'Den låter när den är på.', 'En dammsugare suger in både luft och damm.'),
  pics('rygg', 'Vad kan du bära på ryggen?', [['Ryggsäck', 'backpack'], ['Fönster', 'window'], ['Säng', 'bed']], 'Den har två remmar.', 'En ryggsäck är lättare att bära om du använder båda remmarna.'),
  pics('lera', 'Vad passar bäst på foten när det är lerigt?', [['Stövel', 'boot'], ['Vantar', 'mittens'], ['Krona', 'crown']], 'Den är hög och skyddar mot väta.', 'En stövel håller foten torr.'),
  pics('kung', 'Vad kan en sagokung ha på huvudet?', [['Krona', 'crown'], ['Stövel', 'boot'], ['Hink', 'bucket']], 'Den har ofta spetsar högst upp.', 'I sagor är kronan ofta gjord av guld.'),
  pics('klader', 'Var kan du lägga smutsiga kläder?', [['Tvättkorg', 'laundryBasket'], ['Tallrik', 'plate'], ['Blomma', 'plant']], 'Där får kläderna vänta tills de ska tvättas.', 'Det är lättare att tvätta när kläderna ligger på ett ställe.'),
  pics('bara-vatten', 'Vad kan du bära vatten i?', [['Hink', 'bucket'], ['Böcker', 'books'], ['Strumpor', 'socks']], 'Den har ett handtag.', 'En full hink är tung. Det är lättare att bära lite i taget.'),
  pics('titta-ut', 'Vad kan du titta ut genom?', [['Fönster', 'window'], ['Nallebjörn', 'teddy'], ['Svamp', 'sponge']], 'Det har glas.', 'Glas släpper in ljus men stänger ute vinden.'),
  pics('gro', 'Vad kan växa upp ur jorden?', [['Planta', 'seedling'], ['Nyckel', 'key'], ['Strumpor', 'socks']], 'Den är grön och har små blad.', 'Många plantor börjar som ett litet frö.'),

  // ---------------------------------------------- Nivå 2: ungefär 7 år
  words(2, 'arstid', 'Vilken årstid kommer efter vintern?', ['Våren', 'Hösten', 'Sommaren'], 'Då smälter snön och de första blommorna kommer.', 'Årstiderna kommer i samma ordning: vinter, vår, sommar och höst.'),
  words(2, 'veckodagar', 'Hur många dagar är det i en vecka?', ['7', '5', '10'], 'Räkna från måndag till söndag.', 'Efter söndag börjar en ny vecka med måndag.'),
  words(2, 'efter-mandag', 'Vilken dag kommer efter måndag?', ['Tisdag', 'Söndag', 'Fredag'], 'Säg veckodagarna i ordning, och börja på måndag.', 'Tisdag är veckans andra dag i Sverige.'),
  words(2, 'rim-hus', 'Vilket ord rimmar på hus?', ['Mus', 'Bil', 'Sol'], 'Säg orden högt och lyssna på slutet.', 'Ord som rimmar låter likadant på slutet.'),
  words(2, 'rim-sol', 'Vilket ord rimmar på sol?', ['Stol', 'Katt', 'Bok'], 'Säg orden högt och lyssna på slutet.', 'Många sånger och ramsor har ord som rimmar.'),
  words(2, 'forsta-bokstav', 'Vilken bokstav börjar ordet monster på?', ['M', 'N', 'S'], 'Säg ordet långsamt. Vilket ljud kommer först?', 'Andra ord på M är mus, mat och måne.'),
  words(2, 'flyga', 'Vilket djur kan flyga?', ['Svalan', 'Grisen', 'Igelkotten'], 'Det är en fågel.', 'Svalor äter ofta insekter som de fångar medan de flyger.'),
  words(2, 'kalv', 'Vad kallas kons unge?', ['Kalv', 'Lamm', 'Föl'], 'Lamm är fårets unge och föl är hästens.', 'En nyfödd kalv kan ofta stå upp redan första dagen.'),
  words(2, 'fol', 'Vad kallas hästens unge?', ['Föl', 'Valp', 'Kyckling'], 'Valp är hundens unge och kyckling är hönans.', 'Ett nyfött föl kan ofta stå upp inom ett par timmar.'),
  words(2, 'bjorn', 'Vad gör många björnar i Sverige på vintern?', ['Sover i ett ide', 'Flyger söderut', 'Badar i sjön'], 'De behöver spara energi när det är ont om mat.', 'Björnen äter mycket på hösten och lever på sitt fett i idet.'),
  words(2, 'is', 'Vad blir vatten när det fryser?', ['Is', 'Ånga', 'Sand'], 'Det är hårt och kallt.', 'Vanligt vatten fryser till is vid noll grader.'),
  words(2, 'rod-gubbe', 'Vad gör du när gubben vid övergångsstället lyser rött?', ['Stannar och väntar', 'Går över', 'Springer över'], 'Rött betyder stopp.', 'Se dig alltid för innan du går över, även när det är grönt.'),
  words(2, 'cykel-hjalm', 'Vad skyddar huvudet när du cyklar?', ['Hjälm', 'Keps', 'Krona'], 'Den är hård och har en rem under hakan.', 'I Sverige måste alla barn under femton år ha hjälm när de cyklar.'),
  words(2, 'spindel', 'Hur många ben har en spindel?', ['8', '6', '4'], 'Det är fyra ben på varje sida.', 'Spindlar är inte insekter. Insekter har sex ben.'),
  words(2, 'myra', 'Hur många ben har en myra?', ['6', '8', '4'], 'Det är tre ben på varje sida.', 'Myror är insekter, och vuxna insekter har sex ben.'),
  words(2, 'trad', 'Vad växer på träd?', ['Äpplen', 'Morötter', 'Potatisar'], 'Det är en frukt.', 'Äppelträd blommar på våren innan äpplena börjar växa.'),
  words(2, 'under-jord', 'Vad växer under jorden?', ['Moroten', 'Äpplet', 'Körsbäret'], 'Man drar upp den ur jorden.', 'Den orange delen av moroten är växtens rot.'),
  words(2, 'flagga', 'Vilka färger har Sveriges flagga?', ['Blå och gul', 'Röd och vit', 'Grön och vit'], 'En av färgerna är samma som himlens en solig dag.', 'Sveriges flagga är blå med ett gult kors.'),
  words(2, 'fore-maten', 'Vad är bra att göra innan du äter?', ['Tvätta händerna', 'Ta på stövlarna', 'Släcka lampan'], 'Det tar bort smuts som annars kan följa med maten.', 'Använd tvål, och tvätta även mellan fingrarna.'),
  words(2, 'nodnummer', 'Vilket nummer ringer man om någon behöver hjälp snabbt i en nödsituation?', ['112', '123', '100'], 'Det är två ettor och en tvåa.', 'Säg gärna till en vuxen. Finns ingen vuxen kan du själv ringa 112.'),
  words(2, 'motsats', 'Vad är motsatsen till stor?', ['Liten', 'Hög', 'Röd'], 'En elefant är stor. Vad är en myra?', 'Motsatser är ord som betyder tvärtom, som varm och kall.'),
  words(2, 'hora', 'Vad hör du med?', ['Öronen', 'Knäna', 'Håret'], 'Du har en på varje sida av huvudet.', 'Öronen hjälper dig också att hålla balansen.'),

  // ---------------------------------------------- Nivå 3: ungefär 8 år
  words(3, 'planet', 'Vilken planet bor vi på?', ['Jorden', 'Mars', 'Venus'], 'Den har stora hav och mycket liv.', 'Jorden tar ett år på sig att åka ett varv runt solen.'),
  words(3, 'manader', 'Hur många månader har ett år?', ['12', '10', '7'], 'Räkna från januari till december.', 'Februari är den kortaste månaden.'),
  words(3, 'huvudstad', 'Vad heter Sveriges huvudstad?', ['Stockholm', 'Göteborg', 'Malmö'], 'Staden ligger på flera öar, på Sveriges östkust.', 'Sveriges riksdag ligger i Stockholm.'),
  words(3, 'granne', 'Vilket land gränsar till Sverige?', ['Norge', 'Spanien', 'Italien'], 'Landet ligger väster om Sverige.', 'Sverige har också en gräns på land mot Finland.'),
  words(3, 'vaxter', 'Vad behöver de flesta växter för att växa?', ['Vatten och ljus', 'Mörker och socker', 'Bara sand'], 'Tänk på en blomma i ett fönster.', 'Gröna växter använder ljus, vatten och koldioxid för att göra sin egen näring.'),
  words(3, 'vaxtatare', 'Vad kallas djur som mest äter växter?', ['Växtätare', 'Köttätare', 'Fiskätare'], 'Svaret finns nästan i frågan.', 'Hästar, kor och harar är växtätare.'),
  words(3, 'daggdjur', 'Vilket av djuren är ett däggdjur?', ['Valen', 'Laxen', 'Krokodilen'], 'Däggdjur ger sina ungar mjölk.', 'Valen lever i vatten men måste upp till ytan för att andas.'),
  words(3, 'avdunsta', 'Vad kallas det när en vattenpöl torkar och vattnet blir till osynlig ånga?', ['Avdunstning', 'Frysning', 'Smältning'], 'Det handlar varken om is eller om snö som smälter.', 'När vattenångan kyls av kan den bli till droppar i moln.'),
  words(3, 'hjartat', 'Vilket organ pumpar runt blodet i kroppen?', ['Hjärtat', 'Magsäcken', 'Lungorna'], 'Du kan känna det slå i bröstet.', 'Hjärtat är en muskel som arbetar även när du sover.'),
  words(3, 'lungorna', 'Vilka organ tar in syre när du andas?', ['Lungorna', 'Njurarna', 'Tänderna'], 'De sitter i bröstkorgen och fylls med luft.', 'Du har två lungor, en på varje sida.'),
  words(3, 'verb', 'Vilket ord är ett verb?', ['Springa', 'Boll', 'Röd'], 'Ett verb berättar ofta vad någon gör.', 'Andra verb är äta, sova och städa.'),
  words(3, 'substantiv', 'Vilket ord är ett substantiv?', ['Cykel', 'Hoppa', 'Snabb'], 'Prova att sätta en eller ett före ordet.', 'Substantiv är ofta namn på saker, djur, människor eller platser.'),
  words(3, 'adjektiv', 'Vilket ord är ett adjektiv?', ['Mjuk', 'Äta', 'Bord'], 'Ett adjektiv berättar hur något är.', 'Adjektiv kan beskriva allt från en kudde till en känsla.'),
  words(3, 'stava-cykel', 'Vilket ord är rätt stavat?', ['Cykel', 'Sykel', 'Cyckel'], 'Det börjar med samma bokstav som cirkus och har bara ett k.', 'Bokstaven C låter ofta som S före E, I och Y.'),
  words(3, 'stava-skjorta', 'Vilket ord är rätt stavat?', ['Skjorta', 'Sjorta', 'Stjorta'], 'Det börjar på samma sätt som skjuts.', 'Samma ljud kan stavas på olika sätt, till exempel i sjö, stjärna och skjorta.'),
  words(3, 'grodyngel', 'Vad är ett grodyngel?', ['En grodas unge', 'En liten fisk', 'En sorts mygga'], 'Början av ordet avslöjar vilket djur det är.', 'Ett grodyngel lever i vatten. Sedan växer benen ut och svansen försvinner.'),
  words(3, 'lovtrad', 'Vilket träd tappar sina löv på hösten?', ['Björken', 'Granen', 'Tallen'], 'De andra två har barr.', 'När löven har fallit avdunstar mindre vatten från trädet.'),
  words(3, 'dagsljus', 'Varifrån kommer dagsljuset?', ['Solen', 'Månen', 'Molnen'], 'Det är en stjärna.', 'Solens ljus når jorden på ungefär åtta minuter. Titta aldrig rakt mot solen.'),
  words(3, 'forfattare', 'Vad kallas en person som skriver böcker?', ['Författare', 'Bagare', 'Snickare'], 'Namnet brukar stå på bokens framsida.', 'Den som ritar bilderna i en bok kallas illustratör.'),
  words(3, 'timme', 'Hur många minuter är det på en timme?', ['60', '100', '30'], 'En halvtimme är 30 minuter. Vad blir dubbelt så mycket?', 'Varje minut har 60 sekunder.'),
  words(3, 'storst', 'Vilket djur är störst?', ['Blåvalen', 'Elefanten', 'Giraffen'], 'Det lever i havet.', 'Blåvalen är det största djur som lever i dag.'),
  words(3, 'toalett', 'Vad kan du spola ner i toaletten?', ['Toalettpapper', 'Bomullspinnar', 'Leksaker'], 'Det finns ofta på en rulle bredvid toaletten.', 'Annat skräp ska i soporna, annars kan det bli stopp i rören.'),
]
