"""Print project.version from an ESPHome yaml without loading secrets."""
import re, sys
m = re.search(r'^\s+version:\s*"([^"]+)"', open(sys.argv[1]).read(), re.M)
print(m.group(1) if m else sys.exit("project version not found"))
