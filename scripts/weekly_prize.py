"""साप्ताहिक बक्षीस: मागील आठवड्याच्या LIVE टेस्टच्या नोंदी तपासून विजेता निवडतो.

सर्वाधिक निव्वळ गुण; समान असल्यास कमी वेळ, मग आधीची नोंद. गुण ॲपवर विश्वास न ठेवता उत्तरांवरून पुन्हा मोजले जातात.
लॉटरी/यादृच्छिक निवड नाही. विजेता → weekly/w<n>.win (ॲप हेच दाखवते). Env: FIREBASE_SA.
"""
import datetime as dt
import json
import os
import re
import sys
import urllib.error
import urllib.request

ROOT = os.environ.get("TEST_PUBLIC") or os.path.join(os.path.dirname(__file__), "..", "public")
NOW = dt.datetime.now(dt.timezone.utc)
FS = os.environ.get("FS_API", "https://firestore.googleapis.com/v1")
IT = os.environ.get("IT_API", "https://identitytoolkit.googleapis.com/v1")


def auth():
    if os.environ.get("TEST_PROJECT"):
        return os.environ["TEST_PROJECT"], "owner"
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



num = lambda v: float(v or 0)


def questions(pid, cache={}):
    if not cache:   # पेपरची फाइल index.json मधील नावाने (काहींना -v2 इ. नाव असते)
        for p in json.load(open(os.path.join(ROOT, "pyq", "index.json"), encoding="utf-8")):
            cache[p["id"]] = p["file"]
    if isinstance(cache.get(pid), str):
        cache[pid] = {str(q["n"]): q["a"] for q in json.load(open(os.path.join(ROOT, cache[pid]), encoding="utf-8"))["q"]}
    return cache.get(pid) or {}


def recount(e, negs, min_secs):
    """→ खरे निव्वळ गुण, किंवा None (नोंद अमान्य)"""
    ids, ans = str(val(e, "ids", "")).split(","), str(val(e, "ans", ""))
    if len(ids) != 100 or len(ans) != 100 or len(set(ids)) != 100 or num(val(e, "secs")) < min_secs:
        return None
    right = wrong = 0
    for i, a in zip(ids, ans):
        pid, _, n = i.partition(":")
        key = questions(pid).get(n)
        if key is None:
            return None
        if a != "-":
            right, wrong = (right + 1, wrong) if a == str(key) else (right, wrong + 1)
    # ऋण गुणांचे प्रमाण ॲप त्या परीक्षेच्या ताज्या पेपरवरून घेते; त्यापैकी एक जुळलेच पाहिजे
    net = num(val(e, "net"))
    return net if any(abs(right - wrong * g - net) < 0.011 for g in negs) else None


def entries(w):
    out, tok = [], ""
    while True:
        r = call(f"{FS}/{DB}/weekly/{w}/entries?pageSize=300" + (f"&pageToken={tok}" if tok else ""))
        out += r.get("documents", [])
        tok = r.get("nextPageToken")
        if not tok:
            return out


def purge(wk):
    """४ आठवड्यांपूर्वीच्या नोंदी व फोन-क्रमांक काढा (विजेत्याचे नाव तसेच राहते)"""
    for col in ("entries", "devs"):
        for e in call(f"{FS}/{DB}/weekly/w{wk}/{col}?pageSize=300").get("documents", []):
            call(f"{FS}/{e['name']}", method="DELETE")


def main():
    conf = json.load(open(os.path.join(ROOT, "prize.json"), encoding="utf-8"))
    if not conf.get("on"):
        return print("prize off")
    wk = int((NOW.timestamp() * 1000 + 19800000 - 345600000) // 604800000) - 1
    start = dt.datetime.fromtimestamp((wk * 604800000 - 19800000 + 345600000) / 1000, dt.timezone.utc)
    if start < dt.datetime.fromisoformat(conf["from"] + "T00:00:00+05:30"):
        return print("not started")
    purge(wk - 3)
    w = f"w{wk}"
    if val(get(f"weekly/{w}"), "win"):
        return print(w, "already decided")
    idx = json.load(open(os.path.join(ROOT, "pyq", "index.json"), encoding="utf-8"))
    negs = {num(p.get("neg")) for p in idx}
    es, ok = entries(w), []
    for e in es:
        net = recount(e, negs, conf.get("minSecs", 600))
        if net is not None and net > 0:
            ok.append((-net, num(val(e, "secs")), e["createTime"], e))
    print(w, "entries:", len(es), "valid:", len(ok))   # सार्वजनिक log: uid/नावे छापू नका
    if not ok:
        return
    ok.sort(key=lambda x: x[:3])
    e = ok[0][3]
    f = {"uid": {"stringValue": e["name"].rsplit("/", 1)[1]}, "net": {"doubleValue": -ok[0][0]}, "total": {"integerValue": "100"}}
    f.update({k: {"stringValue": str(val(e, k, ""))} for k in ("name", "dist", "exam")})
    call(f"{FS}/{DB}/weekly/{w}", {"fields": {"win": {"mapValue": {"fields": f}}, "n": {"integerValue": str(len(ok))}, "at": {"timestampValue": iso(NOW)}}}, "PATCH")


if __name__ == "__main__":
    main()
