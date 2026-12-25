"""Write firmware/secrets.yaml from environment variables (used only inside GitHub Actions)."""
import json, os, sys
vals = {"product_web_password": os.environ["WEB"], "product_ap_password": os.environ["AP"],
        "product_api_key": os.environ["API"], "product_link_key": os.environ["LINK"]}
with open(sys.argv[1], "w") as f:
    for k, v in vals.items():
        f.write(f"{k}: {json.dumps(v)}\n")   # JSON quoting is valid YAML
