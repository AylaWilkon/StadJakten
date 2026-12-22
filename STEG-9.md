# Steg 9 – Publicera StädJakten

## 1. Granska ändringarna

Projektet använder en befintlig GitHub-gren för molnsparning. Behåll lokal speldata tills du har kontrollerat att den finns i Supabase. Lägg aldrig in lösenord, sessioner, privata nycklar eller kopior av barnens data i GitHub.

1. Öppna förslaget från `supabase` till `main` under **Pull requests**.
2. Granska de 15 ändrade filerna under **Files changed**. Kontrollera särskilt att endast den publika Supabase-nyckeln finns i klienten och att RLS är aktiverat för `game_saves`.
3. Kontrollera under **Settings → Pages → Build and deployment** att **Source** är **GitHub Actions**. Arbetsflödet använder miljön `github-pages`.
4. När du är redo att publicera väljer du **Merge pull request** och bekräftar. Då startar publiceringen automatiskt.

## 2. Kontrollera publiceringen

1. Öppna **Actions → StädJakten Pages** och följ körningen för `main`. Vänta tills den är grön. Om ingen körning startade kan du välja **Run workflow** och grenen `main`.
2. Kontrollera adressen under **Settings → Pages**. För detta projekt är den normalt `https://aylawilkon.github.io/StadJakten/`. Ange samma adress i Supabase under **Authentication → URL Configuration → Site URL** och spara.
3. Vid framtida uppdateringar startar en push till `main` tester och publicering automatiskt.

## 3. Kontrollera första sparningen

1. Om framsteg redan finns på en annan adress ligger de kvar där. Uppdatera i så fall först spelet på den gamla adressen med denna version, logga in under föräldrainställningarna och invänta Synkroniserad innan du byter adress. Rensa inte webbplatsdata.
2. På surfplattan öppnar du Pages-adressen i vanligt läge. Lägg till på hemskärmen och öppna från ikonen medan du är online. Fortsätt använda samma ikon. Vänta tills ljudfilerna laddats ned innan du testar offline.
3. Tryck på Logga in med familjekonto och använd kontot från steg 7. Finns en molnkopia väljer du en lokal fyrsiffrig PIN-kod och Hämta från molnet. För en tom databas väljer du Kom igång, gör klart inställningarna och trycker på Starta spelet.
4. Kontrollera Molnsparning under föräldralägets inställningar. Vänta på Synkroniserad. Öppna Supabase → Table Editor → game_saves. Där ska det finnas en rad. Genomför ett uppdrag, vänta på Synkroniserad och uppdatera tabellen. revision ska öka. Dela inga skärmbilder med barnens uppgifter.
5. Testa återställning i en annan webbläsarprofil innan du förlitar dig på molnkopian. Kontrollera även att ett uppdrag utan nät syns efter återanslutning och att revision ökar igen.

## Viktigt om sparningen

Spela i en flik på en enhet åt gången. Appen kontrollerar molnet efter ändringar, när den återfår kontakt, när den blir synlig och ungefär en gång per minut i förgrunden. Vid konflikt ersätter ditt val hela den andra kopian. Vänta med att välja om du är osäker. Synkronisering ger ingen versionshistorik.

PIN-koden stannar på enheten. Utloggning lämnar den lokala spelkopian kvar. Lokal återställning raderar inte molnkopian. Använd bara familjens betrodda enhet. Den publika klientnyckeln finns i src/lib/cloud.ts. Behåll RLS och reglerna från steg 4 aktiverade. Kontrollera autentisering och regler vid synkroniseringsfel. Rensa inte enhetens data vid fel.
