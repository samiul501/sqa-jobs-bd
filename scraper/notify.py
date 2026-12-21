"""Send an alert when the scraper finds new jobs.

1. Always: opens a GitHub issue that @mentions the owner, so GitHub emails him.
2. Optional: if MAIL_USERNAME and MAIL_APP_PASSWORD secrets exist, also sends
   a direct Gmail message (Gmail app password, never the real password).
"""
import json
import os
import smtplib
import urllib.request
from email.mime.text import MIMEText
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://samiul501.github.io/sqa-jobs-bd/"
OWNER = "samiul501"

jobs = json.loads((ROOT / "new_jobs.json").read_text(encoding="utf-8")) if (ROOT / "new_jobs.json").exists() else []
if not jobs:
    print("no new jobs")
    raise SystemExit(0)

order = {"fit": 0, "unknown": 1, "senior": 2}
jobs.sort(key=lambda j: order.get(j.get("level"), 1))
label = {"fit": "Junior-friendly", "senior": "Senior", "unknown": "Experience not stated"}


def line(j):
    exp = "" if j.get("exp_min") is None else f", {j['exp_min']}{'-' + str(j['exp_max']) if j.get('exp_max') else '+'} yrs"
    how = f"email {j['email']}" if j.get("email") else "apply on site"
    dl = f", deadline {j['deadline']}" if j.get("deadline") else ""
    return f"- **{j['title']}** at {j['company']} ({label.get(j.get('level'), '')}{exp}{dl}) - {how}\n  {j['url']}"


fit = sum(1 for j in jobs if j.get("level") == "fit")
title = f"{len(jobs)} new SQA job(s)" + (f", {fit} junior-friendly" if fit else "")
body = f"@{OWNER} new jobs found by the tracker:\n\n" + "\n".join(line(j) for j in jobs) + f"\n\nOpen the site: {SITE}"

token, repo = os.environ.get("GITHUB_TOKEN"), os.environ.get("GITHUB_REPOSITORY")
if token and repo:
    req = urllib.request.Request(f"https://api.github.com/repos/{repo}/issues", method="POST",
                                 data=json.dumps({"title": title, "body": body, "labels": ["new-jobs"]}).encode(),
                                 headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"})
    with urllib.request.urlopen(req) as r:
        print("issue created:", json.load(r).get("html_url"))

user, pw = os.environ.get("MAIL_USERNAME"), os.environ.get("MAIL_APP_PASSWORD")
if user and pw:
    msg = MIMEText(body.replace("**", "").replace(f"@{OWNER} ", ""), "plain", "utf-8")
    msg["Subject"], msg["From"], msg["To"] = "[SQA Jobs] " + title, user, os.environ.get("MAIL_TO") or user
    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as s:
        s.login(user, pw)
        s.send_message(msg)
    print("email sent to", msg["To"])
