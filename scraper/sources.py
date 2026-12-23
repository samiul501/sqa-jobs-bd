"""Where the tracker looks for SQA jobs.

Only sources that allow automated reading are listed here. bdjobs (robots.txt
disallows all bots), LinkedIn and Facebook are NOT scraped; use their job-alert
emails or the "Add job" form on the site instead.
"""

# Company careers pages scanned for QA/SQA job links.
# (name, careers page URL, known HR email or None)
CAREER_PAGES = [
    ("Prolific Infotech", "https://www.prolificinfotech.com/junior-sqa", "career@prolificinfotech.com"),
    ("Divine IT", "https://www.divineit.net/about/careers/", "jobs@divineit.net"),
    ("DataSoft Systems", "https://datasoft-bd.com/career", "career@datasoft-bd.com"),
    ("Appnap Technologies", "https://appnap.io/career", "career@appnap.io"),
    ("BitMascot", "https://www.bitmascot.com/career/", "career@bitmascot.com"),
    ("Bdtask", "https://www.bdtask.com/career.php", "hr@bdtask.com"),
    ("ReliSource", "https://www.relisource.com/careers", "career@relisource.com"),
    ("Streams Tech", "https://www.streamstech.com/careers", "career@streamstech.com"),
    ("Riseup Labs", "https://careers-page.com/riseup-labs", None),
    ("Vivasoft", "https://vivasoftltd.com/career/", None),
    ("WellDev", "https://www.welldev.io/careers", None),
    ("Kaz Software", "https://www.kaz.com.bd/jobs", None),
    ("Cefalo", "https://career.cefalo.com/", None),
    ("Enosis Solutions", "https://careers.enosisbd.com/", None),
    ("SELISE", "https://selisegroup.com/careers/", None),
    ("BJIT", "https://bjitgroup.com/career", None),
    ("Tiger IT", "https://www.tigerit.com/career", None),
    ("Craftsmen", "https://careers.craftsmensoftware.com/", None),
    ("Ollyo", "https://ollyo.com/careers/roles/", None),
    ("Startise", "https://careers.startise.com", None),
    ("Kona Software Lab", "https://www.konasl.com/careers", None),
    ("weDevs", "https://wedevs.com/career", None),
    ("Technonext", "https://technonext.com/career", None),
    ("ShopUp", "https://www.shopup.org/career", None),
    ("Pathao", "https://careers.pathao.com/", None),
    ("Fiftytwo Digital", "https://fiftytwodigital.com/careers", "job@fiftytwodigital.com"),
    ("BRAC IT Services", "https://www.bracits.com/career/", None),
    ("REVE Systems", "https://www.revesoft.com/career", None),
    ("MediaSoft Data Systems", "https://career.mediasoftbd.com/", None),
    ("Apsis Solutions", "https://apsissolutions.com/career/", None),
    ("Genex Infosys", "https://www.genexinfosys.com/career", None),
    ("Sazim Tech", "https://sazim.io/careers", None),
    ("Exabyting", "https://life.exabyting.com", None),
    ("Brain Station 23", "https://brainstation-23.easy.jobs/", None),
    ("Therap BD", "https://therap.hire.trakstar.com/", None),
    ("DSi", "https://app.hrythmic.com/recruit/openings/company/dsinnovators/", None),
    ("Hishab Technologies", "https://hishab.jobs.personio.de/", None),
    # --- added 2026-12-21: foreign-HQ, offshore, fintech, banks, groups ---
    ("Polygon Technology", "https://careers.smartrecruiters.com/PolygonTechnology", None),
    ("Gigalogy", "https://careers.smartrecruiters.com/GigalogyInc", None),
    ("PalmPay Bangladesh", "https://palmpaylimited.applytojob.com/apply", None),
    ("Echologyx", "https://careers.echologyx.com/", "careers@echologyx.com"),
    ("Mediusware", "https://mediusware.com/career", "hr@mediusware.com"),
    ("AppDevs", "https://appdevs.net/join-our-team", "career@appdevs.net"),
    ("Doin Tech", "https://doin.tech/career/", None),
    ("Tekarsh", "https://tekarsh.com/career", None),
    ("SJ Innovation", "https://career.sjinnovation.com/", None),
    ("W3 Engineers", "https://w3engineers.com/career", None),
    ("OnestTech", "https://www.onesttech.com/careers", None),
    ("Echoasoft", "https://echoasoft.com/career/", None),
    ("aamarPay", "https://career.aamarpay.com", None),
    ("Walton Digi-Tech", "https://jobs.waltonbd.com", None),
    ("Eskimi", "https://careers.eskimi.com", None),
    ("Jamuna Bank", "https://career.jamunabank.com.bd/", None),
    ("Islami Bank", "https://career.islamibankbd.com/career.php", None),
    ("Dhrubok Infotech", "https://dhrubokinfotech.com/career", None),
    ("Intelligent Image Management", "https://www.iimdirect.com/careers", "jobs@iimdirect.com"),
]

# Companies that publish jobs through Lever's public postings API.
LEVER = [("Field Nation", "fieldnation")]

# QA Brains public API (QA-only job board; robots.txt allows all).
# Companies on Greenhouse's public job-board API (robots.txt allows it).
GREENHOUSE = [("Kinetik", "kinetik")]

# Shown on the site's "Portals" tab: apply-online-only employers known to hire QA.
PORTALS = [
    ("Nagorik Technologies", "VPN / FinTech / Telecom", "https://nagorik.tech/careers", "Open roles listed on the careers page; general inbox hello@nagorik.tech"),
    ("Nagad", "MFS", "https://bdjobs.com/", "SQA Engineer x5, Apr 2026, freshers encouraged – follow Nagad on bdjobs"),
    ("bKash", "MFS", "https://www.bkash.com/en/career", "QA Engineer, Mar 2025"),
    ("SSL Wireless / SSLCommerz", "Payments", "https://sslwireless.com/careers", "QA Engineer, Feb 2026"),
    ("Upay (UCB Fintech)", "MFS", "https://www.upaybd.com", "SQA Engineer, Jun 2025"),
    ("Pathao", "Tech / fintech", "https://careers.pathao.com/", "SQA Engineer – Fintech, Oct 2025"),
    ("aamarPay", "Payments", "https://career.aamarpay.com", "SQA Engineer, Jun 2025"),
    ("PalmPay Bangladesh", "Payments (Nigeria HQ)", "https://palmpaylimited.applytojob.com/apply", "Senior SQA / Test Engineer, 2025-26"),
    ("Sheba.xyz", "Platform", "https://careers.smartrecruiters.com/Shebaxyz", "Junior SQA Engineer, May 2025"),
    ("Grameenphone", "Telecom", "https://www.grameenphone.com/about/career", "Platform QA Lead, Dec 2026"),
    ("Islami Bank", "Bank", "https://career.islamibankbd.com/career.php", "Software QA Engineer, 2023-24"),
    ("Eastern Bank (EBL)", "Bank", "https://ebl.bdjobs.com/", "SQA Engineer, ICT Division"),
    ("BRAC Bank", "Bank", "https://www.bracbank.com/en/career", "Software QA officer roles"),
    ("Jamuna Bank", "Bank", "https://career.jamunabank.com.bd/", "QA Officer (ICTD), 2024"),
    ("Walton Digi-Tech", "Manufacturer", "https://jobs.waltonbd.com", "Software Test Engineer, 2026"),
    ("TechnoNext (US-Bangla)", "Group IT", "https://technonext.com/career", "Lead SQA, Aug 2025"),
    ("BRAC IT Services", "NGO IT", "https://www.bracits.com/career/", "SQ Engineer, 2025"),
    ("Save the Children", "NGO", "https://www.savethechildren.net/careers", "SQA internship (TecHHub), May 2026"),
    ("Polygon Technology", "Foreign (USA)", "https://careers.smartrecruiters.com/PolygonTechnology", "SQA Engineer – OPEN NOW"),
    ("Gigalogy", "Foreign (Japan)", "https://careers.smartrecruiters.com/GigalogyInc", "SQA Engineer, 2025-26"),
    ("Kinetik", "Foreign (USA)", "https://job-boards.greenhouse.io/kinetik", "QA Engineer II, Bangladesh"),
    ("WSD", "Foreign (UK)", "https://wsd.com", "QA Engineer (Automation), 2025-26"),
    ("Ding", "Foreign (Ireland)", "https://www.ding.com/careers", "QA Engineer, Jun 2026"),
    ("All Generation Tech", "Foreign (USA), remote", "https://ats.rippling.com/all-generation-tech/jobs", "SQA Automation, 2025"),
    ("Eskimi", "Foreign (Lithuania)", "https://careers.eskimi.com", "Junior QA Automation Engineer, 2025"),
    ("Tekarsh", "Offshore", "https://tekarsh.com/career", "Junior SQA Engineer, Jul 2026"),
    ("SJ Innovation", "Offshore (USA)", "https://career.sjinnovation.com/", "SQA intern, 2024"),
    ("W3 Engineers", "Offshore", "https://w3engineers.com/career", "QA Automation Engineer, 2026"),
    ("OnestTech", "Offshore (USA)", "https://www.onesttech.com/careers", "SQA, Aug 2026"),
    ("Echoasoft", "Products", "https://echoasoft.com/career/", "QA Engineer / QA Intern, Dec 2026"),
    ("6amTech", "Products", "https://6amtech.com/quality-assurance-engineer/", "QA Engineer, Nov 2025"),
    ("Doin Tech", "Products", "https://doin.tech/career/", "SQA Engineer, Jan 2026"),
    ("Stibo DX", "Foreign (Denmark)", "https://www.stibodx.com/careers", "Software Engineer in Test"),
]

QABRAINS_API = "https://admin.qabrains.com/api/v1/jobs"


# Companies whose careers page loads jobs with JavaScript, but list every job page in a WordPress sitemap.
# (company, sitemap URL, HR email or None)
SITEMAPS = [
    ("Orange Business Development (Orangebd)", "https://www.orangebd.com/career-sitemap.xml", None),
]
