# Data pipeline: Karnataka heritage catalogue

Builds the place catalogue from public, openly licensed sources and writes it into the database
as a Flyway migration. Every text field is quoted from the Wikipedia article listed in the place's
sources (with the exact revision); every photograph comes from Wikimedia Commons with its author
and licence. Nothing is invented: a section the article does not cover is stored as empty, and the
website shows it as "not yet recorded".

## Steps

Run from this folder with Python 3.12 (no extra packages).

| Step | Command | What it does |
|---|---|---|
| 1 | `python -I fetch.py` | Fetches each article in `catalogue.tsv` (text, coordinates, Kannada title, photos and their licences) into `raw/`. Cached: re-running fetches only what is missing. Wikipedia rate-limits; a full run takes about an hour. |
| 1b | `python -I wikidata.py` | Adds coordinates and Kannada labels from Wikidata for articles that lack them. |
| — | `python -I resolve.py` | Lists search suggestions for catalogue titles that were not found. Fix the title in `catalogue.tsv`, delete the `raw/` file and fetch again. |
| 2 | `python -I build.py` | Turns `raw/` into `out/places.json` and lists every dropped entry with the reason. |
| 3 | `python -I seed.py` | Writes `backend/src/main/resources/db/migration/V4__seed_catalogue.sql`. |
| 4 | `npm run snapshot` (in `frontend`, with the API running) | Saves the API's answers into `frontend/public/data` for the offline copy. |

## Rules in `build.py`

- **Kept only if** the article exists, its coordinates fall inside the Karnataka boundary, and it has at least one openly licensed photograph (CC BY, CC BY-SA, CC0 or public domain).
- **Summary**: the article's first two sentences.
- **History**: up to eight sentences from history sections that carry a date, in date order.
- **Architecture, culture, natural surroundings**: the first paragraphs of sections with matching headings.
- **Dynasties**: assigned in `catalogue.tsv`, kept only when the article names the dynasty.
- **Earliest date**: the first date in the opening sentences, otherwise the earliest timeline date.
- **Protection**: "ASI" only when the article says the place is protected or maintained by the ASI, or is a monument of national importance; UNESCO follows the catalogue; otherwise "not stated".

## Changing the data later

Never edit a migration that has already run. To refresh or add places, change `catalogue.tsv` or the
rules, run the steps, and save the output of `seed.py` as a new migration (for example `V5__…`) that
deletes and re-inserts the generated places, or add places one by one through the admin API.

The four pilot places (Mysore Palace, Srirangapatna Fort, Chamundi Betta, Shivagange Betta) keep
their hand-checked text and team visits; the pipeline only adds their dynasty, period and protection.
