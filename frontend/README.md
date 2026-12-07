# Karnataka heritage website: frontend

React + Vite, plain CSS Modules.

## Run

```
npm install
npm run dev
```

Open the address shown in the terminal (usually http://localhost:5173).

## Where the content comes from

With `VITE_API_URL` set (see `.env.example`; put your value in `.env.local`), places come from
the Java API in `../backend`. A saved copy is shown while the server wakes up, or if it cannot
be reached. Without the variable, the site uses only the saved copy.

Add or change places and condition notes through the API: see `../backend/requests.http`.

The saved copy lives in `public/data` and is the API's own answers, saved as files. Refresh it
after the data changes, with the API running (set `API_URL` to use another server):

```
npm run snapshot
```

## Deploy on Vercel

Set the project's root directory to `frontend`, `VITE_API_URL` to your API address and
`VITE_SITE_URL` to the website's own address (used by social previews). `vercel.json` handles
page addresses, caching and security headers.
