"""Play Store वर नवीन आवृत्ती पाठवा — Google Play Developer API, मोफत.
Env: FIREBASE_SA (हेच service account Play Console मध्ये आमंत्रित हवे), TAG (उदा. v1.0.30), AAB (फाइल),
     MODE: check = फक्त परवानगी तपासणी, काहीही बदलत नाही
           draft = Play Console मध्ये मसुदा; विद्यार्थ्यांना जात नाही
           release = production साठी Google च्या तपासणीला पाठवते
     ROLLOUT: release साठी टक्केवारी (1–100)
"""
import json
import os
import re
import sys
import urllib.error
import urllib.request

PKG = "in.sachivapps.sarav"
BASE = os.environ.get("PLAY_API", "https://androidpublisher.googleapis.com")
APP = f"/androidpublisher/v3/applications/{PKG}"
mode = os.environ.get("MODE") or "check"
if mode not in ("check", "draft", "release"):
    sys.exit("MODE चुकीचा")


def token():
    if os.environ.get("PLAY_TEST_TOKEN"):
        return os.environ["PLAY_TEST_TOKEN"]
    from google.auth.transport.requests import Request
    from google.oauth2 import service_account
    cred = service_account.Credentials.from_service_account_info(
        json.loads(os.environ["FIREBASE_SA"]), scopes=["https://www.googleapis.com/auth/androidpublisher"])
    cred.refresh(Request())
    return cred.token


TOKEN = token()


def call(method, path, body=None, raw=None):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else (b"" if method == "POST" else None))
    kind = "application/octet-stream" if raw is not None else "application/json"
    req = urllib.request.Request(BASE + path, data=data, method=method,
                                 headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": kind})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            t = r.read()
            return json.loads(t) if t else {}
    except urllib.error.HTTPError as e:
        sys.exit(f"Google Play {e.code}: {e.read().decode(errors='replace')[:900]}")


edit = call("POST", f"{APP}/edits", {})["id"]
E = f"{APP}/edits/{edit}"
live = call("GET", f"{E}/tracks/production").get("releases", [])
codes = [int(c) for r in live for c in r.get("versionCodes", [])]
for r in live:
    print("production:", r.get("name"), r.get("versionCodes"), r.get("status"), r.get("userFraction", ""))

if mode == "check":
    call("DELETE", E)
    print("तपासणी यशस्वी ✓ (Play Store मध्ये काहीही बदलले नाही)")
    sys.exit()

tag = os.environ.get("TAG", "")
if not re.fullmatch(r"v1\.0\.\d+", tag):
    sys.exit("TAG चुकीचा")
code = int(tag.rsplit(".", 1)[1])
if codes and code <= max(codes):
    sys.exit(f"{tag} आधीच Play Store वर आहे किंवा जुनी आहे (सध्या {max(codes)})")
notes = open("store/whatsnew.txt", encoding="utf-8").read().strip()
if not 5 <= len(notes) <= 500:
    sys.exit(f"store/whatsnew.txt ५–५०० अक्षरे हवे (आता {len(notes)})")
try:
    pct = int(os.environ.get("ROLLOUT") or 100)
except ValueError:
    pct = 0
if not 1 <= pct <= 100:
    sys.exit("ROLLOUT १–१०० हवा")

up = call("POST", f"/upload{E}/bundles?uploadType=media", raw=open(os.environ["AAB"], "rb").read())
if int(up["versionCode"]) != code:
    sys.exit(f"फाइलमधील आवृत्ती {up['versionCode']}, पण {tag} अपेक्षित होती. काहीही पाठवले नाही.")
new = {"name": tag[1:], "versionCodes": [str(code)], "releaseNotes": [{"language": "mr-IN", "text": notes}]}
if mode == "draft":
    new["status"] = "draft"
elif pct == 100:
    new["status"] = "completed"
else:
    new.update(status="inProgress", userFraction=pct / 100)
# १००% नसेल तर सध्या पूर्ण सुरू असलेली आवृत्ती उरलेल्या विद्यार्थ्यांसाठी ठेवावी लागते
keep = [] if new["status"] == "completed" else [r for r in live if r.get("status") == "completed"]
call("PUT", f"{E}/tracks/production", {"track": "production", "releases": [new] + keep})
call("POST", f"{E}:validate")
call("POST", f"{E}:commit")
print(f"{tag} मसुदा म्हणून ठेवली ✓" if mode == "draft" else f"{tag} Google च्या तपासणीसाठी पाठवली ✓ ({pct}%)")
