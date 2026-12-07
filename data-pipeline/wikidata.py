"""Step 1b: fetch coordinates (P625) and Kannada labels from Wikidata for every fetched article."""
import json, pathlib, sys, time, urllib.parse, urllib.request
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from fetch import UA, RAW

def main():
    ids = sorted({json.loads(f.read_text(encoding="utf-8")).get("page", {}).get("pageprops", {}).get("wikibase_item")
                  for f in RAW.glob("*.json") if not f.name.startswith("_")} - {None})
    out = {}
    for i in range(0, len(ids), 50):
        url = "https://www.wikidata.org/w/api.php?" + urllib.parse.urlencode({
            "action": "wbgetentities", "ids": "|".join(ids[i:i + 50]), "props": "claims|labels",
            "languages": "kn|en", "format": "json"})
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
            data = json.load(r)
        for qid, entity in data["entities"].items():
            coord = None
            for claim in entity.get("claims", {}).get("P625", []):
                value = claim.get("mainsnak", {}).get("datavalue", {}).get("value")
                if value and claim.get("rank") != "deprecated":
                    coord = {"lat": value["latitude"], "lon": value["longitude"]}
                    if claim.get("rank") == "preferred": break
            out[qid] = {"coordinates": coord, "kn": entity.get("labels", {}).get("kn", {}).get("value")}
        time.sleep(2)
    (RAW / "_wikidata.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(len(out), "entities;", sum(1 for v in out.values() if v["kn"]), "with Kannada labels")

if __name__ == "__main__":
    main()
