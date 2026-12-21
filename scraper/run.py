"""Collect SQA/QA job posts and write site/data/jobs.json + jobs.js.

Polite by design: honours robots.txt, identifies itself, waits between
requests, and reads each source only a few times a day (via the scheduler).
"""
import datetime as dt
import hashlib
import html
import json
import re
import ssl
import sys
import time
import urllib.parse
import urllib.request
import urllib.robotparser
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from sources import CAREER_PAGES, GREENHOUSE, LEVER, PORTALS, QABRAINS_API, SITEMAPS  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT_JSON = ROOT / "site" / "data" / "jobs.json"
OUT_JS = ROOT / "site" / "data" / "jobs.js"
UA = "Mozilla/5.0 (compatible; sqa-jobs-bd/1.0; personal job tracker)"
DELAY = 1.5          # seconds between requests to the same run
KEEP_DAYS = 14       # drop a job not seen for this many days
MAX_DETAIL = 4       # job-detail pages fetched per company per run

QA_RE = re.compile(r"\b(S?QA|Q\.A\.|Quality Assurance|Quality (Engineer|Analyst)|Software Test\w*|Test(ing)? Engineer|"
                   r"Test Automation|Automation (Test|QA)\w*|SDET|Tester)\b", re.I)
ROLE_HINT = re.compile(r"engineer|tester|intern|executive|lead|analyst|specialist|associate|trainee|officer", re.I)
JOB_URL_HINT = re.compile(r"career|job|position|vacanc|opening|apply|recruit|role", re.I)
NON_SOFTWARE_RE = re.compile(r"call cent(er|re)|\bBPO\b|IB/OB|inbound/outbound", re.I)
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
EXP_RE = re.compile(r"(?:(\d{1,2})\s*(?:\+|plus)?\s*(?:-|–|to)\s*(\d{1,2})|(?:at\s*least|minimum|min\.?)\s*(\d{1,2})|(\d{1,2})\s*\+?)"
                    r"\s*(?:\+\s*)?years?", re.I)
DEADLINE_RE = re.compile(r"(?:deadline|apply\s*(?:by|before)|last\s*date)[^A-Za-z0-9]{0,20}([0-9]{1,2}[^<\n]{3,22}?20[0-9]{2})", re.I)

try:
    import certifi
    ctx = ssl.create_default_context(cafile=certifi.where())
except ImportError:
    ctx = ssl.create_default_context()
_robots = {}
status = []


def allowed(url):
    p = urllib.parse.urlsplit(url)
    base = f"{p.scheme}://{p.netloc}"
    if base not in _robots:
        rp = urllib.robotparser.RobotFileParser()
        try:
            req = urllib.request.Request(base + "/robots.txt", headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=15, context=ctx) as r:
                rp.parse(r.read().decode("utf-8", "ignore").splitlines())
        except Exception:
            rp.parse([])  # no robots.txt -> allowed
        _robots[base] = rp
    return _robots[base].can_fetch(UA, url)


def get(url, accept="text/html"):
    if not allowed(url):
        raise PermissionError("blocked by robots.txt")
    time.sleep(DELAY)
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": accept})
    with urllib.request.urlopen(req, timeout=25, context=ctx) as r:
        return r.read().decode("utf-8", "ignore")


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self._href, self._text = [], None, []

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self._href, self._text = dict(attrs).get("href"), []

    def handle_data(self, data):
        if self._href is not None:
            self._text.append(data)

    def handle_endtag(self, tag):
        if tag == "a" and self._href is not None:
            self.links.append((self._href, " ".join(" ".join(self._text).split())))
            self._href = None


def text_of(h):
    h = re.sub(r"(?is)<(script|style).*?</\1>", " ", h)
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", h)).split())


def decode_cf(h):
    """Pages often hide emails with Cloudflare; decode the page's own value."""
    out = []
    for c in re.findall(r'data-cfemail="([0-9a-f]+)"', h) + re.findall(r"email-protection#([0-9a-f]+)", h):
        k = int(c[:2], 16)
        out.append("".join(chr(int(c[i:i + 2], 16) ^ k) for i in range(2, len(c), 2)))
    return out


def emails_in(h):
    found = EMAIL_RE.findall(html.unescape(h)) + decode_cf(h)
    bad = re.compile(r"\.(png|jpe?g|svg|webp|gif|js|css)$|sentry|example|wixpress|@2x", re.I)
    seen = []
    for e in found:
        e = e.strip(".").lower()
        if not bad.search(e) and e not in seen:
            seen.append(e)
    return seen


def experience(text):
    m = EXP_RE.search(text or "")
    if not m:
        return None, None
    a, b, c, d = m.groups()
    if a:
        return int(a), int(b)
    lo = int(c or d)
    return lo, None


def classify(title, lo):
    if re.search(r"\b(senior|sr\.?|lead|principal|head|manager|architect)\b", title, re.I):
        return "senior"
    if lo is None:
        return "unknown"
    return "fit" if lo <= 2 else "senior"


def desc_from(text, title):
    """The job description part of a page: text from the job title onward, capped."""
    t = text or ""
    i = t.lower().find((title or "").lower()[:40]) if title else -1
    return t[i if i >= 0 else 0:][:3000]


def job(source, company, title, url, *, email=None, location="", published=None, deadline=None, text=""):
    title = re.sub(r"^\s*careers?\s*[-:|–]\s*", "", title, flags=re.I)
    lo, hi = experience(text + " " + title)
    return {
        "id": hashlib.sha1((url + "|" + title).encode()).hexdigest()[:12],
        "source": source, "company": company, "title": title.strip()[:140], "url": url,
        "email": email, "location": location, "published": published, "deadline": deadline,
        "exp_min": lo, "exp_max": hi, "level": classify(title, lo),
        "desc": desc_from(text, title) if text else None,
    }


# ---------------- sources ----------------

def from_qabrains():
    jobs, cutoff = [], dt.date.today() - dt.timedelta(days=90)
    for page in (1, 2, 3):
        data = json.loads(get(f"{QABRAINS_API}?newest=true&page={page}&limit=20", "application/json"))
        for j in data["data"]["data"]:
            loc = j.get("job_location") or ""
            if not re.search(r"bangladesh|dhaka|remote", loc + " " + (j.get("job_type") or ""), re.I):
                continue
            try:
                pub = dt.datetime.strptime(j["published_date"], "%d %B, %Y").date()
            except Exception:
                pub = None
            if pub and pub < cutoff:
                continue
            body = j.get("job_details") or ""
            em = emails_in(body)
            jobs.append(job("QA Brains", j["company_name"], j["job_title"], f"https://qabrains.com/jobs/{j['job_slug']}",
                            email=em[0] if em else None, location=loc, published=pub.isoformat() if pub else None,
                            deadline=j.get("deadline"), text=text_of(body)))
    return jobs


def from_skilljobs():
    """skill.jobs (Bangladesh job board): robots.txt allows /browse-jobs and /jobs/; the API is not used."""
    jobs, seen = [], set()
    for q in ("qa", "sqa", "quality assurance", "tester", "test engineer", "automation"):
        page = get("https://skill.jobs/browse-jobs?" + urllib.parse.urlencode({"search": q}))
        for block in re.findall(r'<script type="application/ld\+json">(.*?)</script>', page, re.S):
            try:
                d = json.loads(block)
            except Exception:
                continue
            if d.get("@type") != "CollectionPage":
                continue
            for el in d.get("mainEntity", {}).get("itemListElement", []):
                it = el.get("item", {})
                title, url = it.get("title", ""), it.get("url", "")
                if not url or url in seen or not QA_RE.search(title):
                    continue
                seen.add(url)
                name, _, company = title.rpartition(" - ")
                if not name:
                    name, company = title, "via skill.jobs"
                loc = ((it.get("jobLocation") or {}).get("address") or {}).get("addressLocality", "")
                j = job("skill.jobs", company.strip(), name.strip(), url, location=loc,
                        published=it.get("datePosted"), deadline=it.get("validThrough"))
                try:   # the job page itself, for experience and description
                    t = text_of(get(url))
                    j["desc"] = desc_from(t, j["title"])
                    lo, hi = experience(t)
                    j["exp_min"], j["exp_max"], j["level"] = lo, hi, classify(j["title"], lo)
                except Exception:
                    pass
                jobs.append(j)
    return jobs


def from_sitemap(name, sitemap, hr_email, known_urls):
    """Job pages listed in a careers sitemap; the title comes from the page itself."""
    jobs = []
    for url in re.findall(r"<loc>([^<]+)</loc>", get(sitemap, "application/xml")):
        slug = urllib.parse.urlsplit(url).path.rstrip("/").rsplit("/", 1)[-1].replace("-", " ")
        if not QA_RE.search(slug):
            continue
        j = job("Careers page", name, slug.title(), url, email=hr_email)
        if url not in known_urls:
            try:
                d = get(url)
                m = re.search(r"(?is)<h1[^>]*>(.*?)</h1>", d) or re.search(r"(?is)<title[^>]*>(.*?)</title>", d)
                if m:
                    j["title"] = re.split(r"\s[|–-]\s", text_of(m.group(1)))[0][:140] or j["title"]
                t = text_of(d)
                j["desc"] = desc_from(t, j["title"])
                em = emails_in(d)
                if em and not j["email"]:
                    j["email"] = next((e for e in em if re.match(r"(hr|career|job|recruit|talent|cv)", e)), em[0])
                lo, hi = experience(t)
                j["exp_min"], j["exp_max"], j["level"] = lo, hi, classify(j["title"], lo)
            except Exception:
                pass
        jobs.append(j)
    return jobs


def from_lever(name, slug):
    jobs = []
    for p in json.loads(get(f"https://api.lever.co/v0/postings/{slug}?mode=json", "application/json")):
        title, loc = p.get("text", ""), (p.get("categories") or {}).get("location", "") or ""
        if not QA_RE.search(title) or not re.search(r"bangladesh|dhaka|remote", loc, re.I):
            continue
        pub = dt.datetime.utcfromtimestamp(p["createdAt"] / 1000).date().isoformat() if p.get("createdAt") else None
        jobs.append(job("Lever", name, title, p["hostedUrl"], location=loc, published=pub,
                        text=p.get("descriptionPlain", "") + " " + " ".join(
                            x.get("content", "") for x in p.get("lists", []))))
    return jobs


def from_greenhouse(name, slug):
    jobs = []
    data = json.loads(get(f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true", "application/json"))
    for p in data.get("jobs", []):
        title, loc = p.get("title", ""), (p.get("location") or {}).get("name", "") or ""
        if not QA_RE.search(title) or not re.search(r"bangladesh|dhaka|remote", loc, re.I):
            continue
        jobs.append(job("Greenhouse", name, title, p["absolute_url"], location=loc,
                        published=(p.get("updated_at") or "")[:10] or None, text=text_of(html.unescape(p.get("content", "")))))
    return jobs


def from_career_page(name, url, hr_email, known_urls):
    page = get(url)
    seen, jobs = set(), []
    for href, label in _links(page):
        if not href or href.startswith(("mailto:", "tel:", "javascript:")) or not (4 <= len(label) <= 140):
            continue
        full = urllib.parse.urljoin(url, href).split("#")[0]
        if not QA_RE.search(label) or full in seen:
            continue
        # must look like a job link, not a "QA services" marketing page
        base_path = urllib.parse.urlsplit(url).path.rstrip("/")
        child = urllib.parse.urlsplit(full).netloc == urllib.parse.urlsplit(url).netloc and \
            base_path and urllib.parse.urlsplit(full).path.startswith(base_path + "/")
        if not ((JOB_URL_HINT.search(urllib.parse.urlsplit(full).path) or child) and ROLE_HINT.search(label)):
            continue
        seen.add(full)
        jobs.append(job("Careers page", name, label, full, email=hr_email))
    # the page itself may be a single QA job post
    m = re.search(r"(?is)<title[^>]*>(.*?)</title>", page)
    ptitle = text_of(m.group(1)) if m else ""
    if not jobs and QA_RE.search(ptitle):
        jobs.append(job("Careers page", name, ptitle, url, email=hr_email))
        known_urls = set(known_urls) - {url}
    # fetch a few new detail pages for email / experience / deadline
    fetched = 0
    for j in jobs:
        if j["url"] in known_urls or fetched >= MAX_DETAIL:
            continue
        try:
            d = page if j["url"] == url else get(j["url"])
            fetched += 1
            t = text_of(d)
            if NON_SOFTWARE_RE.search(t):          # call-centre / BPO "quality" roles
                j["drop"] = True
                continue
            em = emails_in(d)
            if em:
                j["email"] = next((e for e in em if re.match(r"(hr|career|job|recruit|talent|cv)", e)), em[0])
            j["desc"] = desc_from(t, j["title"])
            lo, hi = experience(t)
            j["exp_min"], j["exp_max"], j["level"] = lo, hi, classify(j["title"], lo)
            m = DEADLINE_RE.search(t)
            if m:
                j["deadline"] = m.group(1).strip()
        except Exception:
            pass
    return [j for j in jobs if not j.get("drop")]


def _links(page):
    p = Links()
    p.feed(page)
    return p.links


def run_source(label, fn, *args):
    try:
        got = fn(*args)
        status.append({"source": label, "ok": True, "count": len(got)})
        return got
    except Exception as e:
        status.append({"source": label, "ok": False, "count": 0, "error": str(e)[:120]})
        return []


def main():
    old = {}
    if OUT_JSON.exists():
        old = {j["id"]: j for j in json.loads(OUT_JSON.read_text(encoding="utf-8")).get("jobs", [])}
    known_urls = {j["url"] for j in old.values() if j.get("desc")}   # re-read pages once to collect descriptions
    found = []
    found += run_source("QA Brains", from_qabrains)
    found += run_source("skill.jobs", from_skilljobs)
    for name, slug in LEVER:
        found += run_source(f"Lever: {name}", from_lever, name, slug)
    for name, slug in GREENHOUSE:
        found += run_source(f"Greenhouse: {name}", from_greenhouse, name, slug)
    for name, sm, em in SITEMAPS:
        found += run_source(name, from_sitemap, name, sm, em, known_urls)
    for name, url, em in CAREER_PAGES:
        found += run_source(name, from_career_page, name, url, em, known_urls)

    now = dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()
    merged = {}
    for j in found:
        prev = old.get(j["id"], {})
        for k in ("email", "deadline", "exp_min", "exp_max", "level", "desc"):   # keep detail found earlier
            if j.get(k) in (None, "unknown") and prev.get(k) not in (None, "unknown"):
                j[k] = prev[k]
        j["first_seen"] = prev.get("first_seen", now)
        j["last_seen"] = now
        merged[j["id"]] = j
    cutoff = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=KEEP_DAYS)).isoformat()
    for jid, j in old.items():           # keep briefly if a source failed this run
        if jid not in merged and j.get("last_seen", "") >= cutoff:
            merged[jid] = j

    new_jobs = [j for jid, j in merged.items() if jid not in old]
    (ROOT / "new_jobs.json").write_text(json.dumps(new_jobs if old else [], ensure_ascii=False, indent=1), encoding="utf-8")
    out = {"updated": now, "status": status,
           "jobs": sorted(merged.values(), key=lambda j: j["first_seen"], reverse=True)}
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    portals = [{"company": c, "type": t, "url": u, "note": n} for c, t, u, n in PORTALS]
    (OUT_JS.parent / "portals.js").write_text("window.PORTALS = " + json.dumps(portals, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
    OUT_JS.write_text("window.JOBS_DATA = " + json.dumps(out, ensure_ascii=False) + ";\n", encoding="utf-8")
    ok = sum(s["ok"] for s in status)
    print(f"{len(out['jobs'])} jobs | {len(new_jobs) if old else 0} new | sources ok {ok}/{len(status)}")
    for s in status:
        print(("  OK  " if s["ok"] else "  ERR ") + f"{s['source']}: {s['count']}" + ("" if s["ok"] else f"  ({s['error']})"))


if __name__ == "__main__":
    main()
