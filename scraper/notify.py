"""Send an alert when the scraper finds new jobs.

Sends one direct Gmail message (MAIL_USERNAME + MAIL_APP_PASSWORD secrets).
Only if that is not set up or fails, it opens a GitHub issue that @mentions
the owner instead, so an alert is never lost.
"""
import json
import os
import smtplib
import urllib.request
from email.mime.text import MIMEText
from email.utils import make_msgid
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

def send_email():
    user, pw = os.environ.get("MAIL_USERNAME"), os.environ.get("MAIL_APP_PASSWORD")
    if not (user and pw):
        return False
    try:
        msg = MIMEText(body.replace("**", "").replace(f"@{OWNER} ", ""), "plain", "utf-8")
        msg["Subject"], msg["From"], msg["To"] = "[SQA Jobs] " + title, user, os.environ.get("MAIL_TO") or user
        msg["Message-ID"] = make_msgid(domain="sqa-jobs-bd.local")
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as s:
            s.login(user, pw)
            s.send_message(msg)
        print("email sent to", msg["To"])
        remember_thread(msg["Message-ID"], msg["Subject"])
        return True
    except Exception as e:
        print("email failed:", e)
        return False


def remember_thread(msg_id, subject):
    """Save the alert's Message-ID on each new job, so the private cv-tailor repo can reply in the same Gmail thread."""
    ids = {j["id"] for j in jobs}
    p = ROOT / "site" / "data" / "jobs.json"
    data = json.loads(p.read_text(encoding="utf-8"))
    for j in data["jobs"]:
        if j["id"] in ids:
            j["alert_id"], j["alert_subject"] = msg_id, subject
    p.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    (ROOT / "site" / "data" / "jobs.js").write_text("window.JOBS_DATA = " + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8")


def open_issue():
    token, repo = os.environ.get("GITHUB_TOKEN"), os.environ.get("GITHUB_REPOSITORY")
    if not (token and repo):
        return
    req = urllib.request.Request(f"https://api.github.com/repos/{repo}/issues", method="POST",
                                 data=json.dumps({"title": title, "body": body, "labels": ["new-jobs"]}).encode(),
                                 headers={"Authorization": f"Bearer {token}", "Accept": "application/vnd.github+json"})
    with urllib.request.urlopen(req) as r:
        print("issue created:", json.load(r).get("html_url"))


# One alert only: the direct Gmail message. The GitHub issue is a fallback
# used only when Gmail is not set up or sending fails.
if not send_email():
    open_issue()
