# SQA Jobs BD

Personal tracker for junior SQA/QA jobs in Bangladesh.

- `scraper/run.py` collects QA job posts from company careers pages, QA Brains and Lever. It honours robots.txt and runs every 3 hours (GitHub Actions).
- `site/` is a static page: jobs, direct HR emails, a form to add posts from LinkedIn/Facebook/bdjobs, and source status.
- bdjobs, LinkedIn and Facebook are not scraped (their rules do not allow it). Add their posts by hand or use their email job alerts.

Run locally: `python scraper/run.py`, then open `site/index.html`.
