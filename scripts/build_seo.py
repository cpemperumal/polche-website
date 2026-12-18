#!/usr/bin/env python3
"""Pôlche website: build the search-engine pages from the test menu.

Run from the website folder after any change to data/tests.js:
    python3 scripts/build_seo.py

It writes (and safely rewrites; nothing else is touched):
  test/<name>.html        one page per test (English)            from data/tests.js
  ta/test/<name>.html     Tamil drafts for 30 common tests       (noindex until reviewed)
  cancer/<type>.html      one page per cancer type, listing its tests
  data/test-pages.js      test id -> page address, used by the test menu
  sitemap.xml             every page search engines should list
  robots-launch.txt       the robots.txt to use on launch day (robots.txt itself is not changed)
  llms.txt                a plain summary for AI search tools
and, between <!-- SEO:START --> and <!-- SEO:END --> markers, canonical links and
structured data in the existing pages, plus the A-Z list of tests on tests.html.

Nothing here publishes the site: preview mode (config.js) and robots.txt still block
search engines until the launch-day switch. Standard library only.
"""
import datetime as dt
import html
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ---------------- settings ----------------
SITE = "https://polche.com"          # the public address after launch (no trailing slash)
DOMAIN_LIVE = False                  # LAUNCH DAY: set True once polche.com opens this site
PREVIEW_SITE = "https://cpemperumal.github.io/polche-website"
SHARE = SITE if DOMAIN_LIVE else PREVIEW_SITE   # address WhatsApp, LinkedIn etc. use for link previews
TAMIL_REVIEWED = False               # True only after a native speaker and a doctor have checked the Tamil pages
GOOGLE_VERIFY = ""                   # Google Search Console "HTML tag" content value, if you use that method
BING_VERIFY = ""                     # Bing Webmaster Tools "msvalidate.01" content value
ORG = {
    "name": "Pôlche Oncology", "legalName": "Pôlche Oncology Private Limited",
    "email": "info@polche.com", "cin": "U86905TN2025PTC186229",
    "street": "5/6-A, Vilacheri Main Road, Madurai South", "city": "Madurai", "region": "Tamil Nadu",
    "postcode": "625006", "country": "IN",
}
NOINDEX_PAGES = {"brief.html", "stats.html", "rate.html", "404.html"}
SKIP_PAGES = {"404.html"}
# Pages listed in the sitemap, in order of importance (others are canonical-tagged but not listed)
SITEMAP_PAGES = ["index.html", "oncology.html", "tests.html", "doctors.html", "order.html", "whatsapp.html",
                 "collection.html", "biomarkers.html", "facts.html", "contact.html", "track.html", "pay.html",
                 "academia.html", "courses.html", "apply.html", "partner.html", "diagnostring.html",
                 "privacy.html", "consent.html", "terms.html", "refunds.html", "delivery.html", "verify.html"]

ABBR = [("NSCLC", "non-small-cell lung cancer (NSCLC)"), ("CRC", "colorectal cancer (CRC)"),
        ("HNSCC", "head and neck squamous cell carcinoma (HNSCC)"), ("TNBC", "triple-negative breast cancer (TNBC)"),
        ("GIST", "gastrointestinal stromal tumour (GIST)"), ("AML", "acute myeloid leukaemia (AML)"),
        ("CML", "chronic myeloid leukaemia (CML)"), ("CLL", "chronic lymphocytic leukaemia (CLL)"),
        ("ALL", "acute lymphoblastic leukaemia (ALL)"), ("MPN", "myeloproliferative neoplasms (MPN)"),
        ("MDS", "myelodysplastic syndromes (MDS)"), ("GEJ", "gastro-oesophageal junction (GEJ)")]

# Cancer-type pages: id, title, matcher on the test's cancer field (and category), biomarker-guide section
HUBS = [
    ("lung", "Lung cancer", r"NSCLC|\blung", None, "lung"),
    ("breast", "Breast cancer", r"breast|TNBC", None, "breast"),
    ("colorectal", "Colorectal cancer", r"\bCRC\b|colorectal|colon|rectal", None, "colorectal"),
    ("blood-cancers", "Blood cancers: leukaemia, lymphoma and myeloma", r"leuk|lymphom|myelom|\bAML\b|\bCML\b|\bCLL\b|\bALL\b|\bMPN\b|\bMDS\b",
     {"Myeloid malignancies", "Lymphoid malignancies", "Flow cytometry & MRD"}, "aml"),
    ("ovarian-womb-cervical", "Ovarian, womb and cervical cancer", r"ovar|endometr|cervical|cervix|uter", None, "ovarian"),
    ("prostate", "Prostate cancer", r"prostate", None, "prostate"),
    ("stomach-food-pipe", "Stomach and food pipe cancer", r"gastric|\bGEJ\b|oesoph|esoph|stomach", None, "gastric"),
    ("head-neck-oral", "Head and neck, oral and thyroid cancer", r"head|oral|HNSCC|thyroid", None, "headneck"),
    ("hereditary", "Hereditary cancer risk", r"hereditary|germline|BRCA|Lynch", {"Hereditary cancer (germline)"}, None),
]

# Tamil drafts: 30 common requests, by test id (edit this list to change which tests get a Tamil page)
TAMIL_IDS = ["T001", "T002", "T003", "T004", "T005", "T006", "T049", "T052", "T060", "T152",
             "T018", "T075", "T076", "T149", "T151", "T068", "T023", "T022", "T077", "T127",
             "T126", "T138", "T139", "T146", "T085", "T086", "T088", "T089", "T090", "T095"]

TA_SAMPLE = [("FFPE", "திசு கட்டி (FFPE) அல்லது ஸ்லைடுகள்"), ("Plasma", "இரத்தம் (பிளாஸ்மா)"), ("Serum", "இரத்தம் (சீரம்)"),
             ("Bone marrow", "எலும்பு மஜ்ஜை"), ("Blood", "இரத்தம்"), ("blood", "இரத்தம்"), ("Saliva", "உமிழ்நீர்"),
             ("Urine", "சிறுநீர்"), ("Cervical", "கருப்பை வாய் மாதிரி")]


# ---------------- helpers ----------------
def rd(p):
    return io.open(os.path.join(ROOT, p), encoding="utf-8").read()


CHECK = "--check" in sys.argv      # report what would change, write nothing (used by site_guard.py)
STALE = []


def wr(p, text):
    full = os.path.join(ROOT, p)
    if CHECK:
        old = io.open(full, encoding="utf-8").read() if os.path.exists(full) else None
        if old != text:
            STALE.append(p)
            return 1
        return 0
    os.makedirs(os.path.dirname(full), exist_ok=True)
    old = None
    if os.path.exists(full):
        old = io.open(full, encoding="utf-8").read()
    if old != text:
        io.open(full, "w", encoding="utf-8", newline="\n").write(text)
        return 1
    return 0


E = lambda s: html.escape(str(s or ""), quote=True)


def slugify(s):
    s = s.lower().replace("&", " and ").replace("+", " plus ")
    s = re.sub(r"[–—]", "-", s)
    s = re.sub(r"[^a-z0-9]+", "-", s.encode("ascii", "ignore").decode())
    return re.sub(r"-+", "-", s).strip("-")[:70].rstrip("-")


def short(name):
    return re.split(r"\s*[(\[]", name)[0].strip()


def expand(cancer):
    out = cancer
    for a, full in ABBR:
        out = re.sub(r"\b%s\b" % re.escape(a), full, out, count=1)
    return out


def ld(obj):
    return '<script type="application/ld+json">' + json.dumps(obj, ensure_ascii=False).replace("</", "<\\/") + "</script>"


def load_tests():
    rows = []
    for line in rd("data/tests.js").splitlines():
        line = line.strip()
        if line.startswith('{"id"'):
            rows.append(json.loads(line.rstrip(",")))
    if len(rows) < 10:
        sys.exit("could not read data/tests.js")
    return rows


def load_prices():
    p = os.path.join(ROOT, "data/public-prices.json")
    if not os.path.exists(p):
        return {}
    d = json.load(io.open(p, encoding="utf-8"))
    return {k: v for k, v in (d.get("prices") or {}).items() if isinstance(v, (int, float)) and v > 0}


def chrome(prefix):
    """Header and footer taken from oncology.html, with links made to work from a sub-folder."""
    src = rd("oncology.html")
    head = re.search(r'<header class="site-header">.*?</header>', src, re.S).group(0)
    foot = re.search(r'<footer class="site-footer">.*?</footer>', src, re.S).group(0)
    def fix(block):
        block = block.replace(' aria-current="page"', "")
        return re.sub(r'(href|src)="(?!https?:|mailto:|tel:|#|/|\.\./)([^"]*)"', lambda m: '%s="%s%s"' % (m.group(1), prefix, m.group(2)), block)
    return fix(head), fix(foot)


def page(prefix, lang, title, desc, canonical, body, head_extra="", noindex=False, hreflang=None):
    header, footer = chrome(prefix)
    alt = ""
    if hreflang:
        alt = "".join('<link rel="alternate" hreflang="%s" href="%s">\n' % (k, E(v)) for k, v in hreflang)
    return ("<!DOCTYPE html>\n<html lang=\"%s\">\n<head>\n<meta charset=\"utf-8\">\n"
            "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
            "<title>%s</title>\n<meta name=\"description\" content=\"%s\">\n"
            "%s<link rel=\"canonical\" href=\"%s\">\n%s"
            "<meta property=\"og:title\" content=\"%s\">\n<meta property=\"og:description\" content=\"%s\">\n"
            "<meta property=\"og:url\" content=\"%s\">\n<meta property=\"og:image\" content=\"%s/images/icon-512.png\">\n"
            "<meta name=\"theme-color\" content=\"#16263D\">\n<link rel=\"icon\" type=\"image/png\" href=\"%simages/favicon.png\">\n"
            "<link rel=\"stylesheet\" href=\"%scss/style.css\">\n%s</head>\n<body>\n<a class=\"skip\" href=\"#main\">Skip to content</a>\n"
            "%s\n<main id=\"main\">\n%s\n</main>\n%s\n"
            "<script src=\"%sjs/config.js\"></script><script src=\"%sjs/app.js\"></script>\n<script src=\"%sjs/visits.js\" defer></script>\n"
            "<script>/* Order this test: add it to the order, then open the order page */\n"
            "document.addEventListener('click',function(e){var b=e.target.closest('[data-order-test]');if(!b||!window.PolcheBasket)return;e.preventDefault();"
            "var t={id:b.getAttribute('data-order-test'),name:b.getAttribute('data-name')};if(!PolcheBasket.has(t.id))PolcheBasket.toggle(t);location.href=b.getAttribute('href');});</script>\n"
            "</body>\n</html>\n") % (
        lang, E(title), E(desc), '<meta name="robots" content="noindex, nofollow">\n' if noindex else "", E(canonical), alt,
        E(title), E(desc), E(canonical.replace(SITE, SHARE, 1)), SHARE, prefix, prefix, head_extra, header, body, footer, prefix, prefix, prefix)


def sample_text(sample):
    s = sample.lower()
    if "ffpe" in s or "tissue" in s or "block" in s or "slide" in s:
        return "A tissue block (FFPE) or slides from an earlier biopsy or surgery. If a hospital holds it, we can collect it from the hospital with your permission."
    if "marrow" in s:
        return "A bone marrow sample, taken by a doctor."
    if "plasma" in s or "blood" in s or "serum" in s or "edta" in s:
        return "A blood sample, taken at a collection point or at home (home collection costs extra and is confirmed with you first)."
    if "saliva" in s or "buccal" in s:
        return "A saliva sample or cheek swab."
    return "Sample: %s. Our front desk will tell you exactly what is needed." % sample


# ---------------- build ----------------
def main():
    today = dt.date.today().isoformat()
    tests = load_tests()
    prices = load_prices()
    changed = 0

    # page addresses (stable, unique)
    seen = {}
    for t in tests:
        s = slugify(short(t["name"])) or t["id"].lower()
        if s in seen:
            s = s + "-" + t["id"].lower()
        seen[s] = t["id"]
        t["_slug"] = s
        t["_url"] = "test/%s.html" % s
    hub_tests = {}
    for hid, htitle, rx, cats, guide in HUBS:
        r = re.compile(rx, re.I)
        hub_tests[hid] = [t for t in tests if r.search(t["cancer"]) or (cats and t["cat"] in cats) or (hid == "hereditary" and r.search(t["name"]))]

    # Tamil picks
    ids = {t["id"] for t in tests}
    ta_ids = [i for i in TAMIL_IDS if i in ids][:30]

    def price_row(t):
        p = prices.get(t["id"])
        if p:
            return ("<dt>Price</dt><dd>₹%s (indicative; the final price is confirmed in writing before collection. "
                    "<a href=\"../terms.html#prices\">Price terms</a>)</dd>") % "{:,}".format(int(p))
        return "<dt>Price</dt><dd>Confirmed in writing before the sample is taken</dd>"

    # ---- 1. one page per test ----
    for t in tests:
        cancer = expand(t["cancer"])
        name, sh = t["name"], short(t["name"])
        related = [x for x in tests if x["cat"] == t["cat"] and x["id"] != t["id"]][:6]
        hubs = [(hid, htitle) for hid, htitle, *_ in HUBS if t in hub_tests[hid]]
        title = "%s test in Tamil Nadu · Pôlche Oncology" % sh
        desc = "%s: %s. Sample: %s. Order online or on WhatsApp; price and turnaround confirmed in writing before collection." % (sh, t["purpose"], t["sample"])
        canon = "%s/%s" % (SITE, t["_url"])
        faq = [
            ("Do I need a doctor’s request for the %s test?" % sh,
             "Yes. Cancer tests are carried out on the request of a registered medical practitioner. If your doctor has asked for this test, you can order it from Pôlche online or on WhatsApp."),
            ("How much does the %s test cost?" % sh,
             ("The indicative price is ₹%s. " % "{:,}".format(int(prices[t["id"]])) if t["id"] in prices else "") +
             "The final price depends on the sample, the collection method and the laboratory, and is confirmed with you in writing before the sample is taken. Nothing is charged before that."),
            ("How long do the results take?",
             "Turnaround depends on the test and the laboratory. We confirm it in writing with the price, before the sample is taken, and you can follow every step on the tracking page."),
            ("Who performs the test and signs the report?",
             "The test is performed by an accredited partner laboratory in India on Pôlche’s behalf, and the report is signed by that laboratory’s pathologist. It is sent to you and your doctor by WhatsApp or email."),
            ("Can I order from outside Madurai?",
             "Check your PIN code on our collection page. Where we do not yet collect, our front desk will tell you the options, including collection of a tissue block from your hospital."),
        ]
        graph = {"@context": "https://schema.org", "@graph": [
            {"@type": "MedicalTest", "@id": canon + "#test", "name": name, "description": t["purpose"],
             "relevantSpecialty": {"@type": "MedicalSpecialty", "name": "Oncologic"},
             "usesDevice": None, "url": canon},
            {"@type": "BreadcrumbList", "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"},
                {"@type": "ListItem", "position": 2, "name": "Tests", "item": SITE + "/tests.html"},
                {"@type": "ListItem", "position": 3, "name": sh, "item": canon}]},
            {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]},
        ]}
        del graph["@graph"][0]["usesDevice"]
        alt = None
        if t["id"] in ta_ids and TAMIL_REVIEWED:
            alt = [("en-IN", canon), ("ta-IN", "%s/ta/%s" % (SITE, t["_url"])), ("x-default", canon)]
        body = (
            '<section class="hero" style="padding-bottom:18px"><div class="wrap narrow">\n'
            ' <nav class="crumbs small" aria-label="Breadcrumb"><a href="../tests.html">All tests</a>%s</nav>\n'
            ' <div class="eyebrow">%s</div>\n <h1 class="test-h1">%s</h1>\n <p class="lead">%s. Used in %s.</p>\n'
            ' <div class="actions"><a class="btn gold" href="../order.html" data-order-test="%s" data-name="%s">Order this test</a>'
            '<a class="btn ghost" data-wa="Hello Pôlche, I have a question about the %s test." href="../whatsapp.html">Ask on WhatsApp</a></div>\n'
            '</div></section>\n'
            '<section style="padding-top:8px"><div class="wrap narrow">\n'
            ' <dl class="facts">\n  <dt>Markers</dt><dd>%s</dd>\n  <dt>Method</dt><dd>%s</dd>\n  <dt>Sample needed</dt><dd>%s</dd>\n'
            '  <dt>Used in</dt><dd>%s</dd>\n  <dt>What it is for</dt><dd>%s</dd>\n  %s\n'
            '  <dt>Turnaround</dt><dd>Confirmed in writing with the price</dd>\n'
            '  <dt>Report</dt><dd>Signed by the partner laboratory’s pathologist; sent to you and your doctor by WhatsApp or email</dd>\n </dl>\n'
            ' <h2>Who orders this test</h2>\n <p>This test is requested by a doctor, usually an oncologist, haematologist or pathologist. If your doctor has asked for it, you can order it from Pôlche online or on WhatsApp. Check your PIN code on our <a href="../collection.html">collection page</a> to see how the sample can reach us.</p>\n'
            ' <h2>The sample</h2>\n <p>%s</p>\n'
            ' <h2>How to order</h2>\n <ol class="steps steps-4">\n'
            '  <li><b>Send the request</b>Online form, or a photo of the doctor’s request form on WhatsApp.</li>\n'
            '  <li><b>We confirm</b>Test, price and turnaround in writing, before any sample is taken.</li>\n'
            '  <li><b>We collect</b>From the hospital, a collection point, or at home.</li>\n'
            '  <li><b>Report and track</b>Follow every step online; the report arrives by WhatsApp or email.</li>\n </ol>\n'
            ' <h2>Questions</h2>\n%s\n'
            '%s%s'
            ' <p class="small muted" style="margin-top:30px">This page gives general information about the test, not medical advice. Decisions about testing and treatment are made with your doctor. '
            'Some tests are named after products that are trademarks of their owners; naming them does not imply endorsement.</p>\n'
            '</div></section>\n') % (
            "".join(' · <a href="../cancer/%s.html">%s</a>' % (hid, E(ht.split(":")[0])) for hid, ht in hubs[:2]),
            E(t["cat"]), E(name), E(t["purpose"]), E(cancer), E(t["id"]), E(name), E(sh),
            E(t["genes"]), E(t["method"]), E(t["sample"]), E(cancer), E(t["purpose"]), price_row(t),
            E(sample_text(t["sample"])),
            "\n".join(' <details class="faq"><summary>%s</summary><p>%s</p></details>' % (E(q), E(a)) for q, a in faq),
            (' <h2>Related tests</h2>\n <ul class="link-list">%s</ul>\n' % "".join('<li><a href="../%s">%s</a></li>' % (x["_url"], E(x["name"])) for x in related)) if related else "",
            (' <h2>By cancer type</h2>\n <ul class="link-list">%s</ul>\n' % "".join('<li><a href="../cancer/%s.html">%s tests</a></li>' % (hid, E(ht)) for hid, ht in hubs)) if hubs else "")
        changed += wr(t["_url"], page("../", "en-IN", title, desc, canon, body, ld(graph), hreflang=alt))

    # ---- 3. cancer-type pages ----
    for hid, htitle, rx, cats, guide in HUBS:
        items = hub_tests[hid]
        canon = "%s/cancer/%s.html" % (SITE, hid)
        groups = {}
        for t in items:
            groups.setdefault(t["cat"], []).append(t)
        lists = "".join('<h2>%s</h2>\n<ul class="link-list">%s</ul>\n' % (E(cat), "".join(
            '<li><a href="../%s">%s</a><span class="muted small"> · %s · %s</span></li>' % (t["_url"], E(t["name"]), E(t["sample"]), E(t["purpose"])) for t in ts))
            for cat, ts in groups.items())
        graph = {"@context": "https://schema.org", "@type": "CollectionPage", "name": "%s tests" % htitle, "url": canon,
                 "hasPart": [{"@type": "MedicalTest", "name": t["name"], "url": "%s/%s" % (SITE, t["_url"])} for t in items]}
        body = ('<section class="hero" style="padding-bottom:18px"><div class="wrap narrow">\n'
                ' <nav class="crumbs small" aria-label="Breadcrumb"><a href="../tests.html">All tests</a></nav>\n'
                ' <div class="eyebrow">Tests by cancer type</div>\n <h1>%s tests</h1>\n'
                ' <p class="lead">%d tests on the Pôlche menu are used in %s, with the sample each one needs. Your doctor decides which tests are needed. Order online or on WhatsApp, and check your PIN code on our <a href="../collection.html">collection page</a>.</p>\n'
                ' <div class="actions"><a class="btn gold" href="../order.html">Order a test</a><a class="btn ghost" data-wa="Hello Pôlche, I have a question about %s tests." href="../whatsapp.html">Ask on WhatsApp</a></div>\n'
                '</div></section>\n<section style="padding-top:8px"><div class="wrap narrow">\n%s%s'
                ' <p class="small muted" style="margin-top:30px">General information, not medical advice. Decisions about testing and treatment are made with your doctor.</p>\n'
                '</div></section>\n') % (
            E(htitle), len(items), E(htitle.split(":")[0].lower()), E(htitle.split(":")[0].lower()), lists,
            (' <p class="notice small" style="margin-top:24px">For doctors: see which biomarkers international guidelines recommend in our <a href="../biomarkers.html#c=%s">biomarker guide</a>.</p>\n' % guide) if guide else "")
        changed += wr("cancer/%s.html" % hid, page("../", "en-IN", "%s tests in Tamil Nadu · Pôlche Oncology" % htitle.split(":")[0],
                                               "%d %s tests with sample requirements. Order online or on WhatsApp; price and turnaround confirmed in writing." % (len(items), htitle.split(":")[0].lower()),
                                               canon, body, ld(graph)))

    # ---- 5. Tamil drafts ----
    by_id = {t["id"]: t for t in tests}
    for tid in ta_ids:
        t = by_id[tid]
        sam = t["sample"]
        for en, ta in TA_SAMPLE:
            if en in t["sample"]:
                sam = ta + " (" + t["sample"] + ")"; break
        en_url = "%s/%s" % (SITE, t["_url"])
        canon = "%s/ta/%s" % (SITE, t["_url"])
        body = ('<section class="hero" style="padding-bottom:18px"><div class="wrap narrow">\n'
                '%s <div class="eyebrow">Pôlche Oncology · தமிழ்நாடு</div>\n <h1 class="test-h1">%s பரிசோதனை</h1>\n'
                ' <p class="lead">நோக்கம்: %s. பயன்படும் புற்றுநோய்கள்: %s.</p>\n'
                ' <div class="actions"><a class="btn gold" href="../../order.html" data-order-test="%s" data-name="%s">இந்தப் பரிசோதனையை ஆர்டர் செய்ய</a>'
                '<a class="btn ghost" data-wa="வணக்கம் Pôlche, %s பரிசோதனை பற்றி ஒரு கேள்வி." href="../../whatsapp.html">WhatsApp-இல் கேளுங்கள்</a>'
                '<a class="btn ghost" href="../../%s" hreflang="en">English</a></div>\n'
                ' <p class="small muted">ஆர்டர் படிவம் தற்போது ஆங்கிலத்தில் உள்ளது.</p>\n</div></section>\n'
                '<section style="padding-top:8px"><div class="wrap narrow">\n <dl class="facts">\n'
                '  <dt>குறிப்பான்கள்</dt><dd>%s</dd>\n  <dt>முறை</dt><dd>%s</dd>\n  <dt>தேவையான மாதிரி</dt><dd>%s</dd>\n'
                '  <dt>விலை</dt><dd>மாதிரி எடுப்பதற்கு முன் எழுத்துமூலம் உறுதிப்படுத்தப்படும்</dd>\n'
                '  <dt>முடிவு கிடைக்கும் காலம்</dt><dd>விலையுடன் சேர்த்து எழுத்துமூலம் உறுதிப்படுத்தப்படும்</dd>\n'
                '  <dt>அறிக்கை</dt><dd>பங்குதார ஆய்வகத்தின் நோயியல் நிபுணர் கையொப்பமிட்ட அறிக்கை, WhatsApp அல்லது மின்னஞ்சல் மூலம் உங்களுக்கும் உங்கள் மருத்துவருக்கும் அனுப்பப்படும்</dd>\n </dl>\n'
                ' <h2>யார் இந்தப் பரிசோதனையைப் பரிந்துரைப்பார்கள்</h2>\n'
                ' <p>இந்தப் பரிசோதனையை மருத்துவர் (பொதுவாக புற்றுநோய் நிபுணர், இரத்தவியல் நிபுணர் அல்லது நோயியல் நிபுணர்) பரிந்துரைப்பார். உங்கள் மருத்துவர் இதைக் கேட்டிருந்தால், Pôlche-இல் இணையதளம் அல்லது WhatsApp மூலம் ஆர்டர் செய்யலாம். மாதிரி சேகரிப்பு வசதியை அறிய, சேகரிப்புப் பக்கத்தில் உங்கள் PIN குறியீட்டைச் சரிபாருங்கள்.</p>\n'
                ' <h2>எப்படி ஆர்டர் செய்வது</h2>\n <ol class="steps steps-4">\n'
                '  <li><b>கோரிக்கையை அனுப்புங்கள்</b>இணையப் படிவம், அல்லது மருத்துவரின் கோரிக்கைப் படிவத்தின் புகைப்படத்தை WhatsApp-இல் அனுப்புங்கள்.</li>\n'
                '  <li><b>நாங்கள் உறுதிப்படுத்துகிறோம்</b>பரிசோதனை, விலை, முடிவு கிடைக்கும் காலம்: மாதிரி எடுப்பதற்கு முன் எழுத்துமூலம்.</li>\n'
                '  <li><b>மாதிரி சேகரிப்பு</b>மருத்துவமனையிலிருந்து, சேகரிப்பு மையத்தில் அல்லது வீட்டில்.</li>\n'
                '  <li><b>அறிக்கை</b>ஒவ்வொரு படியையும் இணையத்தில் கண்காணிக்கலாம்; அறிக்கை WhatsApp அல்லது மின்னஞ்சலில் வரும்.</li>\n </ol>\n'
                ' <p class="small muted" style="margin-top:30px">இது பொதுத் தகவல் மட்டுமே; மருத்துவ ஆலோசனை அல்ல. பரிசோதனை மற்றும் சிகிச்சை பற்றிய முடிவுகளை உங்கள் மருத்துவருடன் எடுங்கள்.</p>\n'
                '</div></section>\n') % (
            "" if TAMIL_REVIEWED else ' <p class="notice warn small"><b>வரைவு (Draft).</b> தமிழ் பேசுபவரும் மருத்துவரும் சரிபார்க்கும் வரை இந்தப் பக்கம் தேடுபொறிகளில் காட்டப்படாது. ஆங்கிலப் பக்கமே அதிகாரப்பூர்வமானது.</p>\n',
            E(short(t["name"])), E(t["purpose"]), E(t["cancer"]), E(t["id"]), E(t["name"]), E(short(t["name"])), t["_url"],
            E(t["genes"]), E(t["method"]), E(sam))
        alt = [("en-IN", en_url), ("ta-IN", canon), ("x-default", en_url)] if TAMIL_REVIEWED else None
        changed += wr("ta/" + t["_url"], page("../../", "ta-IN", "%s பரிசோதனை — தமிழ்நாடு · Pôlche Oncology" % short(t["name"]),
                                             "%s பரிசோதனை: மாதிரி, முறை, ஆர்டர் செய்யும் வழி. விலையும் முடிவு காலமும் எழுத்துமூலம் உறுதிப்படுத்தப்படும்." % short(t["name"]),
                                             canon, body, noindex=not TAMIL_REVIEWED, hreflang=alt))

    # ---- test menu: links from each test, and a plain A-Z list search engines can follow ----
    changed += wr("data/test-pages.js", "/* Built by scripts/build_seo.py: test id -> its page. Do not edit by hand. */\nvar POLCHE_TEST_PAGES = " +
                  json.dumps({t["id"]: t["_url"] for t in tests}, separators=(",", ":")) + ";\n")
    s = rd("tests.html")
    az = ('<!-- SEO:AZ:START -->\n<section style="padding-top:0"><div class="wrap">\n <h2 class="az-title">Tests by cancer type</h2>\n <ul class="hub-links">%s</ul>\n'
          ' <details class="az"><summary>All %d tests, A to Z</summary>\n <ul class="link-list az-list">%s</ul>\n </details>\n</div></section>\n<!-- SEO:AZ:END -->\n') % (
        "".join('<li><a href="cancer/%s.html">%s</a></li>' % (hid, E(ht.split(":")[0])) for hid, ht, *_ in HUBS),
        len(tests), "".join('<li><a href="%s">%s</a></li>' % (t["_url"], E(t["name"])) for t in sorted(tests, key=lambda x: x["name"].lower())))
    s2 = re.sub(r"<!-- SEO:AZ:START -->.*?<!-- SEO:AZ:END -->\n", "", s, flags=re.S)
    s2 = s2.replace("</main>", az + "</main>", 1)
    if '<script src="data/test-pages.js"></script>' not in s2:
        s2 = s2.replace('<script src="data/tests.js"></script>', '<script src="data/tests.js"></script><script src="data/test-pages.js"></script>', 1)
    if s2 != s:
        changed += wr("tests.html", s2)

    # ---- canonical links and structured data in the existing pages ----
    org = {"@context": "https://schema.org", "@type": "DiagnosticLab", "@id": SITE + "/#org", "name": ORG["name"],
           "legalName": ORG["legalName"], "url": SITE + "/", "logo": SITE + "/images/icon-512.png", "email": ORG["email"],
           "identifier": {"@type": "PropertyValue", "propertyID": "CIN", "value": ORG["cin"]},
           "address": {"@type": "PostalAddress", "streetAddress": ORG["street"], "addressLocality": ORG["city"],
                       "addressRegion": ORG["region"], "postalCode": ORG["postcode"], "addressCountry": ORG["country"]},
           "areaServed": {"@type": "State", "name": "Tamil Nadu"}, "medicalSpecialty": "Oncologic",
           "availableService": {"@type": "MedicalTest", "name": "Cancer molecular, genomic and pathology tests", "url": SITE + "/tests.html"}}
    for fn in sorted(os.listdir(ROOT)):
        if not fn.endswith(".html") or fn in SKIP_PAGES:
            continue
        s = rd(fn)
        path = "" if fn == "index.html" else fn
        block = '<!-- SEO:START -->\n<link rel="canonical" href="%s/%s">\n<meta property="og:url" content="%s/%s">\n' % (SITE, path, SHARE, path)
        # link previews (WhatsApp, LinkedIn, email): absolute image and the site name
        s = re.sub(r'<meta property="og:image" content="[^"]*">\n?', "", s)
        if 'property="og:title"' not in re.sub(r"<!-- SEO:START -->.*?<!-- SEO:END -->\n", "", s, flags=re.S):
            tm = re.search(r"<title>(.*?)</title>", s, re.S); dm = re.search(r'<meta name="description" content="([^"]*)"', s)
            if tm: block += '<meta property="og:title" content="%s">\n' % tm.group(1).strip()
            if dm: block += '<meta property="og:description" content="%s">\n' % dm.group(1)
        block += ('<meta property="og:type" content="website">\n<meta property="og:site_name" content="Pôlche">\n'
                  '<meta property="og:image" content="%s/images/icon-512.png">\n<meta property="og:image:width" content="512">\n'
                  '<meta property="og:image:height" content="512">\n<meta property="og:image:alt" content="Pôlche logo">\n') % SHARE
        if fn == "index.html":
            if GOOGLE_VERIFY: block += '<meta name="google-site-verification" content="%s">\n' % E(GOOGLE_VERIFY)
            if BING_VERIFY: block += '<meta name="msvalidate.01" content="%s">\n' % E(BING_VERIFY)
        if fn in ("index.html", "oncology.html", "contact.html", "facts.html", "doctors.html"):
            block += ld(org) + "\n"
        if fn in NOINDEX_PAGES and 'name="robots"' not in s:
            block += '<meta name="robots" content="noindex, nofollow">\n'
        block += "<!-- SEO:END -->\n"
        s2 = re.sub(r"<!-- SEO:START -->.*?<!-- SEO:END -->\n", "", s, flags=re.S)
        s2 = s2.replace("</head>", block + "</head>", 1)
        if s2 != s:
            changed += wr(fn, s2)

    # ---- sitemap, launch robots, llms.txt ----
    urls = [(SITE + "/" + ("" if p == "index.html" else p), "0.9" if p in ("index.html", "tests.html", "oncology.html", "doctors.html") else "0.6")
            for p in SITEMAP_PAGES if os.path.exists(os.path.join(ROOT, p))]
    urls += [("%s/cancer/%s.html" % (SITE, hid), "0.8") for hid, *_ in HUBS]
    urls += [("%s/%s" % (SITE, t["_url"]), "0.7") for t in tests]
    if TAMIL_REVIEWED:
        urls += [("%s/ta/%s" % (SITE, by_id[i]["_url"]), "0.6") for i in ta_ids]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
        "  <url><loc>%s</loc><lastmod>%s</lastmod><priority>%s</priority></url>\n" % (E(u), today, p) for u, p in urls) + "</urlset>\n"
    old = os.path.exists(os.path.join(ROOT, "sitemap.xml")) and rd("sitemap.xml")
    if not old or re.sub(r"<lastmod>[^<]*</lastmod>", "", old) != re.sub(r"<lastmod>[^<]*</lastmod>", "", sm):
        changed += wr("sitemap.xml", sm)
    changed += wr("robots-launch.txt", "# LAUNCH DAY: replace robots.txt with this file (see the launch checklist).\n"
                  "User-agent: *\nAllow: /\nDisallow: /stats.html\nDisallow: /rate.html\n\nSitemap: %s/sitemap.xml\n" % SITE)
    changed += wr("llms.txt", "# Pôlche Oncology\n\n> Cancer molecular, genomic and pathology tests for patients and hospitals in Tamil Nadu, India. "
                  "Based in Madurai. Tests are performed by accredited partner laboratories in India and reports are signed by a pathologist. "
                  "Order online or on WhatsApp; the price and turnaround are confirmed in writing before the sample is taken.\n\n"
                  "## Key pages\n- [Find a molecular test](%s/tests.html): %d tests, searchable by gene, cancer or sample\n"
                  "- [Facts about Pôlche Oncology](%s/facts.html)\n- [For doctors and hospitals](%s/doctors.html)\n"
                  "- [Order a test](%s/order.html)\n- [Order on WhatsApp](%s/whatsapp.html)\n- [Collection points](%s/collection.html)\n\n"
                  "## Tests by cancer type\n%s\n" % (SITE, len(tests), SITE, SITE, SITE, SITE, SITE,
                  "\n".join("- [%s](%s/cancer/%s.html)" % (ht.split(":")[0], SITE, hid) for hid, ht, *_ in HUBS)))
    if CHECK:
        if STALE:
            print("OUT OF DATE (%d files). Run: python3 scripts/build_seo.py" % len(STALE))
            for f in STALE[:20]: print("  " + f)
            sys.exit(1)
        print("generated pages are up to date"); return
    print("tests: %d pages · cancer pages: %d · Tamil drafts: %d (%s) · sitemap: %d addresses · files changed: %d" % (
        len(tests), len(HUBS), len(ta_ids), "reviewed, listed" if TAMIL_REVIEWED else "noindex, not listed", len(urls), changed))
    print("Tamil draft tests:", ", ".join("%s %s" % (i, short(by_id[i]["name"])) for i in ta_ids))


if __name__ == "__main__":
    main()
