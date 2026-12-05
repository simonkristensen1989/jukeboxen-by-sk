# Jukeboxen by SK — v0.7.1 (én iPad)

## Formål
Denne version er til ét fysisk iPad-sted, hvor gæster går hen og søger efter musik og lægger numre i kø. Der er ikke gæstelinks eller adgang fra gæsternes egne telefoner.

## Nyt i v0.7.1
- Køen er Jukeboxens egen kø og gemmes lokalt på iPad'en i browserens localStorage.
- Alle kan søge og tilføje numre fra den samme iPad.
- Start første nummer tager det første nummer ud af køen og starter det på Jukeboxens Spotify-afspiller.
- Når et nummer nærmer sig slutningen, forsøger appen automatisk at starte næste nummer i køen.
- Spring over og Tøm køen kræver administrator-PIN.
- Køen bevares ved genindlæsning på samme iPad/browser, men deles ikke med andre enheder.

## Kør på Mac til test
1. Pak ZIP-filen ud i en ny mappe.
2. Åbn Terminal i mappen.
3. Kør `python3 -m http.server 3000`.
4. Åbn `http://127.0.0.1:3000/`.
5. Log ind med den Spotify Premium-konto, der skal være jukeboxens konto.

## Vigtigt
- Dette er stadig en testversion. Automatisk overgang skal afprøves i Safari/iPad og kan påvirkes af iOS' regler for baggrundsafspilning.
- Køen er kun lokal i den browser, hvor appen kører. Ryd ikke browserdata, hvis køen skal bevares.
- PIN-koden er stadig en simpel lokal UI-lås i prototypen.
- Spotify Web Playback SDK kræver Spotify Premium.
- Senere kan vi tilføje gæsteadgang fra telefoner via en server, men det er bevidst ikke med i denne version.
\n\n## v0.7.1\n- Rettelse af Tøm køen: rydder både køen i hukommelsen og den gemte kø på enheden og opdaterer visningen med det samme.\n