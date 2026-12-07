"""Finds the real article title for catalogue rows that were not found, using Wikipedia search."""
import json, pathlib, sys, urllib.parse, urllib.request
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from fetch import UA, RAW, get
sys.stdout.reconfigure(encoding="utf-8")

for f in sorted(RAW.glob("*.json")):
    if f.name.startswith("_"): continue
    d = json.loads(f.read_text(encoding="utf-8"))
    if not d.get("missing"): continue
    q = d["row"]["title"]
    hits = get({"action": "query", "list": "search", "srsearch": f"{q} Karnataka", "srlimit": 4})["query"]["search"]
    print(f"{q!r}: {[h['title'] for h in hits]}")
