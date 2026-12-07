"""Step 1: fetch Wikipedia data for every catalogue entry into raw/*.json (cached)."""
import json, sys, urllib.error, time, urllib.parse, urllib.request, pathlib, re

UA = {"User-Agent": "KarnatakaHeritageDataBuilder/1.0 (student heritage project)"}
API = "https://en.wikipedia.org/w/api.php"
RAW = pathlib.Path(__file__).parent / "raw"

def get(params):
    params = {**params, "format": "json", "formatversion": "2"}
    url = API + "?" + urllib.parse.urlencode(params)
    for attempt in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                time.sleep(1.0)
                return json.load(r)
        except urllib.error.HTTPError as e:
            wait = int(e.headers.get("Retry-After") or 0) or 10 * (attempt + 1)
            print("retry", e.code, "wait", wait, file=sys.stderr); time.sleep(wait)
        except Exception as e:
            print("retry", e, file=sys.stderr); time.sleep(5 * (attempt + 1))
    raise RuntimeError(url)

def slug(title):
    return re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")

def catalogue():
    rows = []
    for line in open(pathlib.Path(__file__).parent / "catalogue.tsv", encoding="utf-8"):
        if line.startswith("#") or not line.strip(): continue
        title, district, typ, dyn, unesco = line.rstrip("\n").split("\t")
        rows.append(dict(title=title, district=district, type=typ, dynasties=[d for d in dyn.split(";") if d], unesco=unesco == "1"))
    return rows

def main():
    RAW.mkdir(exist_ok=True)
    for row in catalogue():
        out = RAW / f"{slug(row['title'])}.json"
        if out.exists(): continue
        page = get({"action": "query", "titles": row["title"], "redirects": 1,
                    "prop": "coordinates|pageimages|langlinks|info|revisions|images|pageprops",
                    "lllang": "kn", "piprop": "name", "rvprop": "ids|timestamp", "imlimit": 60})["query"]["pages"][0]
        if page.get("missing"):
            print("MISSING", row["title"]); out.write_text(json.dumps({"row": row, "missing": True})); continue
        text = get({"action": "query", "titles": page["title"], "prop": "extracts", "explaintext": 1,
                    "exsectionformat": "wiki"})["query"]["pages"][0].get("extract", "")
        files = [page["pageimage"]] if page.get("pageimage") else []
        files = ["File:" + f for f in files] + [i["title"] for i in page.get("images", [])]
        files = [f for f in dict.fromkeys(files) if re.search(r"\.(jpe?g|png|webp)$", f, re.I)][:20]
        info = {}
        for i in range(0, len(files), 20):
            res = get({"action": "query", "titles": "|".join(files[i:i+20]), "prop": "imageinfo",
                       "iiprop": "url|extmetadata|size|mime", "iiurlwidth": 1600})["query"]["pages"]
            for p in res: info[p["title"]] = p.get("imageinfo", [None])[0]
        out.write_text(json.dumps({"row": row, "page": page, "text": text, "lead_image": page.get("pageimage"),
                                   "files": files, "imageinfo": info}, ensure_ascii=False), encoding="utf-8")
        print("ok", row["title"], "->", page["title"]); time.sleep(0.3)

if __name__ == "__main__":
    main()
