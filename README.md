# StädJakten

Ett städspel för små barn: varje uppdrag hemma ger godis till barnets eget monster, och hela
familjen hjälps åt att städa bort veckans boss på vinden. En PWA för surfplatta och mobil,
på svenska, gjord för barn som ännu inte kan läsa.

## Teknik

- React 19 + TypeScript + Vite
- PWA (vite-plugin-pwa): installerbar och fungerar offline
- Zustand med lokal lagring och valfri synkronisering via Supabase
- Vitest + Testing Library, oxlint, Prettier
- Berättarröst inspelad med ElevenLabs (se [tools/voice/README.md](tools/voice/README.md))

## Kom igång

Kräver Node.js 22 (LTS) eller senare.

```bash
npm install
npm run dev     # utvecklingsserver på http://localhost:5173
npm test        # kör testerna
npm run lint    # oxlint
npm run build   # typkontroll och produktionsbygge till dist/
npm run preview # kör produktionsbygget lokalt
```

## Publicera

Se [STEG-9.md](STEG-9.md) för GitHub Pages och familjekontot.

`npm run build` ger en statisk sida i `dist/`. Den kan läggas på vilken statisk värd som helst
som serverar från domänens rot, till exempel Cloudflare Pages, Netlify eller Vercel
(byggkommando `npm run build`, utdatamapp `dist`). https krävs för att spelet ska gå att
installera som app och fungera offline.

## Speldesign och roadmap

Hela speldesignen – monstren, uppdragen, kluringarna, veckobossen, föräldraläget och
milstolparna M1–M6 – finns i [docs/SPELDESIGN.md](docs/SPELDESIGN.md).
M1–M3 och M3b är byggda. Nästa steg är M4 (saker och märken).
