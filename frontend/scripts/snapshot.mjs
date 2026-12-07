// Saves the API's answers as static files in public/data, so the website works without the server.
// Run with the API running:  npm run snapshot   (or API_URL=https://… npm run snapshot)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const API = (process.env.API_URL ?? 'http://localhost:8080').replace(/\/+$/, '')
const out = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'data')

async function get(path) {
  const response = await fetch(`${API}${path}`)
  if (!response.ok) throw new Error(`${path}: ${response.status}`)
  return response.json()
}

const [lookups, places] = await Promise.all([get('/api/lookups'), get('/api/places/all')])
rmSync(out, { recursive: true, force: true })
mkdirSync(join(out, 'places'), { recursive: true })
writeFileSync(join(out, 'catalogue.json'), JSON.stringify({ ...lookups, places, savedAt: new Date().toISOString() }))
for (const place of places) {
  writeFileSync(join(out, 'places', `${place.id}.json`), JSON.stringify(await get(`/api/places/${place.id}`)))
}
console.log(`Saved ${places.length} places from ${API} to public/data.`)
