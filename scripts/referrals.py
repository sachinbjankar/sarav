"""मित्र आमंत्रण: आमंत्रण देणाऱ्याला +५ दिवस प्रीमियम (मोफत Firebase प्लॅनवर, Cloud Function शिवाय).

ॲप `refclaims/{नवीन मित्राचा uid}` = { code, dev, at } लिहिते; हा script (GitHub Action, दर अर्ध्या तासाने)
तपासणी करून दिवस देतो आणि दावा काढतो. नियम functions/index.js प्रमाणेच:
नवीन खाते (७ दिवस) • स्वतःचा कोड नाही • एका मित्रासाठी एकदाच • एका फोनवरून एकदाच • एका व्यक्तीला कमाल ३०.
Env: FIREBASE_SA (service-account JSON).
"""
import datetime as dt
import json
import os
import re
import sys
import urllib.error
import urllib.request

DAYS, MAX_REFS, NEW_DAYS = 5, 30, 7
NOW = dt.datetime.now(dt.timezone.utc)
FS = os.environ.get("FS_API", "https://firestore.googleapis.com/v1")
IT = os.environ.get("IT_API", "https://identitytoolkit.googleapis.com/v1")


def auth():
    if os.environ.get("TEST_PROJECT"):
        return os.environ["TEST_PROJECT"], "test"
    from google.auth.transport.requests import Request
    from google.oauth2 import service_account
    sa = json.loads(os.environ["FIREBASE_SA"])
    c = service_account.Credentials.from_service_account_info(sa, scopes=["https://www.googleapis.com/auth/cloud-platform"])
    c.refresh(Request())
    return sa["project_id"], c.token


PROJECT, TOKEN = auth()
DB = f"projects/{PROJECT}/databases/(default)/documents"


def call(url, body=None, method=None):
    r = urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, method=method,
                               headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"})
    with urllib.request.urlopen(r, timeout=60) as f:
        return json.loads(f.read() or b"{}")


def get(path):
    try:
        return call(f"{FS}/{DB}/{path}")
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return None
        raise


def val(doc, key, default=None):
    v = ((doc or {}).get("fields") or {}).get(key)
    if not v:
        return default
    v = next(iter(v.items()))
    return int(v[1]) if v[0] == "integerValue" else v[1]


iso = lambda d: d.strftime("%Y-%m-%dT%H:%M:%S.%fZ")
parse = lambda s: dt.datetime.fromisoformat(re.sub(r"\.(\d{1,6})\d*", r".\1", s).replace("Z", "+00:00"))


def created(uid):
    u = (call(f"{IT}/projects/{PROJECT}/accounts:lookup", {"localId": [uid]}).get("users") or [None])[0]
    return dt.datetime.fromtimestamp(int(u["createdAt"]) / 1000, dt.timezone.utc) if u else None


def decide(uid, claim):
    """→ (reason, None) नाकारले / ('ok', आमंत्रण देणाऱ्याचा दस्तऐवज)"""
    code, dev = str(val(claim, "code", "")), str(val(claim, "dev", ""))
    if not re.fullmatch(r"S[2-9A-HJ-NP-Z]{7}", code):
        return "code", None
    made = created(uid)
    if not made:
        return "no-account", None
    if parse(claim["createTime"]) - made > dt.timedelta(days=NEW_DAYS):
        return "old", None
    by = val(get(f"refcodes/{code}"), "uid")
    if not by:
        return "code", None
    if by == uid:
        return "self", None
    if get(f"referrals/{uid}"):
        return "used", None
    if dev:
        q = {"structuredQuery": {"from": [{"collectionId": "referrals"}], "limit": 1,
             "where": {"fieldFilter": {"field": {"fieldPath": "dev"}, "op": "EQUAL", "value": {"stringValue": dev}}}}}
        if any("document" in r for r in call(f"{FS}/{DB}:runQuery", q)):
            return "device", None
    p = get(f"players/{by}")
    if not p:
        return "code", None
    if val(p, "refs", 0) >= MAX_REFS:
        return "max", None
    return "ok", p


def grant(uid, claim, p):
    cur = val(p, "premUntil")
    until = max(NOW, parse(cur) if isinstance(cur, str) else NOW) + dt.timedelta(days=DAYS)
    by = p["name"].rsplit("/", 1)[1]
    # सर्व एकत्र किंवा काहीच नाही; मधे काही बदलले तर हा दावा पुढच्या वेळी
    call(f"{FS}/{DB}:commit", {"writes": [
        {"update": {"name": f"{DB}/referrals/{uid}", "fields": {"by": {"stringValue": by}, "dev": {"stringValue": str(val(claim, "dev", ""))},
                                                               "at": {"timestampValue": iso(NOW)}}}, "currentDocument": {"exists": False}},
        {"update": {"name": p["name"], "fields": {"premUntil": {"timestampValue": iso(until)}, "refs": {"integerValue": str(val(p, "refs", 0) + 1)}}},
         "updateMask": {"fieldPaths": ["premUntil", "refs"]}, "currentDocument": {"updateTime": p["updateTime"]}},
        {"delete": claim["name"]}]})


def main():
    claims = call(f"{FS}/{DB}/refclaims?pageSize=100").get("documents", [])
    out, bad = {}, 0
    for c in claims:
        uid = c["name"].rsplit("/", 1)[1]
        try:
            why, p = decide(uid, c)
            if why == "ok":
                grant(uid, c, p)
            else:
                call(f"{FS}/{c['name']}", method="DELETE")
        except urllib.error.HTTPError as e:
            why, bad = f"error {e.code}", bad + 1
        out[why] = out.get(why, 0) + 1
    print("referral claims:", len(claims), out)   # सार्वजनिक log: uid/नावे छापू नका
    if bad:
        sys.exit("काही दावे अपूर्ण — पुढच्या वेळी पुन्हा प्रयत्न होईल")


if __name__ == "__main__":
    main()
