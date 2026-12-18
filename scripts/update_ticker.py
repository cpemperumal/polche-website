#!/usr/bin/env python3
"""Pôlche Partner Brief: add new official headlines to data/ticker.json.

Runs once a day in GitHub Actions (.github/workflows/update-ticker.yml). Free: Python standard
library only, no API keys, no AI calls, no paid services.

Rules that keep the file safe:
  * Items you add by hand (no "auto" field) are never changed or removed.
  * New items are added only from the official sources listed in SOURCES, only when their
    link stays on that source's own domain, and only when the headline matches the keywords.
  * A source that is down or has changed its layout is skipped; the others still run.
  * Automatic items are kept for KEEP_DAYS days, at most MAX_AUTO_PER_TRACK per track.
  * The file is written only if something changed, and only after it has been checked.

Run locally:  python3 scripts/update_ticker.py --dry-run
"""
import argparse
import datetime as dt
import html
import json
import os
import re
import sys
import tempfile
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TICKER = os.path.join(ROOT, "data", "ticker.json")
KEEP_DAYS = 120
MAX_AUTO_PER_TRACK = 12
MAX_NEW_PER_SOURCE = 4
MAX_BYTES = 3_000_000
UA = "PolchePartnerBrief/1.0 (+https://cpemperumal.github.io/polche-website/brief.html)"

ONCO = r"cancer|oncolog|tumou?r|carcinom|lymphom|leuk|myelom|sarcom|melanom|glioma|neoplas|metasta|nsclc|her2|egfr|alk|ros1|braf|kras|brca|esr1|msi|biomarker|companion diagnostic"
INDIA = r"startup|start-up|dpiit|deep ?tech|diagnost|genom|molecular|precision|cancer|oncolog|biotech|birac|icmr|medtech|medical device|biomedical|innovation"

SOURCES = [
    # ---------- Track A: global oncology ----------
    {"track": "global", "source": "FDA", "kind": "html",
     "url": "https://www.fda.gov/drugs/resources-information-approved-drugs/oncology-cancerhematologic-malignancies-approval-notifications",
     "domains": ["fda.gov"], "must": r"^FDA (approves|grants|expands|converts)", "link_must": r"/drugs/"},
    {"track": "global", "source": "EMA", "kind": "rss",
     "url": "https://www.ema.europa.eu/en/news.xml",
     "domains": ["ema.europa.eu"], "must": ONCO + r"|CHMP|meeting highlights"},
    {"track": "global", "source": "TGA", "kind": "html",
     "url": "https://www.tga.gov.au/news/whats-new",
     "domains": ["tga.gov.au"], "must": ONCO, "link_must": r"/resources/(auspmd|prescription-medicines)"},
    {"track": "global", "source": "ASCO Guideline", "kind": "html",
     "url": "https://society.asco.org/practice-patients/guidelines",
     "domains": ["asco.org", "ascopubs.org"], "must": r"guideline", "link_must": r"(ascopubs\.org/doi|/guidelines/)"},
    # ---------- Track B: India molecular diagnostics and startup policy ----------
    {"track": "india", "source": "PIB", "kind": "rss",
     "url": "https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3",
     "domains": ["pib.gov.in"], "must": r"startup|start-up|dpiit|icmr|diagnost|genom|molecular|precision medicine|cancer|biotech|birac|medtech|deep ?tech"},
    {"track": "india", "source": "ICMR", "kind": "html",
     "url": "https://www.icmr.gov.in/whats-new",
     "domains": ["icmr.gov.in"], "must": r"diagnost|molecular|genom|cancer|oncolog|call for|expression of interest|technology transfer|startup|innovation"},
    {"track": "india", "source": "Startup India", "kind": "html",
     "url": "https://www.startupindia.gov.in/content/sih/en/whats-new.html",
     "domains": ["startupindia.gov.in"], "must": INDIA},
    {"track": "india", "source": "StartupTN", "kind": "html",
     "url": "https://startuptn.in/",
     "domains": ["startuptn.in", "tanfund.in"], "must": r"tanseed|grant|fund|scheme|call|challenge|policy|incubat|application|madurai|health|medtech|deep ?tech"},
]

MONTHS = {m: i for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}


def log(*a):
    print(*a, file=sys.stderr)


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html,application/xhtml+xml,application/rss+xml,application/xml;q=0.9,*/*;q=0.5"})
    with urllib.request.urlopen(req, timeout=25) as r:
        data = r.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ValueError("response too large")
    return data.decode("utf-8", "replace")


def clean(text, limit=190):
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = html.unescape(text)
    text = re.sub(r"\s+", " ", text).strip(" -–|·\u00a0")
    if len(text) > limit:
        text = text[:limit].rsplit(" ", 1)[0].rstrip(",;:") + "…"
    return text


def allowed(link, domains):
    try:
        u = urllib.parse.urlparse(link)
    except ValueError:
        return False
    host = (u.hostname or "").lower()
    return u.scheme == "https" and any(host == d or host.endswith("." + d) for d in domains)


def find_date(text):
    """Return YYYY-MM-DD from the first date found in text, or None."""
    t = text or ""
    m = re.search(r"\b(20\d\d)-(\d\d)-(\d\d)\b", t)
    if m:
        return "%s-%s-%s" % m.groups()
    m = re.search(r"\b(\d{1,2})/(\d{1,2})/(20\d\d)\b", t)            # FDA style: 12/10/2026 (month first)
    if m:
        mo, d, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if 1 <= mo <= 12 and 1 <= d <= 31:
            return "%04d-%02d-%02d" % (y, mo, d)
    m = re.search(r"\b([A-Z][a-z]{2,8})\.? (\d{1,2}),? (20\d\d)\b", t)  # December 10, 2026
    if m and m.group(1)[:3].lower() in MONTHS:
        return "%s-%02d-%02d" % (m.group(3), MONTHS[m.group(1)[:3].lower()], int(m.group(2)))
    m = re.search(r"\b(\d{1,2})(?:st|nd|rd|th)? ([A-Z][a-z]{2,8})\.?,? (20\d\d)\b", t, re.I)  # 10 December 2026
    if m and m.group(2)[:3].lower() in MONTHS:
        return "%s-%02d-%02d" % (m.group(3), MONTHS[m.group(2)[:3].lower()], int(m.group(1)))
    return None


def rss_date(s):
    if not s:
        return None
    try:
        from email.utils import parsedate_to_datetime
        return parsedate_to_datetime(s).date().isoformat()
    except (TypeError, ValueError, IndexError):
        return find_date(s)


def parse_rss(body):
    root = ET.fromstring(body.encode("utf-8"))
    out = []
    for it in root.iter():
        tag = it.tag.split("}")[-1]
        if tag not in ("item", "entry"):
            continue
        get = lambda name: next((c for c in it if c.tag.split("}")[-1] == name), None)
        title = get("title")
        link = get("link")
        href = (link.get("href") if link is not None and link.get("href") else (link.text if link is not None else "")) or ""
        date = None
        for n in ("pubDate", "published", "updated", "date"):
            e = get(n)
            if e is not None and e.text:
                date = rss_date(e.text.strip())
                if date:
                    break
        out.append({"title": clean(title.text if title is not None else ""), "url": href.strip(), "date": date})
    return out


def parse_html(body, base):
    out = []
    for m in re.finditer(r'<a\b[^>]*?href\s*=\s*["\']([^"\'#][^"\']*)["\'][^>]*>(.*?)</a>', body, re.I | re.S):
        href, inner = m.group(1), m.group(2)
        title = clean(inner)
        if len(title) < 25:            # navigation links, buttons, "Read more"
            continue
        # The item's own date sits after its link and before the next link (as on the FDA table);
        # fall back to text just before the link (as on lists that print the date first).
        nxt = re.compile(r"<a\b", re.I).search(body, m.end())
        after = clean(body[m.end(): min(nxt.start() if nxt else len(body), m.end() + 800)], 2000)
        before = clean(body[max(0, m.start() - 200): m.start()], 2000)
        date = find_date(after) or find_date(before)
        out.append({"title": title, "url": urllib.parse.urljoin(base, html.unescape(href)), "date": date})
    return out


def norm(s):
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def collect(src, today):
    body = fetch(src["url"])
    rows = parse_rss(body) if src["kind"] == "rss" else parse_html(body, src["url"])
    must = re.compile(src["must"], re.I)
    link_must = re.compile(src["link_must"], re.I) if src.get("link_must") else None
    seen, keep = set(), []
    for r in rows:
        if not r["title"] or not allowed(r["url"], src["domains"]) or not must.search(r["title"]):
            continue
        if link_must and not link_must.search(r["url"]):
            continue
        key = r["url"].split("#")[0]
        if key in seen:
            continue
        seen.add(key)
        date = r["date"] or today          # no date on the page: use the day we first saw it
        if date > today:
            date = today
        keep.append({"date": date, "track": src["track"], "source": src["source"], "title": r["title"], "url": key, "auto": True})
    keep.sort(key=lambda x: x["date"], reverse=True)
    return keep[:MAX_NEW_PER_SOURCE]


def valid(item):
    return (isinstance(item, dict) and item.get("track") in ("global", "india") and
            re.fullmatch(r"20\d\d-\d\d(-\d\d)?", str(item.get("date", ""))) and
            str(item.get("url", "")).startswith("https://") and item.get("title") and item.get("id"))


def make_id(item):
    slug = re.sub(r"[^a-z0-9]+", "-", norm(item["title"]))[:48].strip("-")
    return "%s-%s-%s-%s" % ("g" if item["track"] == "global" else "i", item["date"], norm(item["source"]).split(" ")[0], slug)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true", help="show what would change, write nothing")
    args = ap.parse_args()

    today = dt.date.today().isoformat()
    with open(TICKER, encoding="utf-8") as f:
        data = json.load(f)
    items = data.get("items", [])
    manual = [i for i in items if not i.get("auto")]
    auto = [i for i in items if i.get("auto")]

    known_urls = {i["url"].split("#")[0] for i in items}
    known_titles = {norm(i["title"]) for i in items}
    # A headline you added by hand already covers that source's news for that day.
    manual_days = {(norm(i["source"]).split(" ")[0], i["date"]) for i in manual}
    added, failed = [], []
    for src in SOURCES:
        try:
            found = collect(src, today)
        except Exception as e:  # one broken source never stops the others
            failed.append("%s (%s)" % (src["source"], type(e).__name__))
            log("skip", src["source"], "-", e)
            continue
        for it in found:
            # Index pages (such as the FDA list) share one URL; their titles tell the items apart.
            if norm(it["title"]) in known_titles or (it["url"] in known_urls and it["url"] != src["url"]):
                continue
            if (norm(it["source"]).split(" ")[0], it["date"]) in manual_days:
                continue
            it["id"] = make_id(it)
            added.append(it)
            known_urls.add(it["url"])
            known_titles.add(norm(it["title"]))
        log("ok", src["source"], len(found), "matched")

    cutoff = (dt.date.today() - dt.timedelta(days=KEEP_DAYS)).isoformat()
    auto = [i for i in auto + added if i["date"] >= cutoff and valid(i)]
    trimmed = []
    for track in ("global", "india"):
        t = sorted([i for i in auto if i["track"] == track], key=lambda x: x["date"], reverse=True)
        trimmed += t[:MAX_AUTO_PER_TRACK]

    new_items = manual + sorted(trimmed, key=lambda x: (x["track"], x["date"]), reverse=True)
    ids = [i.get("id") for i in new_items]
    if len(ids) != len(set(ids)):
        sys.exit("duplicate ids; nothing written")
    if not all(valid(i) for i in trimmed):
        sys.exit("invalid automatic item; nothing written")

    changed = new_items != items
    log("added", len(added), "| failed sources:", ", ".join(failed) or "none", "| changed:", changed)
    for a in added:
        log("  +", a["track"], a["date"], a["source"], "-", a["title"])
    if args.dry_run or not changed:
        return 0

    data["items"] = new_items
    data["updated"] = today
    text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    json.loads(text)                                   # never write a file that does not parse
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(TICKER), suffix=".json")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(tmp, TICKER)
    return 0


if __name__ == "__main__":
    sys.exit(main())
