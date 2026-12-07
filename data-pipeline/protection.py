"""Step 1c: legal protection status from the ASI registers.

Reads the lists of Monuments of National Importance (ASI) and of State Protected Monuments in Karnataka,
which transcribe the Archaeological Survey of India's own registers with their serial numbers, and
matches them to catalogue places. Writes raw/_protection/matches.json: article title -> status, number, list.

A row matches when it links to the place's article, or when it lies within 400 m of the place and
shares a significant word with its name. Nothing is matched on name alone.
"""
import json, math, pathlib, re, sys

ROOT = pathlib.Path(__file__).parent
RAW = ROOT / "raw"
LISTS = RAW / "_protection"
STOP = {"temple", "temples", "the", "of", "and", "at", "in", "group", "fort", "monuments", "monument", "old", "sri",
        "shri", "with", "near", "inscription", "inscriptions", "remains", "site", "complex", "a", "gudi"}
RADIUS_KM = 0.4

ROW = re.compile(r"\{\{ASI Monument row(.*?)\n\}\}", re.S)


def field(row, name):
    m = re.search(rf"\|\s*{name}\s*=\s*([^\n|]*(?:\|[^\n=]*\]\][^\n|]*)?)", row)
    return m.group(1).strip() if m else ""


def links(text):
    return [l.split("|")[0].strip().replace("_", " ") for l in re.findall(r"\[\[([^\]]+)\]\]", text)]


def plain(text):
    return re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", text).replace("&amp;", "&")


def words(text):
    return {w for w in re.findall(r"[a-z]{4,}", text.lower()) if w not in STOP}


def km(a, b):
    rad = math.pi / 180
    h = math.sin((b[0] - a[0]) * rad / 2) ** 2 + math.cos(a[0] * rad) * math.cos(b[0] * rad) * math.sin((b[1] - a[1]) * rad / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))


def rows():
    for f in sorted(LISTS.glob("list-*.json")):
        page = json.loads(f.read_text(encoding="utf-8"))
        status = "STATE_PROTECTED" if "State Protected" in page["title"] else "ASI_NATIONAL"
        for m in ROW.finditer(page["text"]):
            row = m.group(1)
            try:
                lat, lon = float(field(row, "lat")), float(field(row, "lon"))
            except ValueError:
                lat = lon = None
            desc = field(row, "description")
            yield {"status": status, "number": field(row, "number"), "description": plain(desc).strip(),
                   "links": links(desc), "location": plain(field(row, "location")), "lat": lat, "lon": lon,
                   "list": page["title"], "revid": page["revid"]}


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    register = list(rows())
    wikidata = json.loads((RAW / "_wikidata.json").read_text(encoding="utf-8")) if (RAW / "_wikidata.json").exists() else {}
    matches = {}
    for f in sorted(RAW.glob("*.json")):
        if f.name.startswith("_"):
            continue
        raw = json.loads(f.read_text(encoding="utf-8"))
        if raw.get("missing"):
            continue
        page = raw["page"]
        titles = {page["title"], raw["row"]["title"]}
        coords = page.get("coordinates", [None])[0] or wikidata.get(page.get("pageprops", {}).get("wikibase_item"), {}).get("coordinates")
        name_words = words(page["title"])
        found = [r for r in register if titles & set(r["links"])]
        # A hill is not the monument at its foot, so hills match only by an explicit link.
        if not found and coords and raw["row"]["type"] not in ("Hill", "Hill fort"):
            found = [r for r in register if r["lat"] and km((coords["lat"], coords["lon"]), (r["lat"], r["lon"])) <= RADIUS_KM
                     and name_words & words(r["description"] + " " + r["location"])]
        if found:
            # National protection outranks state protection when both lists name the place.
            found.sort(key=lambda r: (r["status"] != "ASI_NATIONAL", r["number"]))
            best = found[0]
            matches[page["title"]] = {"status": best["status"], "numbers": sorted({r["number"] for r in found if r["status"] == best["status"]}),
                                      "list": best["list"], "revid": best["revid"], "description": best["description"]}
    (LISTS / "matches.json").write_text(json.dumps(matches, ensure_ascii=False, indent=1), encoding="utf-8")
    national = sum(1 for m in matches.values() if m["status"] == "ASI_NATIONAL")
    print(f"{len(register)} register rows; {len(matches)} places matched ({national} ASI national, {len(matches) - national} state)")
    for title, m in sorted(matches.items()):
        print(f"  {m['status'][:5]} {','.join(m['numbers'])[:24]:24} {title}  <- {m['description'][:60]}")


if __name__ == "__main__":
    main()
