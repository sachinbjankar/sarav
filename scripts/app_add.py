"""After YouTube upload: add each reel to the Gulal app's रंग feed (Firestore `reels`).

Uses the Firebase service-account key in env FIREBASE_SA (JSON). Admin access, so app rules don't block it.
Idempotent: document id = yt_<youtubeId>; existing docs are skipped. Writes "appAdded": true back to meta.json.
meta.json optional fields: "subj" (bhugol|vidnyan|chalu|... default bhugol), "appTitle", "appLine".
"""
import json
import os
import sys
import urllib.error
import urllib.request

from google.auth.transport.requests import Request
from google.oauth2 import service_account

sa = json.loads(os.environ["FIREBASE_SA"])
cred = service_account.Credentials.from_service_account_info(sa, scopes=["https://www.googleapis.com/auth/datastore"])
cred.refresh(Request())
base = f"https://firestore.googleapis.com/v1/projects/{sa['project_id']}/databases/(default)/documents/reels"


def s(v):
    return {"stringValue": v}


for path in sys.argv[1:]:
    meta = json.load(open(path, encoding="utf-8"))
    yt = meta.get("youtubeId")
    pub = meta.get("publishAt")  # scheduled reels go into the app only once they are public on YouTube
    live = meta.get("uploadedPrivacy", meta.get("privacy")) == "public" or (
        pub and __import__("datetime").datetime.fromisoformat(pub.replace("Z", "+00:00"))
        <= __import__("datetime").datetime.now(__import__("datetime").timezone.utc))
    if not yt or meta.get("appAdded") or not live:
        continue
    if pub and not meta.get("at"):
        meta["at"] = pub
    title = meta.get("appTitle") or meta["title"].split("|")[0].split("—")[0].strip()
    line = meta.get("appLine") or meta.get("description", "").split("\n")[0][:140]
    fields = {
        "uid": s("gulal"), "name": s("गुलाल"), "yt": s(yt), "title": s(title[:80]), "line": s(line),
        "subj": s(meta.get("subj", "bhugol")), "status": s("ok"),
        "likes": {"integerValue": "0"}, "reports": {"integerValue": "0"},
        "at": {"timestampValue": meta.get("at") or __import__("datetime").datetime.utcnow().isoformat() + "Z"},
    }
    req = urllib.request.Request(f"{base}?documentId=yt_{yt}", data=json.dumps({"fields": fields}).encode(),
                                 headers={"Authorization": f"Bearer {cred.token}", "Content-Type": "application/json"})
    try:
        urllib.request.urlopen(req).read()
        print(f"app: added {title} (yt {yt})")
    except urllib.error.HTTPError as e:
        if e.code != 409:
            raise SystemExit(f"app add failed {e.code}: {e.read().decode()[:300]}")
        print(f"app: already there {yt}")
    meta["appAdded"] = True
    json.dump(meta, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
