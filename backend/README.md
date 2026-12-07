# Karnataka heritage website: backend

Java (Spring Boot 4) API with PostgreSQL.

## Run on your computer

Needs Docker Desktop (running), Java 25 or newer, and Maven.

1. Create `.env` from `.env.example` and set `DB_PASSWORD` and `ADMIN_PASSWORD` (12+ characters).
2. Start the database: `docker compose up -d`
3. Start the API: `mvn spring-boot:run`
4. Open http://localhost:8080/api/health

Run the commands inside the `backend` folder. Tables and the whole catalogue of places are created automatically.

Tests: `mvn test` (starts its own temporary database).

## Addresses

| Method and path | Who | Purpose |
|---|---|---|
| GET `/api/health` | anyone | Checks the server and database |
| GET `/api/places?q=&district=&category=&dynasty=&era=&unesco=&visited=&sort=&page=&size=` | anyone | Search and filter, one page at a time (size up to 60). sort: relevance, curated, name, oldest, newest, district |
| GET `/api/places/all` | anyone | Every place in short form (map, offline copy) |
| GET `/api/places/near?lat=&lon=&radiusKm=&limit=` | anyone | Places near a point, nearest first |
| GET `/api/places/{id}` | anyone | One place in full |
| GET `/api/places/{id}/nearby?radiusKm=&limit=` | anyone | Other places near this one |
| GET `/api/lookups` | anyone | Districts, kinds of place, periods, dynasties and totals in one answer |
| GET `/api/districts`, `/api/districts/{id}` | anyone | Districts with their division and number of places |
| GET `/api/dynasties`, `/api/dynasties/{id}` | anyone | Dynasties with dates, capital and number of places |
| GET `/api/eras`, `/api/categories`, `/api/stats` | anyone | Periods, kinds of place, totals |
| GET `/api/places/{id}/survey` | anyone | Survey questions |
| POST `/api/places/{id}/survey/responses` | anyone, limited per hour | Submit answers |
| GET `/api/places/{id}/survey/results` | anyone | Counts and percentages |
| POST `/api/auth/code` | anyone, limited | Ask for a sign-in code for a mobile number |
| POST `/api/auth/verify` | anyone, limited | Sign in or join with the code; returns a session token |
| POST `/api/auth/sign-out` | member | End the session |
| GET `/api/me`, PUT `/api/me/profile` | member | Own profile: name and native place |
| GET `/api/admin/insights` | admin | Counts only: visits, members, members by native district, most-read places |
| POST `/api/track/visit`, `/api/track/places/{id}` | anyone, limited | Add one to today's visits or a place's views (nothing about the visitor is kept) |
| GET `/api/admin/team-photos`, `/api/admin/team-photos/{file}` | admin | The team's field-visit photographs |
| GET `/api/admin/me` | admin | Check the login |
| POST `/api/admin/places`, PUT and DELETE `/api/admin/places/{id}` | admin | Manage places |
| POST `/api/admin/places/{id}/observations` | admin | Record condition |
| PUT and DELETE `/api/admin/observations/{id}` | admin | Correct or remove |
| POST `/api/admin/places/{id}/survey/questions` | admin | Add a question |
| DELETE `/api/admin/survey/questions/{id}` | admin | Remove a question |
| DELETE `/api/admin/survey/responses/{id}` | admin | Remove a response |
| GET `/api/admin/survey/export.csv` | admin | Back up all answers |

`requests.http` has a ready example of each.

## Database

Tables live in the `heritage` schema.

| Table | Holds | Links |
|---|---|---|
| `division` | The four revenue divisions | |
| `district` | All 31 districts, Kannada names, headquarters | `division` |
| `place_category` | Kinds of place (temple, fort, basadi…) | |
| `era` | Broad periods used for browsing | |
| `dynasty` | Ruling houses with dates, capital and source | `era` |
| `place` | One row per place: names, summary, architecture, coordinates, period, protection status, visitor notes, team visit | `district`, `place_category`, `era` |
| `place_dynasty` | Which dynasties built or ruled a place (many to many, ordered) | `place`, `dynasty` |
| `history_entry`, `culture_note` | Ordered text of each place | `place` |
| `place_image` | Photographs with author, licence, size and caption | `place` |
| `place_source` | Sources with the revision that was read | `place` |
| `observation` | Dated condition notes from field visits | `place` |
| `survey_question`, `survey_option`, `survey_response`, `survey_answer` | The visitor survey | `place` |
| `app_user` | Members: mobile number, role (USER or ADMIN), name, native district, town and nearest heritage place | `district`, `place` |
| `user_session` | Sign-in sessions (only a SHA-256 hash of each token) | `app_user` |
| `site_visit_day`, `place_view` | Daily visit totals and per-place view totals for the admin insights | `place` |

`place_listing` is a read-only view with display names joined in, for exports and reports.

Indexes: full-text search (`place.search_vector`, a generated column with a GIN index, English
stemming plus Kannada names as written), foreign keys (district, category, era, dynasty),
`(latitude, longitude)` for distance searches, partial indexes for UNESCO and featured places, and
`lower(name)` for prefix matching. A trigger keeps `place.updated_at` current.

The catalogue in `V4__seed_catalogue.sql` is generated by `../data-pipeline` from Wikipedia,
Wikimedia Commons and Wikidata; see its README.

Change the structure by adding a new file such as `V3__description.sql` in
`src/main/resources/db/migration`. Never edit a migration that has already run.
After the first start, edit content through the admin API.

## Deploy: Supabase (database)

1. Create a free project and save its database password.
2. Open **Connect** and copy the **Session pooler** details (port 5432).
3. Do not add `heritage` to the exposed schemas of the Data API. Row level security is
   switched on for every table as a second safeguard.

## Deploy: Render (API)

1. Put the project on GitHub (check that `.env` is not included).
2. Create a **Web Service**, root directory `backend`, runtime **Docker**, free instance.
3. Add environment variables:

| Name | Value |
|---|---|
| `DB_URL` | `jdbc:postgresql://<pooler-host>:5432/postgres?sslmode=require` |
| `DB_USERNAME` | `postgres.<project-ref>` |
| `DB_PASSWORD` | your database password |
| `ADMIN_USERNAME` | your choice |
| `ADMIN_PASSWORD` | a long password used nowhere else |
| `ALLOWED_ORIGINS` | your website address, for example `https://your-site.vercel.app` |
| `AUTH_ADMIN_CODE` | a private 4-digit code for the administrator number (required on a public server) |
| `AUTH_FIXED_CODE` | the shared member code while no SMS service is connected (default `1234`) |

4. Health check path: `/api/health`

## Deploy: Vercel (website)

Root directory `frontend`, environment variable `VITE_API_URL` = your Render address.

## Free plan care

- Render sleeps when idle and Supabase pauses after a week without activity. A free daily
  ping of `/api/health` counts as database activity. Open the site before a demo.
- There are no automatic backups on the free database. Download the survey CSV regularly.

## Sign-in (test mode)

Members sign in with a mobile number and a one-time code. No SMS service is connected yet, so the
code set by `AUTH_FIXED_CODE` (default `1234`) works for every number, and the sign-in page shows it.
Numbers are exactly 10 digits starting with 6 to 9; codes are exactly 4 digits.
When `AUTH_ADMIN_CODE` is set, the administrator number needs that code instead of the shared one, the
sign-in page shows no hint for it, and five wrong codes lock that number for an hour. Always set it on
a server others can reach. The team's names come from `TEAM_INSTITUTION`, `TEAM_MEMBERS` and
`TEAM_GUIDES` (comma-separated) and are served only at `/api/admin/team`.
The administrator is the number `9999999999` (created by `V5__users.sql`); a session of that member
can also use every `/api/admin` address. Before going live, connect an SMS gateway in
`AccountService.sendCode` and set `AUTH_FIXED_CODE` to empty: sign-in then stays off until it works.

Send the token as `Authorization: Bearer <token>`. Sessions last 30 days.

The team's field-visit photographs live in `src/main/resources/team-photos` and are served only to
the administrator. Public place answers leave the photo name out.

## Limits to know

- One admin login, set by environment variables.
- Photos are not uploaded to the API. Add them to `frontend/public/images`, or give an https address.
- Rate limits are held in memory and reset on restart.
