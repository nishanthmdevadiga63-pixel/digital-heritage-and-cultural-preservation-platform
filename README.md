# Digital Heritage Preservation Platform

History, culture, present condition, photographs and location of historical places across Karnataka,
with every fact and photograph traced to its source. A student project for UN SDG 11, Target 11.4.

| Folder | What it is |
|---|---|
| `frontend/` | The website: React (Vite), plain CSS. Pages: home, explore (search, filters, pages), place, districts, dynasties, map, condition, about. |
| `backend/` | The API: Java (Spring Boot) and PostgreSQL with Flyway migrations. See `backend/README.md` for the endpoints and the database tables. |
| `data-pipeline/` | Builds the statewide catalogue from Wikipedia, Wikimedia Commons and Wikidata and writes it as a migration. See `data-pipeline/README.md`. |
| `content/` | Hand-checked content and photos of the four pilot places, and the state outline. |
| `PRODUCT.md`, `DESIGN.md` | Who the site is for, and the visual system ("Cinematic Postcard"). |

## Run it on your computer

Needs Docker Desktop, Java 25 and Node 22. Create `backend/.env` from `backend/.env.example` first.

Database and API (the catalogue loads on first start):

```sh
cd backend
docker compose up -d
./mvnw spring-boot:run
```

Website, in a second terminal:

```sh
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Only the home page is open to everyone; every other page asks visitors to sign in and make a profile. Sign in with any 10-digit mobile number and the test code `1234`. The administrator is `9999999999` and has an Insights page at `/admin`. Tests: `./mvnw test` in `backend` (starts its own database).

After changing data, refresh the website's offline copy while the API runs:

```sh
cd frontend
npm run snapshot
```

Without `VITE_API_URL` the website runs entirely from its offline copy in `frontend/public/data`.
