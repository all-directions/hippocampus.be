# hippocampus.be: statische versie

Vervangt de oude VB.NET-site (inhoud uit de SQL-database `AD_Sites`, URL's via een stored procedure) door
gewone HTML-bestanden op Azure Static Web Apps. Er draait geen servercode meer en er is geen database meer nodig.
Alleen het contactformulier gebruikt een aparte Azure Function (repo `all-directions/adms.be`).

## Inhoud aanpassen

| Map/bestand | Wat |
|---|---|
| `content/nl`, `content/en`, `content/de` | De tekst van elke pagina (alleen het middendeel). **Hier pas je de inhoud aan.** |
| `content/<taal>/popups/` | De popups: menu's (restaurant) en kamers (hotel). |
| `src/partials/` | Header (menu), footer en de fotogalerijen, per taal. |
| `src/assets/` | Eigen CSS/JS (`site.css`, `site.js`), lettertypes en GLightbox. |
| `static/` | Afbeeldingen, pdf's en de CSS van de originele template. Wordt 1-op-1 gekopieerd. |
| `config.json` | Domein, adres van de formulier-Function en Turnstile-site key. `noindex` = testmodus. |
| `build.py` | Bouwt `site/` (Python 3, geen extra packages). |
| `site/` | Resultaat. Wordt door GitHub Actions gebouwd en staat niet in Git. Pas het nooit rechtstreeks aan. |

Elk inhoudsbestand begint met een kop:

```html
<!--
title: Hippocampus: restaurant met klasse
description: Tekst voor Google (± 150 tekens).
-->
<section>…</section>
```

**Werkwijze:** pas het bestand aan → `python3 build.py` → bekijk lokaal met `python3 tools/serve.py`
(http://localhost:8080) → commit en push naar `main`. GitHub Actions bouwt en publiceert de site.
Het Turnstile-vakje laadt lokaal wel, maar verzenden lukt alleen vanaf een toegelaten domein.

### Veelvoorkomende wijzigingen

- **Nieuw seizoensmenu:** `content/nl/popups/seizoensmenu.html` (EN: `seasonal.html`, DE: `saison.html`).
  De menu-popups gebruiken een vaste opmaak; pas alleen de tekst aan, geen stijlen of harde spaties:

  ```html
  <div class="hp-menu">
  <h1>Herfstsymphonie 2026</h1>
  <p class="hp-menu-intro">Korte omschrijving (optioneel)</p>
  <p class="hp-menu-note">Opmerking, bv. enkel op vrijdag (optioneel)</p>
  <ol class="hp-courses">                          <!-- gangen, met ~ ertussen -->
  <li>Eerste regel<br />Tweede regel</li>
  <li class="hp-course-extra">Extra gerecht <span class="hp-extra-price">€ 18</span></li>
  </ol>
  <ul class="hp-prices">                           <!-- naam ...... prijs; voor à la carte: class="hp-prices hp-carte" -->
  <li><span>Menu (exclusief wijnen)</span><span>€ 88</span></li>
  </ul>
  </div>
  ```
- **Kerst-/Sylvester-/Valentijnmenu (pdf):** zet de pdf en de miniatuur (`…_150.jpg`) in `static/UserFiles/File/PDF/`
  en pas het blok `<!-- speciale menu's -->` aan in `content/<taal>/home.html` en `restaurant.html`.
- **Een menu tonen of verbergen:** in `content/<taal>/restaurant.html` staat bij elke tegel
  `style="display:none;"` (verborgen) of niet. De tegel verwijst met `data-popup="naam"` naar
  `content/<taal>/popups/naam.html`.
- **Foto toevoegen aan de galerij:** origineel in `static/images/Hippocampus/Fotosgallerij/`, miniatuur (370 px breed)
  in `…/Fotosgallerij/370/`, en een regel toevoegen in `src/partials/gallery-nl.html` (en `-en`, `-de`).
  `data-filter` bepaalt de categorie (Restaurant, Hotel, Feesten, Zeilen).

`build.py` meldt het als een popup of een afbeelding ontbreekt.

## Reservaties

`/reserveren/` (EN `/en/reservation/`, DE `/de/reservierung/`): een aanvraagformulier, geen boekingssysteem.
De aanvraag gaat als mail naar het ontvangstadres van de Function (`Sites__hippocampus_be__To`), met de klant als
Reply-To en een onderwerp als *"Hippocampus: Reservatieaanvraag: za 5 dec 2026, 19:30, 4 pers. – Jan Peeters"*.
De mail is altijd in het Nederlands, ook als de klant de Engelse of Duitse pagina gebruikte (de taal staat erbij).
Er wordt niets opgeslagen; de klant krijgt geen mail, maar ziet dat de reservatie pas definitief is na bevestiging.

De regels staan in `config.json` onder `reservations`:

| Sleutel | Betekenis |
|---|---|
| `maxMonthsAhead` | Hoe ver vooruit (3 maanden). Op de dag zelf reserveren kan nooit. |
| `restaurant.days` / `group.days` | Toegelaten weekdagen: 0 = zondag … 6 = zaterdag (restaurant: 4, 5, 6). |
| `restaurant.times`, `group.lunch`, `group.dinner` | Eerste en laatste uur; daartussen per half uur. |
| `restaurant.persons`, `group.persons` | Minimum en maximum aantal personen (2–10 en 10–60). |
| `closed` | Gesloten dagen, bv. `["2026-12-24", "2027-01-01"]`. |
| `extraOpen` | Extra dagen waarop het restaurant (niet de groepen) open is, bv. een zondag met Kerstmis. |

Daarna `python3 build.py` (of gewoon pushen). De controle gebeurt in de browser; de chef bevestigt elke aanvraag
zelf, dus een aanvraag die er toch doorheen glipt kan geen kwaad.

## URL's

| NL | EN | DE |
|---|---|---|
| `/` | `/en/` | `/de/` |
| `/chef/` | `/en/chef/` | `/de/chef/` |
| `/restaurant/` | `/en/restaurant/` | `/de/restaurant/` |
| `/hotel/` | `/en/hotel/` | `/de/hotel/` |
| `/zeiljacht/` | `/en/yacht/` | `/de/yacht/` |
| `/contact/` | `/en/contact/` | `/de/contact/` |
| `/contact/bevestiging/` | `/en/contact/confirmation/` | `/de/contact/confirmation/` |
| `/reserveren/` | `/en/reservation/` | `/de/reservierung/` |
| `/reserveren/bevestiging/` | `/en/reservation/confirmation/` | `/de/reservierung/bestaetigung/` |

Oude URL's blijven werken: `/E/…` en `/D/…` geven een 301 naar `/en/…` en `/de/…`, `/Default.aspx` naar `/`.
`/Restaurant/`, `/Hotel/` en `/Contact/` (met hoofdletter) tonen dezelfde pagina. Elke pagina heeft
`hreflang`-links naar de andere talen, en er is een `sitemap.xml`.

## Contactformulier

Het formulier post (JSON, via `site.js`) naar de Function uit `config.json` → `contactForm.endpoint`.
Het ontvangstadres staat **in de Function** (`Sites__hippocampus_be__To`), niet in het formulier.
Cloudflare Turnstile vervangt de oude controlevraag ("vul het jaartal in"). De `turnstileSiteKey` in
`config.json` is de site key van de widget *Webformulieren All Directions* (gedeeld met de andere sites).

## Publiceren

1. Static Web App `stapp-hippocampusbe-prod` (Free) in `rg-web-prod-weu`, bron *Other*. Testadres: https://calm-forest-0f7745503.4.azurestaticapps.net
2. Deploymenttoken in het GitHub-secret `AZURE_STATIC_WEB_APPS_API_TOKEN`.
3. Push naar `main` → workflow `.github/workflows/azure-static-web-apps.yml` bouwt `site/` en publiceert.
4. Zolang `"noindex": true` in `config.json` staat, stuurt de site `X-Robots-Tag: noindex`. Zet het op
   `false` bij het live zetten.

## Bewuste wijzigingen tegenover de oude site

- **Geen database, geen beheerscherm.** `Login.aspx`, `WebpageEdit.aspx`, `FileManager.aspx`, `Mailing.aspx`,
  de PHP-scripts van de template en de mailrelay `CommonScripts/FormDo.aspx` zijn weg.
- **Contactformulier** via de nieuwe Function, met Turnstile en een honeypot in plaats van de jaartal-vraag.
- **Geen externe scripts of fonts:** jQuery en de template-JavaScript (`core.min.js`, 1 MB) vervangen door
  `site.js` (± 8 kB). Google Fonts lokaal (Work Sans, Oswald, Old Standard TT; OFL-licentie in `src/assets/fonts`).
  lightGallery (GPL) vervangen door GLightbox (MIT).
- **YouTube** laadt pas na een klik, via `youtube-nocookie.com`. Geen cookies zonder klik.
- **Popups** (menu's, kamers) worden mee in de pagina gebouwd (`<dialog>`) in plaats van met AJAX opgehaald.
- **Taalvlaggen** gaan naar dezelfde pagina in de andere taal (vroeger altijd naar de homepage). In de NL-header stond
  een niet-afgesloten link rond het telefoonnummer. Dat is rechtgezet.
- **`lang`-attribuut** per taal (was overal `en`), en zoomen op gsm is weer toegelaten.
- De verborgen melding over oudejaar 2021 uit de template is weg.
- **Fotogalerij** zonder masonry-animatie: een gewoon raster met filter en lightbox.
- Security headers via `staticwebapp.config.json`: CSP, HSTS, X-Frame-Options en nosniff.
- **Pagina-effecten** (preloader, inschuivende elementen met class `wow`, Winona-knoppen, naar-boven-knop) zitten in
  `site.js`, zonder jQuery. Op gsm en bij "beweging beperken" in het besturingssysteem zijn de animaties uit.
- CSS- en JS-links krijgen een versie-hash (`?v=…`), zodat bezoekers na een wijziging meteen de nieuwe versie zien.
