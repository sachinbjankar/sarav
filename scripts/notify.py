"""तात्काळ सूचना (push) पाठवा — Firebase Cloud Messaging, मोफत.
Env: FIREBASE_SA, TITLE, BODY, GO (home|exams|pyq|nikal|daily), TOPIC (all | ex_grc …), SEND ('yes' नसेल तर फक्त तपासणी — कोणालाही जात नाही).
"""
import json
import os
import re
import sys
import urllib.error
import urllib.request

from google.auth.transport.requests import Request
from google.oauth2 import service_account

title, body = os.environ.get("TITLE", "").strip(), os.environ.get("BODY", "").strip()
go, topic = os.environ.get("GO") or "home", os.environ.get("TOPIC") or "all"
send = os.environ.get("SEND") == "yes"
if not (2 <= len(title) <= 65 and 2 <= len(body) <= 240):
    sys.exit("शीर्षक २–६५ व मजकूर २–२४० अक्षरे हवा")
if go not in ("home", "exams", "pyq", "nikal", "daily") or not re.fullmatch(r"all|ex_[a-z]{2,10}", topic):
    sys.exit("GO किंवा TOPIC चुकीचे")

sa = json.loads(os.environ["FIREBASE_SA"])
cred = service_account.Credentials.from_service_account_info(sa, scopes=["https://www.googleapis.com/auth/firebase.messaging"])
cred.refresh(Request())
msg = {"validate_only": not send, "message": {
    "topic": topic, "notification": {"title": title, "body": body}, "data": {"go": go},
    "android": {"priority": "HIGH", "ttl": "86400s", "notification": {"channel_id": "news"}}}}
req = urllib.request.Request(f"https://fcm.googleapis.com/v1/projects/{sa['project_id']}/messages:send",
                             data=json.dumps(msg).encode(), headers={"Authorization": f"Bearer {cred.token}", "Content-Type": "application/json"})
try:
    with urllib.request.urlopen(req, timeout=60) as r:
        json.load(r)
    print("पाठवली ✓" if send else "तपासणी यशस्वी ✓ (कोणालाही पाठवली नाही)", "|", topic, "|", title)
except urllib.error.HTTPError as e:
    sys.exit(f"FCM {e.code}: {e.read().decode()[:600]}")
