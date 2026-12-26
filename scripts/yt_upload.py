"""Upload one Gulal reel to YouTube (Shorts) using the YT_* GitHub secrets.

Usage: python scripts/yt_upload.py reels/2026-12-08/meta.json
meta.json: {"video": "reel.mp4", "title": "...", "description": "...",
            "tags": [...], "privacy": "private|unlisted|public", "publishAt": null}
Prints the new video id and writes it back into meta.json as "youtubeId".
"""
import json
import os
import sys
import urllib.parse
import urllib.request

from app_link import with_link


def access_token():
    body = urllib.parse.urlencode({
        "client_id": os.environ["YT_CLIENT_ID"],
        "client_secret": os.environ["YT_CLIENT_SECRET"],
        "refresh_token": os.environ["YT_REFRESH_TOKEN"],
        "grant_type": "refresh_token",
    }).encode()
    with urllib.request.urlopen("https://oauth2.googleapis.com/token", body) as r:
        return json.load(r)["access_token"]


def sync_meta(meta_path, meta):
    """Already on YouTube but meta.json has "syncMeta": true → update title/description/tags (50 quota units, not an upload)."""
    token = access_token()
    body = {"id": meta["youtubeId"], "snippet": {
        "title": meta["title"][:100], "description": with_link(meta.get("description", "")), "tags": meta.get("tags", []),
        "categoryId": "27", "defaultLanguage": "mr", "defaultAudioLanguage": "mr"}}
    req = urllib.request.Request("https://www.googleapis.com/youtube/v3/videos?part=snippet", data=json.dumps(body).encode(),
                                 method="PUT", headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json; charset=UTF-8"})
    urllib.request.urlopen(req).read()
    meta.pop("syncMeta", None)
    json.dump(meta, open(meta_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print("meta updated:", meta["youtubeId"])


def upload(meta_path):
    folder = os.path.dirname(meta_path)
    meta = json.load(open(meta_path, encoding="utf-8"))
    if meta.get("youtubeId"):
        if meta.get("syncMeta"):
            sync_meta(meta_path, meta)
            return meta["youtubeId"]
        print("already uploaded:", meta["youtubeId"])
        return meta["youtubeId"]
    video = os.path.join(folder, meta.get("video", "reel.mp4"))
    size = os.path.getsize(video)
    token = access_token()

    status = {"privacyStatus": meta.get("privacy", "private"), "selfDeclaredMadeForKids": False,
              "containsSyntheticMedia": bool(meta.get("aiGenerated", True))}
    if meta.get("publishAt"):
        status["privacyStatus"] = "private"
        status["publishAt"] = meta["publishAt"]
    resource = {
        "snippet": {
            "title": meta["title"][:100],
            "description": with_link(meta.get("description", "")),
            "tags": meta.get("tags", []),
            "categoryId": "27",  # Education
            "defaultLanguage": "mr",
            "defaultAudioLanguage": "mr",
        },
        "status": status,
    }

    # 1) start a resumable upload session
    req = urllib.request.Request(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        data=json.dumps(resource).encode(),
        method="POST",
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json; charset=UTF-8",
            "X-Upload-Content-Type": "video/mp4",
            "X-Upload-Content-Length": str(size),
        },
    )
    with urllib.request.urlopen(req) as r:
        session = r.headers["Location"]

    # 2) send the bytes
    with open(video, "rb") as f:
        put = urllib.request.Request(session, data=f.read(), method="PUT",
                                     headers={"Content-Type": "video/mp4", "Content-Length": str(size)})
    with urllib.request.urlopen(put) as r:
        res = json.load(r)

    vid = res["id"]
    meta["youtubeId"] = vid
    meta["uploadedPrivacy"] = res.get("status", {}).get("privacyStatus")
    json.dump(meta, open(meta_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(f"uploaded: https://youtube.com/shorts/{vid} ({meta['uploadedPrivacy']})")
    return vid


if __name__ == "__main__":
    import urllib.error
    failed = 0
    for p in sys.argv[1:]:
        try:
            upload(p)
        except urllib.error.HTTPError as e:  # e.g. daily upload limit — keep going, retry later
            failed += 1
            print(f"FAILED {p}: HTTP {e.code} {e.read().decode(errors='ignore')[:400]}")
    if failed:
        print(f"{failed} upload(s) failed — will be retried on the next run")
