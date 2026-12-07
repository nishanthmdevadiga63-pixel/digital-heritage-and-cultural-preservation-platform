"""Step 2: turn raw Wikipedia records into structured, sourced place records (out/places.json).

Every text field is taken from the article named in the place's sources. Nothing is invented:
when an article has no matching section, the field stays empty and the website shows it as missing.
"""
import datetime, html, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).parent
RAW = ROOT / "raw"
OUT = ROOT / "out"

# Places that already exist in the database keep their hand-checked content and ids.
PILOT_IDS = {"Mysore Palace": "mysore-palace", "Srirangapatna Fort": "srirangapatna-fort",
             "Chamundi Hills": "chamundi-betta", "Shivagange": "shivagange-betta"}

DISTRICT_IDS = {
    "Bagalkot": "bagalkot", "Ballari": "ballari", "Belagavi": "belagavi", "Bengaluru Rural": "bengaluru-rural",
    "Bengaluru Urban": "bengaluru-urban", "Bidar": "bidar", "Chamarajanagar": "chamarajanagar",
    "Chikkaballapur": "chikkaballapur", "Chikkamagaluru": "chikkamagaluru", "Chitradurga": "chitradurga",
    "Dakshina Kannada": "dakshina-kannada", "Davanagere": "davanagere", "Dharwad": "dharwad", "Gadag": "gadag",
    "Hassan": "hassan", "Haveri": "haveri", "Kalaburagi": "kalaburagi", "Kodagu": "kodagu", "Kolar": "kolar",
    "Koppal": "koppal", "Mandya": "mandya", "Mysuru": "mysuru", "Raichur": "raichur", "Ramanagara": "ramanagara",
    "Shivamogga": "shivamogga", "Tumakuru": "tumakuru", "Udupi": "udupi", "Uttara Kannada": "uttara-kannada",
    "Vijayanagara": "vijayanagara", "Vijayapura": "vijayapura", "Yadgir": "yadgir"}

# Catalogue dynasty name -> (database id, words that must appear in the article to keep the link)
DYNASTIES = {
    "Maurya Empire": ("maurya", r"Maurya|Ashoka|Asoka"),
    "Satavahana dynasty": ("satavahana", r"Satavahana"),
    "Kadamba dynasty": ("kadamba", r"Kadamba"),
    "Western Ganga dynasty": ("western-ganga", r"Ganga dynasty|Western Ganga|Gangas"),
    "Chalukyas of Badami": ("badami-chalukya", r"Chalukya"),
    "Rashtrakuta": ("rashtrakuta", r"Rashtrakuta"),
    "Nolamba dynasty": ("nolamba", r"Nolamba"),
    "Alupa dynasty": ("alupa", r"Alupa"),
    "Chalukyas of Kalyani": ("kalyani-chalukya", r"Chalukya"),
    "Kadambas of Hangal": ("kadambas-of-hangal", r"Kadamba"),
    "Ratta dynasty": ("ratta", r"Ratta"),
    "Chola dynasty": ("chola", r"Chola"),
    "Santara dynasty": ("santara", r"Santara"),
    "Hoysala Empire": ("hoysala", r"Hoysala"),
    "Yadava dynasty": ("seuna-yadava", r"Yadava|Seuna"),
    "Kakatiya dynasty": ("kakatiya", r"Kakatiya"),
    "Vijayanagara Empire": ("vijayanagara", r"Vijayanagar"),
    "Bahmani Sultanate": ("bahmani", r"Bahmani"),
    "Barid Shahi dynasty": ("barid-shahi", r"Barid"),
    "Adil Shahi dynasty": ("adil-shahi", r"Adil Shah|Adilshah|Adil-Shah"),
    "Bijapur Sultanate": ("adil-shahi", r"Adil Shah|Adilshah|Bijapur Sultanate"),
    "Keladi Nayaka": ("keladi-nayaka", r"Keladi|Ikkeri Nayaka"),
    "Nayakas of Chitradurga": ("chitradurga-nayaka", r"Nayaka"),
    "Kempe Gowda": ("kempe-gowda", r"Kempe ?Gowda|Kempegowda"),
    "Kingdom of Mysore": ("mysore", r"Wadiyar|Wodeyar|Tipu|Hyder Ali|Kingdom of Mysore|Mysore Kingdom|Maharaja of Mysore"),
    "Haleri dynasty": ("haleri", r"Haleri|Raja of Coorg|Rajas of Coorg|Kodagu Raja|Lingarajendra|Veerarajendra"),
    "Maratha Empire": ("maratha", r"Maratha|Shivaji"),
    "Kittur Desai": ("kittur", r"Kittur|Chennamma"),
    "British Raj": ("british", r"British"),
}

CATEGORY_IDS = {"Temple": "temple", "Temple complex": "temple-complex", "Cave temple": "cave-temple", "Basadi": "basadi",
                "Monolith": "monolith", "Fort": "fort", "Hill fort": "hill-fort", "Palace": "palace", "Tomb": "tomb",
                "Mosque": "mosque", "Dargah": "dargah", "Madrasa": "madrasa", "Church": "church",
                "Gurudwara": "gurudwara", "Monastery": "monastery", "Matha": "matha", "Shrine": "shrine",
                "Pilgrimage site": "pilgrimage-site", "Hill": "hill", "Archaeological site": "archaeological-site",
                "Geological monument": "geological-monument", "Monument": "monument", "Garden": "garden"}

# (id, first year, last year) in the same order as the era table
ERAS = [("prehistoric", None, -301), ("ancient", -300, 539), ("early-medieval", 540, 972), ("medieval", 973, 1335),
        ("vijayanagara", 1336, 1564), ("early-modern", 1565, 1798), ("colonial", 1799, 1946), ("modern", 1947, None)]

FREE_LICENCE = re.compile(r"^(CC BY(-SA)? [0-9.]+( [A-Za-z]+)?|CC0|Public domain|PD.*)$", re.I)
SKIP_FILE = re.compile(r"map|locator|logo|plan\b|layout|flag|icon|seal|emblem|coat_of_arms|diagram|chart|\.svg|"
                       r"Commons-logo|Wiki|signature|stamp|banknote|coin", re.I)

HISTORY_HEADINGS = re.compile(r"histor|chronolog|origin|inscription|construction|background|etymology|legacy|period", re.I)
ARCH_HEADINGS = re.compile(r"architect|description|structure|design|layout|plan|features|sculpt|monument|temple|fort|"
                           r"complex|building|interior|exterior|gopura|shrine|mandapa|walls|bastion|tomb|dome|palace", re.I)
CULTURE_HEADINGS = re.compile(r"festiv|culture|religio|worship|legend|myth|signific|tradition|pilgrim|ritual|fair|"
                              r"jatra|utsava|rathotsava|dasara|celebrat|belief|deity|importance|popular culture", re.I)
ENV_HEADINGS = re.compile(r"geograph|location|setting|climate|flora|fauna|ecolog|wildlife|natural|landscape|environment", re.I)
STOP_HEADINGS = re.compile(r"see also|references|notes|bibliography|external links|further reading|gallery|citations|sources", re.I)

YEAR_PATTERNS = [
    (re.compile(r"\b(\d{1,2})(?:st|nd|rd|th)[ -]century\s*(BCE|BC)\b"), "century-bce"),
    (re.compile(r"\b(\d{1,2})(?:st|nd|rd|th)[ -]century\b"), "century"),
    (re.compile(r"\b(\d{2,4})\s*(BCE|BC)\b"), "year-bce"),
    (re.compile(r"\b(?:c\.\s*|circa\s+|around\s+|in\s+|by\s+|from\s+|of\s+|year\s+)?(1[0-9]{3}|[3-9][0-9]{2})(?:\s*(?:CE|AD|A\.D\.))?\b"), "year"),
]


def clean(text):
    text = re.sub(r"\s*\((?:[^()]*?(?:Kannada|IAST|pronounced|lit\.|Urdu|Persian|Sanskrit|Hindi|Marathi|Telugu|Tulu|"
                  r"Kodava|ISO|IPA|\[|listen)[^()]*?)\)", "", text)
    text = re.sub(r"\s*\([^()]*[ಀ-೿][^()]*\)", "", text)
    text = re.sub(r"\[\d+\]|\[citation needed\]|\[note \d+\]", "", text)
    text = re.sub(r"\s+([,.;:])", r"\1", text)
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()


def sentences(paragraph):
    parts = re.split(r"(?<=[.!?])\s+(?=[A-Z\"'(])", paragraph)
    out = []
    for p in parts:
        # Rejoin breaks after abbreviations such as "c." or "St.".
        if out and re.search(r"\b(?:c|ca|St|Dr|Mr|No|Fig|approx|i\.e|e\.g|A\.D|vs)\.$", out[-1]):
            out[-1] += " " + p
        else:
            out.append(p)
    return [s.strip() for s in out if s.strip()]


def sections(text):
    """[(heading path, [paragraphs])] with the lead under ''."""
    result, heading, buf = [], "", []
    for line in text.split("\n"):
        m = re.match(r"^(=+)\s*(.*?)\s*=+$", line)
        if m:
            result.append((heading, buf))
            heading, buf = m.group(2), []
        elif line.strip():
            buf.append(clean(line))
    result.append((heading, buf))
    return [(h, [p for p in ps if len(p) > 40]) for h, ps in result]


def limit(text, n):
    if len(text) <= n:
        return text
    cut = text[:n]
    end = max(cut.rfind(". "), cut.rfind(".\""))
    return cut[: end + 1] if end > n * 0.5 else cut.rsplit(" ", 1)[0] + "…"


def gather(secs, pattern, max_chars, max_paras=3, exclude=None):
    out, total = [], 0
    for heading, paras in secs:
        if not heading or STOP_HEADINGS.search(heading) or not pattern.search(heading):
            continue
        if exclude and exclude.search(heading):
            continue
        for p in paras[:2]:
            if total >= max_chars or len(out) >= max_paras:
                return out
            p = limit(p, max_chars - total)
            out.append(p)
            total += len(p)
    return out


def date_of(sentence):
    """(label, sort year) of the first date in a sentence, or None."""
    best = None
    for pattern, kind in YEAR_PATTERNS:
        for m in pattern.finditer(sentence):
            n = int(m.group(1))
            if kind == "century-bce":
                label, year = f"{n}{suffix(n)} century BCE", -(n * 100) + 50
            elif kind == "century":
                if n > 21: continue
                label, year = f"{n}{suffix(n)} century", (n - 1) * 100 + 50
            elif kind == "year-bce":
                label, year = f"{n} BCE", -n
            else:
                if n > 2026: continue
                # Bare numbers such as "300 steps" are not dates; demand a 4-digit year or a date word.
                if n < 1000 and not re.search(r"(c\.|circa|CE|AD|A\.D\.)", m.group(0)):
                    continue
                label, year = (f"c. {n}" if re.match(r"c\.|circa|around", m.group(0)) else str(n)), n
            if best is None or m.start() < best[2]:
                best = (label, year, m.start())
        if best and kind.startswith("century"):
            break
    return (best[0], best[1]) if best else None


def suffix(n):
    return "th" if 10 <= n % 100 <= 20 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")


def timeline(secs):
    candidates = []
    seen = set()
    for heading, paras in secs:
        if heading and (STOP_HEADINGS.search(heading) or not (HISTORY_HEADINGS.search(heading) or ARCH_HEADINGS.search(heading))):
            continue
        weight = 0 if (not heading or HISTORY_HEADINGS.search(heading)) else 1
        for p in paras:
            for s in sentences(p):
                if len(s) < 40 or len(s) > 420:
                    continue
                d = date_of(s)
                if not d:
                    continue
                key = d[0]
                if key in seen:
                    continue
                seen.add(key)
                candidates.append((weight, d[1], d[0], s))
    # History sections first, then up to eight entries in date order.
    chosen = sorted(candidates, key=lambda c: c[0])[:8]
    return [{"when": c[2], "text": c[3]} for c in sorted(chosen, key=lambda c: c[1])]


def strip_html(value):
    value = re.sub(r"<[^>]+>", "", value or "")
    return re.sub(r"\s+", " ", html.unescape(value)).strip()


def images(raw):
    out = []
    lead = raw.get("lead_image")
    for title in raw["files"]:
        info = raw["imageinfo"].get(title) or raw["imageinfo"].get(title.replace("_", " "))
        if not info or SKIP_FILE.search(title):
            continue
        meta = info.get("extmetadata", {})
        licence = strip_html(meta.get("LicenseShortName", {}).get("value", ""))
        if not FREE_LICENCE.match(licence):
            continue
        if info.get("mime") not in ("image/jpeg", "image/png", "image/webp"):
            continue
        if (info.get("width") or 0) < 800:
            continue
        author = strip_html(meta.get("Artist", {}).get("value", ""))
        # Attribution is part of every open licence used here; a photograph with no named author is left out.
        if not author or re.fullmatch(r"(?i)unknown( author)?|anonymous", author.strip()):
            continue
        author = limit(re.sub(r"\s*\(talk\)", "", author), 120)
        url = (info.get("thumburl") or info.get("url")).split("?")[0]
        caption = strip_html(meta.get("ImageDescription", {}).get("value", ""))
        caption = re.sub(r"^This is a photo of (a )?monument[^.]*\.?\s*", "", caption, flags=re.I)
        licence_url = meta.get("LicenseUrl", {}).get("value") or None
        if licence_url and licence_url.startswith("//"):
            licence_url = "https:" + licence_url
        out.append({"file": url, "author": author, "licence": licence, "licenceUrl": licence_url,
                    "source": info.get("descriptionurl", "").split("?")[0],
                    "width": info.get("thumbwidth") or info.get("width"), "height": info.get("thumbheight") or info.get("height"),
                    "caption": limit(caption, 280) or None, "lead": bool(lead) and title.replace(" ", "_") == f"File:{lead}".replace(" ", "_")})
    out.sort(key=lambda i: (not i["lead"], -(i["width"] or 0) / max(i["height"] or 1, 1) < -2.2))
    for i in out: i.pop("lead")
    return out[:4]


def slug(title):
    return re.sub(r"[^a-z0-9]+", "-", title.lower().replace("'", "")).strip("-")


def era_of(year):
    if year is None:
        return None
    for era, start, end in ERAS:
        if (start is None or year >= start) and (end is None or year <= end):
            return era
    return None


ASI = re.compile(r"monuments? of national importance|(protected|maintained|conserved|under the (care|protection)|"
                 r"administered)[^.]{0,90}Archaeological Survey of India|Archaeological Survey of India[^.]{0,90}"
                 r"(protected|monument of national importance|maintain|conserv|administ)", re.I)
STATE = re.compile(r"state[- ]protected|protected by the (Karnataka|state)[^.]{0,60}(Department of )?Archaeology|"
                   r"Department of Archaeology,? Museums and Heritage[^.]{0,60}protect", re.I)


OUTLINE = json.loads((ROOT.parent / "content" / "karnataka-outline.json").read_text(encoding="utf-8"))["karnataka"]


def in_karnataka(lat, lon):
    """Ray casting over every ring of the state boundary."""
    polygons = [OUTLINE["coordinates"]] if OUTLINE["type"] == "Polygon" else OUTLINE["coordinates"]
    inside = False
    for polygon in polygons:
        ring = polygon[0]
        j = len(ring) - 1
        for i in range(len(ring)):
            (xi, yi), (xj, yj) = ring[i], ring[j]
            if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
                inside = not inside
            j = i
    return inside


PROTECTION_FILE = RAW / "_protection" / "matches.json"
REGISTER = json.loads(PROTECTION_FILE.read_text(encoding="utf-8")) if PROTECTION_FILE.exists() else {}
OVERRIDES_FILE = ROOT / "overrides.json"
OVERRIDES = json.loads(OVERRIDES_FILE.read_text(encoding="utf-8")) if OVERRIDES_FILE.exists() else {}


def build(raw, accessed, wikidata):
    row, page, text = raw["row"], raw["page"], raw["text"]
    wd = wikidata.get(page.get("pageprops", {}).get("wikibase_item"), {})
    coords = page["coordinates"][0] if page.get("coordinates") else wd.get("coordinates")
    if not coords:
        return None, "no coordinates"
    coord_source = "Wikipedia" if page.get("coordinates") else "Wikidata"
    # Guards against a redirect to a same-named place elsewhere. A small margin allows for coastal islands.
    if not any(in_karnataka(coords["lat"] + dy, coords["lon"] + dx) for dy in (0, 0.05, -0.05) for dx in (0, 0.05, -0.05)):
        return None, f"coordinates outside Karnataka ({page['title']})"
    imgs = images(raw)
    if not imgs:
        return None, "no openly licensed photograph"
    secs = sections(text)
    lead = secs[0][1] if secs and secs[0][0] == "" else []
    if not lead:
        return None, "no lead text"
    lead_sentences = sentences(" ".join(lead))
    summary = limit(" ".join(lead_sentences[:2]), 600)

    architecture = gather(secs, ARCH_HEADINGS, 1500, 3, exclude=HISTORY_HEADINGS)
    if not architecture and len(lead) > 1:
        # The lead often describes the building; reuse its later paragraphs only when they do.
        architecture = [p for p in lead[1:3] if re.search(r"built|architect|style|carv|stone|granite|tower|dome|pillar|wall", p, re.I)][:2]
    culture = gather(secs, CULTURE_HEADINGS, 1400, 3, exclude=HISTORY_HEADINGS)
    environment = gather(secs, ENV_HEADINGS, 700, 1)
    history = timeline(secs)
    if not history and not architecture:
        return None, "too little sourced information (no history or architecture)"

    dyn = []
    for name in row["dynasties"]:
        if name in DYNASTIES:
            did, words = DYNASTIES[name]
            if re.search(words, text) and did not in dyn:
                dyn.append(did)

    # The opening sentences usually date the place itself ("a 12th-century temple"); the timeline may start earlier.
    built = None
    lead_date = date_of(" ".join(lead_sentences[:2]))
    if lead_date:
        built = lead_date
    elif history:
        first = min(history, key=lambda h: sort_year(h["when"]))
        built = (first["when"], sort_year(first["when"]))

    title = page["title"]
    override = OVERRIDES.get(title, {})
    if "period" in override and override["period"] is None:
        built = None  # reviewed: the extracted date was not about the place itself
    elif "period" in override:
        label = override["period"]
        digits = re.match(r"(?:c\. )?(\d+)", label).group(1)
        # A reviewed correction must still be a date the article itself gives.
        if not re.search(r"\b" + digits + r"(?:st|nd|rd|th)?\b", text):
            raise SystemExit(f"Override period {label!r} for {title} does not appear in the article")
        built = (label, sort_year(label))
    name = re.sub(r",\s*India$", "", title)
    town = title.split(", ", 1)[1] if ", " in title and not title.endswith("India") else None
    kn = next((l.get("title") or l.get("*") for l in page.get("langlinks", []) if l.get("lang") == "kn"), None) or wd.get("kn")
    # Kannada article titles sometimes carry a disambiguation suffix such as "(ಹಂಪಿ)".
    kn = re.sub(r"\s*\([^)]*\)$", "", kn).strip() if kn else None
    if kn and not re.search(r"[ಀ-೿]", kn):
        kn = None
    # The ASI registers decide first; a statement in the article is the fallback.
    listed = REGISTER.get(title)
    protection = ("UNESCO_WORLD_HERITAGE" if row["unesco"] else listed["status"] if listed
                  else "ASI_NATIONAL" if ASI.search(text) else "STATE_PROTECTED" if STATE.search(text) else "NOT_STATED")
    rev = page.get("revisions", [{}])[0]
    url = "https://en.wikipedia.org/wiki/" + title.replace(" ", "_")
    visit = override.get("visit")
    place = {
        "id": PILOT_IDS.get(title) or PILOT_IDS.get(row["title"]) or slug(name),
        "pilot": title in PILOT_IDS or row["title"] in PILOT_IDS,
        "name": name,
        "nameKn": kn,
        "categoryId": CATEGORY_IDS[row["type"]],
        "districtId": DISTRICT_IDS[row["district"]],
        "dynasties": dyn,
        "eraId": era_of(built[1]) if built else None,
        "periodLabel": built[0] if built else None,
        "builtFrom": built[1] if built else None,
        "protection": protection,
        "unesco": row["unesco"],
        "featured": row["unesco"] or title in PILOT_IDS or row["title"] in PILOT_IDS,
        "town": town,
        "wikipediaUrl": url,
        "wikidataId": page.get("pageprops", {}).get("wikibase_item"),
        "summary": summary,
        "architecture": "\n\n".join(architecture) or None,
        "environment": environment[0] if environment else None,
        "coordinates": {"lat": round(coords["lat"], 6), "lon": round(coords["lon"], 6)},
        "visit": {k: visit[k] for k in ("hours", "note", "verified")} if visit else None,
        "history": history,
        "culture": culture,
        "images": imgs,
        "sources": [{"title": f"Wikipedia: {title}", "url": url, "licence": "CC BY-SA 4.0", "accessed": accessed,
                     "revisionId": rev.get("revid")}] + ([{"title": f"Wikidata: {page['pageprops']['wikibase_item']} (coordinates)",
                     "url": f"https://www.wikidata.org/wiki/{page['pageprops']['wikibase_item']}", "licence": "CC0",
                     "accessed": accessed, "revisionId": None}] if coord_source == "Wikidata" else [])
                   + ([{"title": f"ASI register: {listed['list'].replace('List of ', '')} ({', '.join(listed['numbers'][:4])})",
                        "url": "https://en.wikipedia.org/wiki/" + listed["list"].replace(" ", "_"), "licence": "CC BY-SA 4.0",
                        "accessed": accessed, "revisionId": listed["revid"]}] if listed else []),
    }
    if visit:
        place["sources"].append({**visit["source"], "licence": None, "revisionId": None})
    return place, None


def sort_year(label):
    """Sort year of a date label such as "1117", "c. 1200", "12th century", "3rd century BCE" or "Before the 12th century"."""
    m = re.search(r"(\d+)(?:st|nd|rd|th)? ?(century)? ?(BCE)?", label)
    if not m:
        return 0
    n = int(m.group(1))
    year = (n - 1) * 100 + 50 if m.group(2) else n
    if label.lower().startswith("before"):
        year -= 100 if m.group(2) else 1
    return -year if m.group(3) else year


def main():
    OUT.mkdir(exist_ok=True)
    places, dropped = [], []
    seen = {}
    wikidata_file = RAW / "_wikidata.json"
    wikidata = json.loads(wikidata_file.read_text(encoding="utf-8")) if wikidata_file.exists() else {}
    for f in sorted(RAW.glob("*.json")):
        if f.name.startswith("_"): continue
        raw = json.loads(f.read_text(encoding="utf-8"))
        if raw.get("missing"):
            dropped.append((raw["row"]["title"], "article not found")); continue
        accessed = datetime.date.fromtimestamp(f.stat().st_mtime).isoformat()
        place, why = build(raw, accessed, wikidata)
        if not place:
            dropped.append((raw["row"]["title"], why)); continue
        if place["id"] in seen:
            dropped.append((raw["row"]["title"], f"same article as {seen[place['id']]}")); continue
        seen[place["id"]] = raw["row"]["title"]
        places.append(place)
    places.sort(key=lambda p: (not p["featured"], p["name"]))
    (OUT / "places.json").write_text(json.dumps(places, ensure_ascii=False, indent=1), encoding="utf-8")
    (OUT / "dropped.json").write_text(json.dumps(dropped, ensure_ascii=False, indent=1), encoding="utf-8")
    districts = {p["districtId"] for p in places}
    print(f"{len(places)} places, {len(districts)} districts, {len(dropped)} dropped", file=sys.stderr)
    for d in dropped: print("  dropped:", *d, file=sys.stderr)
    missing = sorted(set(DISTRICT_IDS.values()) - districts)
    if missing: print("  districts with no place:", missing, file=sys.stderr)


if __name__ == "__main__":
    main()
