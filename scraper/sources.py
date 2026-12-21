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
]

# Companies that publish jobs through Lever's public postings API.
LEVER = [("Field Nation", "fieldnation")]

# QA Brains public API (QA-only job board; robots.txt allows all).
QABRAINS_API = "https://admin.qabrains.com/api/v1/jobs"
