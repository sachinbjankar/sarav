"""Post Gulal reels to Instagram (Reels) AND the Gulal Facebook Page (Reels) — one Meta token.

Runs inside the "Upload reel to YouTube" Action, after the YouTube upload. Needs:
  META_TOKEN   GitHub secret — a long-lived Facebook user token (or a Page token) from Sachin's Meta app,
               permissions: pages_show_list, pages_read_engagement, pages_manage_posts,
               instagram_basic, instagram_content_publish, business_management.
               The Instagram account must be professional and linked to the Facebook Page.
  FIREBASE_SA  already set — on the first run the never-expiring Page token is derived and kept in
               Firestore `_private/meta` (clients can't read it), so the 60-day user token may expire.
  GH_TOKEN     the Action's GITHUB_TOKEN — to fetch old videos back from git ("videoBlob").
  META_PAGE    optional: Page name to pick if the token manages several Pages (default: one containing "Gulal").

A reel goes out when it is live on YouTube (public, or publishAt passed). Per platform: skipped when
"instagramId"/"facebookId" is already set or "instagram": false / "facebook": false.
Oldest first, at most META_MAX (default 3) reels per run so the backlog goes out a few at a time.
Videos are uploaded straight from the runner (resumable upload) — no public link needed.
"""
import datetime as dt
import glob
import hashlib
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

from app_link import with_link

V = "v25.0"
G = f"https://graph.facebook.com/{V}"
REPO = os.environ.get("GITHUB_REPOSITORY", "sachinbjankar/sarav")
MAX = int(os.environ.get("META_MAX", "3"))
NOW = dt.datetime.now(dt.timezone.utc)


def http(url, data=None, method=None, headers=None):
    body = urllib.parse.urlencode(data).encode() if isinstance(data, dict) else data
    req = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            raw = r.read()
            return json.loads(raw) if raw[:1] in (b"{", b"[") else raw
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{e.code} {url.split('?')[0]}: {e.read().decode()[:400]}") from None


# ---------- token → Page token (never expires), cached in Firestore ----------
def firestore():
    sa = os.environ.get("FIREBASE_SA")
    if not sa:
        return None, None
    from google.auth.transport.requests import Request
    from google.oauth2 import service_account
    sa = json.loads(sa)
    cred = service_account.Credentials.from_service_account_info(sa, scopes=["https://www.googleapis.com/auth/datastore"])
    cred.refresh(Request())
    doc = f"https://firestore.googleapis.com/v1/projects/{sa['project_id']}/databases/(default)/documents/_private/meta"
    return doc, {"Authorization": f"Bearer {cred.token}", "Content-Type": "application/json"}


def page_auth():
    """Returns (page_id, page_token, ig_user_id or None, page_name)."""
    secret = os.environ["META_TOKEN"].strip()
    seed = hashlib.sha256(secret.encode()).hexdigest()[:16]
    doc, hdr = firestore()
    if doc:
        try:
            f = {k: v["stringValue"] for k, v in http(doc, headers=hdr)["fields"].items()}
            if f.get("seed") == seed:
                return f["pageId"], f["pageToken"], f.get("igId") or None, f.get("pageName", "")
        except RuntimeError as e:
            if not str(e).startswith("404"):
                print("token store read failed:", e)
    fields = "id,name,access_token,instagram_business_account"
    try:  # user token → list the Pages it manages
        pages = http(f"{G}/me/accounts?fields={fields}&access_token={secret}")["data"]
        want = os.environ.get("META_PAGE", "gulal").lower()
        page = next((p for p in pages if want in p["name"].lower()), pages[0] if pages else None)
        if not page:
            raise SystemExit("META_TOKEN sees no Facebook Page — give the app access to the Gulal Page")
        pid, ptok, name = page["id"], page["access_token"], page["name"]
        ig = (page.get("instagram_business_account") or {}).get("id")
    except RuntimeError:  # already a Page token
        me = http(f"{G}/me?fields=id,name,instagram_business_account&access_token={secret}")
        pid, ptok, name = me["id"], secret, me["name"]
        ig = (me.get("instagram_business_account") or {}).get("id")
    if doc:
        vals = {"seed": seed, "pageId": pid, "pageToken": ptok, "igId": ig or "", "pageName": name}
        http(doc, data=json.dumps({"fields": {k: {"stringValue": v} for k, v in vals.items()}}).encode(),
             method="PATCH", headers=hdr)
    return pid, ptok, ig, name


# ---------- which reels are due ----------
def live(m):
    if m.get("uploadedPrivacy", m.get("privacy")) == "public":
        return True
    pub = m.get("publishAt")
    return bool(pub) and dt.datetime.fromisoformat(pub.replace("Z", "+00:00")) <= NOW


def needs(m, ig_ok):
    out = []
    if ig_ok and m.get("instagram", True) and not m.get("instagramId"):
        out.append("ig")
    if m.get("facebook", True) and not m.get("facebookId"):
        out.append("fb")
    return out


def caption(m):
    if m.get("igCaption"):
        return with_link(m["igCaption"], 2200)
    title = m["title"].replace("#Shorts", "").strip()
    desc = m.get("description", "").replace(" #Shorts", "").replace("#Shorts", "")
    desc = desc.replace("चॅनेल Subscribe करा", "पेज Follow करा")
    desc = desc.replace("(दृश्ये AI", "YouTube: Gulal - MPSC, Talathi, Police\n\n(दृश्ये AI")
    return with_link(f"{title}\n\n{desc}".strip(), 2200)


def video_file(p, m):
    folder = os.path.dirname(p)
    os.makedirs("/tmp/meta", exist_ok=True)
    f = os.path.join(folder, m.get("video", "reel.mp4"))
    if not os.path.exists(f):
        if not m.get("videoBlob"):
            raise RuntimeError("video gone and no videoBlob in meta.json")
        data = http(f"https://api.github.com/repos/{REPO}/git/blobs/{m['videoBlob']}",
                    headers={"Authorization": f"Bearer {os.environ['GH_TOKEN']}", "Accept": "application/vnd.github.raw"})
        f = f"/tmp/meta/{os.path.basename(folder)}-src.mp4"
        open(f, "wb").write(data)
    out = f"/tmp/meta/{os.path.basename(folder)}.mp4"
    # moov atom first (Instagram requirement); copy streams, no re-encode
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", f, "-c", "copy", "-movflags", "+faststart", out], check=True)
    return out


def rupload(url, token, f):
    data = open(f, "rb").read()
    return http(url, data=data, method="POST", headers={
        "Authorization": f"OAuth {token}", "offset": "0", "file_size": str(len(data)),
        "Content-Type": "application/octet-stream"})


# ---------- Instagram (Reels) ----------
class UploadRefused(RuntimeError):
    """rupload answered ProcessingFailedError: nothing was posted, so another way may be tried."""


def public_url(p, m):
    """Public link to the video in this (public) repo: "videoUrl" in meta.json, else the file in this commit."""
    f = os.path.join(os.path.dirname(p), m.get("video", "reel.mp4"))
    if os.path.exists(f) and os.environ.get("GITHUB_SHA"):
        m["videoUrl"] = f"https://raw.githubusercontent.com/{REPO}/{os.environ['GITHUB_SHA']}/{urllib.parse.quote(f)}"
    elif not m.get("videoUrl") and m.get("videoBlob") and os.environ.get("GH_TOKEN"):
        return blob_url(m["videoBlob"])
    return m.get("videoUrl")


def blob_url(blob):
    """Old reel (video already dropped from the branch): put its git blob in a one-file commit → public raw link."""
    hdr = {"Authorization": f"Bearer {os.environ['GH_TOKEN']}", "Accept": "application/vnd.github+json"}
    api = f"https://api.github.com/repos/{REPO}/git"
    post = lambda path, body: http(f"{api}/{path}", data=json.dumps(body).encode(), method="POST", headers=hdr)
    tree = post("trees", {"tree": [{"path": "reel.mp4", "mode": "100644", "type": "blob", "sha": blob}]})["sha"]
    sha = post("commits", {"message": "reel video for Instagram [skip ci]", "tree": tree, "parents": []})["sha"]
    ref = f"tmp/reel-{blob[:10]}"
    try:
        post("refs", {"ref": f"refs/heads/{ref}", "sha": sha})
        TMP_REFS.append(f"{api}/refs/heads/{ref}")
    except RuntimeError as e:
        print("  temp branch:", str(e)[:120])
    return f"https://raw.githubusercontent.com/{REPO}/{sha}/reel.mp4"


TMP_REFS = []


def drop_tmp():
    for r in TMP_REFS:
        try:
            http(r, method="DELETE", headers={"Authorization": f"Bearer {os.environ['GH_TOKEN']}"})
        except Exception as e:
            print("  temp branch not deleted:", str(e)[:120])


def post_ig(ig, tok, f, cap, ai, url=None, trial=None):
    """url set → Instagram downloads the video from that public link; otherwise the file is sent to rupload."""
    params = {"media_type": "REELS", "caption": cap, "share_to_feed": "true", "access_token": tok}
    params.update({"video_url": url} if url else {"upload_type": "resumable"})
    if trial:  # trial reel: non-followers only, until shared from the Instagram app
        params.pop("share_to_feed")
        params["trial_params"] = json.dumps({"graduation_strategy": trial})
    if ai:
        params["is_ai_generated"] = "true"
    try:
        cid = http(f"{G}/{ig}/media", params)["id"]
    except RuntimeError as e:
        if "is_ai_generated" not in str(e):
            raise
        params.pop("is_ai_generated")
        cid = http(f"{G}/{ig}/media", params)["id"]
    if not url:
        try:
            rupload(f"https://rupload.facebook.com/ig-api-upload/{V}/{cid}", tok, f)
        except RuntimeError as e:
            if "ProcessingFailedError" in str(e):
                raise UploadRefused(str(e)) from None
            raise
    for _ in range(40):  # ≤ 10 min processing
        time.sleep(15)
        s = http(f"{G}/{cid}?fields=status_code,status&access_token={tok}")
        if s.get("status_code") == "FINISHED":
            break
        if s.get("status_code") in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"container {s.get('status_code')}: {s.get('status')}")
    else:
        raise RuntimeError("container still processing after 10 min")
    mid = http(f"{G}/{ig}/media_publish", {"creation_id": cid, "access_token": tok})["id"]
    link = http(f"{G}/{mid}?fields=permalink&access_token={tok}").get("permalink", "")
    return mid, link


# ---------- Facebook Page (Reels) ----------
def post_fb(pid, tok, f, cap, title):
    vid = http(f"{G}/{pid}/video_reels", {"upload_phase": "start", "access_token": tok})["video_id"]
    rupload(f"https://rupload.facebook.com/video-upload/{V}/{vid}", tok, f)
    http(f"{G}/{pid}/video_reels", {"upload_phase": "finish", "video_id": vid, "video_state": "PUBLISHED",
                                    "description": cap, "title": title[:100], "access_token": tok})
    return vid, f"https://www.facebook.com/reel/{vid}"


def check_trials(ig, tok):
    """"check": true in trials/*/meta.json → ask Instagram if trial reels are allowed. Creates an empty
    container only: no video is sent and media_publish is never called, so nothing is posted."""
    for p in sorted(glob.glob("trials/*/meta.json")):
        m = json.load(open(p, encoding="utf-8"))
        if not m.pop("check", None):
            continue
        try:
            n = http(f"{G}/{ig}?fields=followers_count&access_token={tok}").get("followers_count")
        except Exception:
            n = None
        try:
            http(f"{G}/{ig}/media", {"media_type": "REELS", "upload_type": "resumable", "access_token": tok,
                 "trial_params": json.dumps({"graduation_strategy": m.get("graduation", "MANUAL")})})
            r = "allowed"
        except Exception as e:
            r = str(e).replace(tok, "***")[:500]
        m["trialCheck"] = {"result": r, "followers": n, "at": NOW.isoformat(timespec="seconds")}
        print(f"- trial check {p}: {m['trialCheck']}")
        json.dump(m, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2)


def post_trials(ig, tok):
    """trials/<date>-<slug>/meta.json → Instagram trial reel once "at" has passed. Never YouTube/Facebook/app,
    never falls back to a normal reel. One attempt only: a failure is kept in "trialError" (remove it to retry)."""
    for p in sorted(glob.glob("trials/*/meta.json")):
        m = json.load(open(p, encoding="utf-8"))
        if m.get("instagramId") or m.get("trialError") or dt.datetime.fromisoformat(m["at"].replace("Z", "+00:00")) > NOW:
            continue
        try:
            f, trial, ai = video_file(p, m), m.get("graduation", "MANUAL"), m.get("aiGenerated", True)
            cap = with_link(m["igCaption"], 2200)
            try:
                res = post_ig(ig, tok, f, cap, ai, trial=trial)
            except UploadRefused:
                url = public_url(p, m)
                if not url:
                    raise
                res = post_ig(ig, tok, f, cap, ai, url, trial=trial)
            m["instagramId"], m["instagramUrl"] = res
            m["postedAt"] = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
            print(f"- Instagram TRIAL: {m['title']} → {m['instagramUrl']}")
        except Exception as e:
            m["trialError"] = str(e).replace(tok, "***")[:500]
            print(f"- Instagram TRIAL {p}: FAILED — {m['trialError']}")
        json.dump(m, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2)


def main(paths):
    pid, tok, ig, name = page_auth()
    print(f"Facebook Page: {name}" + ("" if ig else " — no Instagram account linked to this Page yet (Instagram skipped)"))
    if ig:
        check_trials(ig, tok)
        post_trials(ig, tok)
    todo = []
    for p in paths:
        m = json.load(open(p, encoding="utf-8"))
        if m.get("youtubeId") and live(m) and needs(m, bool(ig)):
            todo.append((m.get("publishAt") or m.get("at") or os.path.basename(os.path.dirname(p)), p, m))
    todo.sort()
    if not todo:
        print("Instagram/Facebook: nothing due")
        return
    print(f"{len(todo)} reel(s) due, posting up to {MAX} now")
    tried = failed = 0
    for _, p, m in todo[:MAX]:
        try:
            f = video_file(p, m)
        except Exception as e:
            tried += 1; failed += 1
            print(f"- {p}: video problem — {e}")
            continue
        cap, title = caption(m), m["title"].replace("#Shorts", "").strip()
        for plat in needs(m, bool(ig)):
            tried += 1
            try:
                if plat == "ig":
                    ai = m.get("aiGenerated", True)
                    try:
                        res = post_ig(ig, tok, f, cap, ai)
                    except UploadRefused:
                        url = public_url(p, m)
                        if not url:
                            raise
                        print("  Instagram refused the direct upload - trying the public link")
                        res = post_ig(ig, tok, f, cap, ai, url)
                    m["instagramId"], m["instagramUrl"] = res
                    print(f"- Instagram: {title[:50]} → {m['instagramUrl']}")
                else:
                    m["facebookId"], m["facebookUrl"] = post_fb(pid, tok, f, cap, title)
                    print(f"- Facebook: {title[:50]} → {m['facebookUrl']}")
                json.dump(m, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
            except Exception as e:
                failed += 1
                print(f"- {plat} {p}: FAILED — {e}")
    if len(todo) > MAX:
        print(f"{len(todo) - MAX} more waiting — next run posts them")
    if tried and failed == tried:
        sys.exit("every post in this run failed (see above)")


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    finally:
        drop_tmp()
