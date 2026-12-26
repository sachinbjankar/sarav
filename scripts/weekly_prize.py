"""२ महिन्यांची बक्षीस स्पर्धा: दर सोमवारी क्रमवारी, शेवटच्या आठवड्यानंतर विजेता.

प्रत्येक आठवड्याच्या नोंदी (weekly/w<n>/entries) उत्तरांवरून पुन्हा तपासतो, निव्वळ गुणांची बेरीज करतो (ऋण → ०, न दिलेली टेस्ट → ०),
आणि season/s<पहिला आठवडा> मध्ये क्रमवारी लिहितो. समान बेरीज → कमी एकूण वेळ. यादृच्छिक निवड नाही. Env: FIREBASE_SA.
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
    """जुन्या आठवड्याच्या नोंदी व फोन-क्रमांक काढा"""
    for col in ("entries", "devs"):
        while True:
            ds = call(f"{FS}/{DB}/weekly/w{wk}/{col}?pageSize=300").get("documents", [])
            for e in ds:
                call(f"{FS}/{e['name']}", method="DELETE")
            if not ds:
                break


S = lambda v: {"stringValue": str(v)}
I = lambda v: {"integerValue": str(int(v))}
F = lambda v: {"doubleValue": round(v, 2)}
M = lambda d: {"mapValue": {"fields": d}}
put = lambda path, f: call(f"{FS}/{DB}/{path}", {"fields": f}, "PATCH")
first = lambda n: (str(n).split() or ["विद्यार्थी"])[0]


def main():
    c = (json.load(open(os.path.join(ROOT, "prize.json"), encoding="utf-8")).get("season") or {})
    if not c.get("on"):
        return print("contest off")
    ms = dt.datetime.fromisoformat(c["start"] + "T00:00:00+05:30").timestamp() * 1000
    index = lambda t: int((t + 19800000 - 345600000) // 604800000)
    now, w0 = index(NOW.timestamp() * 1000), index(ms)
    last, sid = w0 + c["weeks"] - 1, f"s{w0}"
    # स्पर्धेच्या नोंदी शेवटानंतर ४ आठवडे ठेवतो; त्याआधीच्या स्पर्धेच्या/चाचणी नोंदी काढतो
    for w in range(now - 14, now - 3):
        if not (w0 <= w <= last) or now > last + 4:
            purge(w)
    if now <= w0:
        return print("not started")
    old = get(f"season/{sid}")
    if val(old, "win"):
        return print(sid, "already decided")
    negs = {num(p.get("neg")) for p in json.load(open(os.path.join(ROOT, "pyq", "index.json"), encoding="utf-8"))}
    who, seen = {}, 0
    for w in range(w0, min(now, last + 1)):      # फक्त पूर्ण झालेले आठवडे
        for e in entries(f"w{w}"):
            seen += 1
            net = recount(e, negs, c.get("minSecs", 600))
            if net is None:
                continue
            u = who.setdefault(e["name"].rsplit("/", 1)[1], {"total": 0, "secs": 0, "w": {}})
            u["total"] += max(0, net)
            u["secs"] += num(val(e, "secs"))
            u["w"][str(w)] = max(0, net)
            u["name"], u["dist"] = first(val(e, "name", "")), val(e, "dist", "")
    rank = sorted(who.items(), key=lambda x: (-x[1]["total"], x[1]["secs"], x[0]))
    print(sid, "weeks:", min(now, last + 1) - w0, "entries:", seen, "students:", len(rank))   # सार्वजनिक log: uid/नावे छापू नका
    for i, (uid, u) in enumerate(rank):
        put(f"season/{sid}/scores/{uid}", {"rank": I(i + 1), "total": F(u["total"]), "n": I(len(u["w"])), "w": M({k: F(v) for k, v in u["w"].items()})})
    pub = lambda u: {"name": S(u["name"]), "dist": S(u["dist"]), "total": F(u["total"])}
    doc = {"n": I(len(rank)), "at": {"timestampValue": iso(NOW)}, "top": {"arrayValue": {"values": [M(pub(u)) for _, u in rank[:10]]}}}
    if now > last and rank and rank[0][1]["total"] > 0:
        doc.update(win=M({"uid": S(rank[0][0]), **pub(rank[0][1])}), winAt={"timestampValue": iso(NOW)})
        print("winner decided")
    put(f"season/{sid}", doc)


if __name__ == "__main__":
    main()
