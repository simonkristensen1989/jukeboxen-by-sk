# Jukeboxen by SK — v0.8 (fælles kø)

## Formål
Denne version er til ét fysisk iPad-sted, hvor gæster går hen og søger efter musik og lægger numre i kø. Der er ikke gæstelinks eller adgang fra gæsternes egne telefoner.

## Nyt i v0.8
- Køen deles via Supabase mellem iPad og admin-side.
- Alle kan søge og tilføje numre fra den samme iPad.
- Start første nummer tager det første nummer ud af køen og starter det på Jukeboxens Spotify-afspiller.
- Når et nummer nærmer sig slutningen, forsøger appen automatisk at starte næste nummer i køen.
- Admin-siden (`admin.html`) bruger Supabase e-mail/adgangskode og RLS-beskyttelse.
- Admin kan flytte, fjerne og tømme numre samt sende spring-over til iPad-afspilleren.

## Supabase
1. Kør hele `supabase-rpc.sql` i Supabase SQL Editor.
2. Kontrollér, at `queue_items` er aktiveret i `supabase_realtime`.
3. `supabase.js` indeholder kun projektets offentlige publishable key.

## Kør på Mac til test
1. Pak ZIP-filen ud i en ny mappe.
2. Åbn Terminal i mappen.
3. Kør `python3 -m http.server 3000`.
4. Åbn `http://127.0.0.1:3000/`.
5. Log ind med den Spotify Premium-konto, der skal være jukeboxens konto.

## Vigtigt
- Dette er stadig en testversion. Automatisk overgang skal afprøves i Safari/iPad og kan påvirkes af iOS' regler for baggrundsafspilning.
- Den gamle PIN-adgang er fjernet fra iPad-siden.
- Spotify Web Playback SDK kræver Spotify Premium.
\n\n## v0.7.1\n- Rettelse af Tøm køen: rydder både køen i hukommelsen og den gemte kø på enheden og opdaterer visningen med det samme.\n