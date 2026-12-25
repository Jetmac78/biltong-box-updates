"""Point manifest.json at a new firmware release. Args: manifest version url md5 [notes]."""
import json, sys, datetime
path, ver, url, md5 = sys.argv[1:5]
notes = sys.argv[5] if len(sys.argv) > 5 and sys.argv[5] else "See the changelog."
m = json.load(open(path))
m["name"] = "Smart Biltong Box"
m["version"] = ver
b = m["builds"][0]
b["ota"]["path"] = url
b["ota"]["md5"] = md5
b["ota"]["summary"] = f"v{ver} ({datetime.date.today():%d %b %Y}): {notes}"
json.dump(m, open(path, "w"), indent=2)
open(path, "a").write("\n")
print(json.dumps(m, indent=2))
