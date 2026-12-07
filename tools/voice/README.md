# Rösten – så spelar man in nya repliker

Allt berättaren säger finns i `src/lib/voice/lines.ts`. Varje replik har en ljudfil i
`public/voice/<id>.mp3`. Repliker utan ljudfil läses upp av enhetens egen röst tills en fil
finns.

Rösten är gjord med **ElevenLabs**:

- Modell: `eleven_v4`
- Röst-id: `pPdl9cQBQq4p6mRkZy2Z` (finns rösten inte i ditt konto: lägg till den från
  ElevenLabs Voice Library, eller välj en ny lekfull röst och spela in alla repliker igen så
  att rösten låter likadant överallt)
- En tagning per replik. Taggar som `[excited]`, `[whispering]`, `[giggles]` styr tonen.
  **Inga** skrik-taggar – högt och gällt gjorde ont i öronen i tidigare tester.

## Steg

1. Ändra eller lägg till repliken i `src/lib/voice/lines.ts`. Lägg vid behov till en tagg för
   den i `tools/voice/prompts.cjs` (annars blir det `[cheerful]`, eller `[happy]` för `.done`).
2. `node tools/voice/prompts.cjs` – skriver `tools/voice/work/prompts.json` med texten och
   taggarna för varje replik.
3. Generera ljud för de repliker som är nya eller ändrade, med texten i `prompt`-fältet.
   Spara som `tools/voice/work/raw/<id>.mp3` (t.ex. `boss.none.mp3`).
   Det går via ElevenLabs webbplats eller via ElevenLabs MCP-koppling i Claude.
4. `python tools/voice/install.py` (kräver `pip install librosa soundfile numpy`).
   Skriptet jämnar ut volymen, gör filerna små, lägger dem i `public/voice/` och uppdaterar
   `src/lib/voice/clipTexts.json` och `manifest.ts`. Det varnar för klipp som är för snabba,
   för långsamma eller gälla.
5. `npm test` – testerna kollar att ljudfilerna och texterna hänger ihop.

Repliker utan nytt klipp i `work/raw/` behåller sin ljudfil så länge texten är oförändrad.
Har texten ändrats tas den gamla filen bort, så att ett klipp med fel text aldrig spelas.

## Kvar att spela in

`boss.none`, `chest.ready` och `chest.opened` läses i dag av enhetens röst.

## Licens

ElevenLabs gratisnivå får bara användas icke-kommersiellt och kräver att ElevenLabs nämns.
För kommersiellt bruk behövs en betald plan.
