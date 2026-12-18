#!/usr/bin/env python3
"""Pôlche Website Guardian: the automatic checks run on every change to the website.

    python3 scripts/site_guard.py                          run every check (exit code 1 = do not publish)
    python3 scripts/site_guard.py --accept-contract "why"  record a deliberate, approved change to the
                                                           database / LIMS connections (see section 5)

It runs on your computer, in GitHub Actions on every push (.github/workflows/site-guard.yml), and is
used by the website-guardian agent. Standard library only; uses node for JavaScript syntax if present.
The rules it enforces are in scripts/guard-rules.json. New rules are proposed in the Pôlche learning log
and added only after Leadership approves them.

Checks
  1. Links and files: every internal link, script, style and image exists
  2. Code: JavaScript has no syntax errors; data files are valid JSON
  3. Generated pages: test, cancer and sitemap pages match data/tests.js
  4. Legal wording: no superlatives, outcome promises, offers, testimonials or accreditation claims
  5. Database and LIMS connections: tables, columns, functions, storage and consent versions unchanged
     (and, where the backend folder is present, every one of them exists in the database schema)
  6. Secrets and personal data: no keys, no patient details, no phone numbers on pages
  7. Required legal elements: company line, disclaimer, grievance contact, noindex where needed
  8. Launch state: when the site is live, the database is connected and search engines are allowed
"""
import base64
import datetime as dt
import glob
import html as H
import io
import json
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RULES = os.path.join(ROOT, "scripts", "guard-rules.json")
CONTRACT = os.path.join(ROOT, "scripts", "site-contract.json")
BACKEND_SCHEMA = os.path.join(ROOT, "backend", "supabase_schema.sql")   # present in the working copy only
LIMS_SCHEMAS = glob.glob(os.path.join(os.path.dirname(ROOT), "Pôlche LIMS", "database", "*.sql"))  # the LIMS shares the database

FAIL, WARN, OK = [], [], []


def rd(p):
    return io.open(p, encoding="utf-8", errors="replace").read()


def rel(p):
    return os.path.relpath(p, ROOT)


def html_files():
    out = []
    for p in glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True):
        r = rel(p)
        if r.startswith(("backend", "scripts", "node_modules", ".")) or "/." in r:
            continue
        out.append(p)
    return sorted(out)


def visible_text(src):
    src = re.sub(r"<script\b.*?</script>|<style\b.*?</style>|<!--.*?-->", " ", src, flags=re.S | re.I)
    src = re.sub(r"<[^>]+\bdata-research\b[^>]*>.*?</(p|li|div|span|section)>", " ", src, flags=re.S)  # hidden while research is off
    return re.sub(r"\s+", " ", H.unescape(re.sub(r"<[^>]+>", " ", src)))


def config():
    s = rd(os.path.join(ROOT, "js", "config.js"))
    get = lambda k: (re.search(r"\b%s\s*:\s*(\"[^\"]*\"|true|false)" % k, s) or [None, None])[1]
    return s, get


# ---------------- 1. links and files ----------------
def check_links():
    missing = []
    for p in html_files():
        s = rd(p)
        for attr, url in re.findall(r'\b(href|src)="([^"]+)"', s):
            if url.startswith(("http:", "https:", "mailto:", "tel:", "#", "data:", "javascript:", "whatsapp:")) or "{" in url:
                continue
            path = url.split("#")[0].split("?")[0]
            if not path or path.endswith("/"):
                continue
            if not os.path.exists(os.path.normpath(os.path.join(os.path.dirname(p), path))):
                missing.append("%s → %s" % (rel(p), url))
    (FAIL if missing else OK).append(("Links and files", "%d broken: %s" % (len(missing), "; ".join(missing[:8])) if missing else "all internal links, scripts, styles and images exist"))


# ---------------- 2. code ----------------
def check_code():
    node = shutil.which("node")
    bad = []
    js = [p for p in glob.glob(os.path.join(ROOT, "js", "*.js")) + glob.glob(os.path.join(ROOT, "data", "*.js")) + glob.glob(os.path.join(ROOT, "vendor", "*.js"))]
    if node:
        for p in js:
            r = subprocess.run([node, "--check", p], capture_output=True, text=True)
            if r.returncode:
                bad.append("%s: %s" % (rel(p), (r.stderr.strip().splitlines() or ["syntax error"])[-1][:120]))
    for p in glob.glob(os.path.join(ROOT, "data", "*.json")) + glob.glob(os.path.join(ROOT, "scripts", "*.json")):
        try:
            json.loads(rd(p))
        except ValueError as e:
            bad.append("%s: %s" % (rel(p), e))
    if bad:
        FAIL.append(("Code", "; ".join(bad[:6])))
    else:
        OK.append(("Code", "JavaScript and data files are valid" + ("" if node else " (JavaScript syntax not checked: node not installed)")))


# ---------------- 3. generated pages ----------------
def check_generated():
    b = os.path.join(ROOT, "scripts", "build_seo.py")
    if not os.path.exists(b):
        WARN.append(("Generated pages", "scripts/build_seo.py not found")); return
    r = subprocess.run([sys.executable, b, "--check"], capture_output=True, text=True)
    if r.returncode:
        FAIL.append(("Generated pages", (r.stdout + r.stderr).strip().replace("\n", " ")[:400]))
    else:
        OK.append(("Generated pages", "test pages, cancer pages and sitemap match data/tests.js"))


# ---------------- 4. legal wording ----------------
def check_wording(rules):
    hits = []
    for p in html_files():
        t = visible_text(rd(p))
        for rule in rules["banned_phrases"]:
            for m in re.finditer(rule["pattern"], t, re.I):
                ctx = t[max(0, m.start() - 80): m.end() + 80]
                if any(re.search(a, ctx, re.I) for a in rule.get("allow_if_context", [])):
                    continue
                hits.append("%s: “…%s…” (%s)" % (rel(p), ctx.strip()[:150], rule["why"]))
    (FAIL if hits else OK).append(("Legal wording", "%d problems: %s" % (len(hits), " | ".join(hits[:8])) if hits else "no superlatives, promises, offers, testimonials or accreditation claims"))


# ---------------- 5. database and LIMS connections ----------------
def snapshot():
    app = rd(os.path.join(ROOT, "js", "app.js"))
    js_all = {rel(p): rd(p) for p in glob.glob(os.path.join(ROOT, "js", "*.js"))}
    html_all = "".join(rd(p) for p in html_files())
    cols = {}
    m = re.search(r"\n(\s*)test_orders:\s*\[", app)
    if m:
        block = app[m.start(): app.index("};", m.start())]
        for t, c in re.findall(r"(\w+):\s*\[([^\]]*)\]", block):
            cols[t] = sorted(re.findall(r'"([a-z_0-9]+)"', c))
    joined = "\n".join(js_all.values())
    snap = {
        "form_tables": sorted(set(re.findall(r'data-table="([a-z_]+)"', html_all))),
        "column_allow_lists": cols,
        "rpc_functions": sorted(set(re.findall(r'rpc\(\s*"([a-z_]+)"', joined))),
        "beacon_tables": sorted(set(re.findall(r'beacon\(\s*"([a-z_]+)"', joined))),
        "server_functions": sorted(set(re.findall(r"functions/v1/([a-z0-9_-]+)", joined))),
        "storage_buckets": sorted(set(re.findall(r"storage/v1/object/([a-z0-9_-]+)/", joined))),
        "consent_versions": sorted(set(re.findall(r'"(20\d\d-\d\d-v\d+)"', joined))),
        "config_keys": sorted(set(re.findall(r"^\s{2}([A-Za-z]+)\s*:", rd(os.path.join(ROOT, "js", "config.js")), re.M))),
    }
    ow = js_all.get(os.path.join("js", "order-wizard.js"), "")
    m = re.search(r'\["who", "notes",.*?\]\s*\.forEach', ow, re.S)
    snap["order_fields"] = sorted(set(re.findall(r'"([a-z_]+)"', m.group(0)))) if m else []
    return snap


def check_contract(accept_reason=None):
    snap = snapshot()
    stored = json.loads(rd(CONTRACT)) if os.path.exists(CONTRACT) else None
    if accept_reason is not None or stored is None:
        hist = (stored or {}).get("history", [])
        hist.append({"date": dt.date.today().isoformat(), "reason": accept_reason or "first snapshot"})
        io.open(CONTRACT, "w", encoding="utf-8").write(json.dumps({"_note": "The website's connections to the database, LIMS and payments. "
            "Changed only with --accept-contract after the matching backend change is made and Leadership approves.",
            "contract": snap, "history": hist}, indent=2, ensure_ascii=False) + "\n")
        OK.append(("Database and LIMS connections", "snapshot recorded (%s)" % (accept_reason or "first snapshot")))
        return
    old = stored["contract"]
    diffs = []
    for k in sorted(set(old) | set(snap)):
        a, b = old.get(k), snap.get(k)
        if a == b:
            continue
        if isinstance(a, dict) or isinstance(b, dict):
            a, b = a or {}, b or {}
            for t in sorted(set(a) | set(b)):
                if a.get(t) != b.get(t):
                    rem = sorted(set(a.get(t, [])) - set(b.get(t, []))); add = sorted(set(b.get(t, [])) - set(a.get(t, [])))
                    diffs.append("%s.%s%s%s" % (k, t, " removed " + ",".join(rem) if rem else "", " added " + ",".join(add) if add else ""))
        else:
            rem = sorted(set(a or []) - set(b or [])); add = sorted(set(b or []) - set(a or []))
            diffs.append("%s%s%s" % (k, " removed " + ",".join(rem) if rem else "", " added " + ",".join(add) if add else ""))
    if diffs:
        FAIL.append(("Database and LIMS connections", "CHANGED: " + "; ".join(diffs[:10]) +
                     ". If this is intended: make the same change in the database and LIMS first, get Leadership approval, then run "
                     "python3 scripts/site_guard.py --accept-contract \"reason\"."))
    else:
        OK.append(("Database and LIMS connections", "unchanged since %s" % stored["history"][-1]["date"]))
    if os.path.exists(BACKEND_SCHEMA):
        sch = rd(BACKEND_SCHEMA) + "\n".join(rd(p) for p in LIMS_SCHEMAS)
        missing = []
        for t in snap["form_tables"] + snap["beacon_tables"] + list(snap["column_allow_lists"]):
            if not re.search(r"create table if not exists public\.%s\b" % re.escape(t), sch):
                missing.append("table " + t)
        for t, cs in snap["column_allow_lists"].items():
            for c in cs:
                if not re.search(r"\b%s\b" % re.escape(c), sch):
                    missing.append("%s.%s" % (t, c))
        for f in snap["rpc_functions"]:
            if not re.search(r"function public\.%s\b" % re.escape(f), sch):
                missing.append("function " + f)
        for v in snap["consent_versions"]:
            if "'%s'" % v not in sch:
                missing.append("consent wording for " + v)
        (FAIL if missing else OK).append(("Website ↔ database schema", "missing in the website and LIMS database schemas: " + ", ".join(missing[:12]) if missing else "every table, column, function and consent version exists in the website and LIMS schemas (%d LIMS files read)" % len(LIMS_SCHEMAS)))


# ---------------- 6. secrets and personal data ----------------
def jwt_role(tok):
    try:
        part = tok.split(".")[1]; part += "=" * (-len(part) % 4)
        return json.loads(base64.urlsafe_b64decode(part)).get("role")
    except Exception:
        return None


def check_secrets(rules):
    bad = []
    files = [p for ext in ("html", "js", "json", "txt", "xml", "md", "yml", "yaml", "css") for p in glob.glob(os.path.join(ROOT, "**", "*." + ext), recursive=True)
             if not rel(p).startswith(("backend", "node_modules")) and rel(p) not in (os.path.join("scripts", "guard-rules.json"), os.path.join("scripts", "site_guard.py"))]
    for p in files:
        s = rd(p)
        for tok in re.findall(r"eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}", s):
            if jwt_role(tok) not in ("anon", None):
                bad.append("%s: a %s key (only the public anon key may be in the website)" % (rel(p), jwt_role(tok)))
        for pat, why in rules["secret_patterns"]:
            if re.search(pat, s):
                bad.append("%s: %s" % (rel(p), why))
    for p in html_files():
        t = visible_text(rd(p))
        for m in re.finditer(rules["phone_pattern"], t):
            bad.append("%s: phone number shown (“%s”); the site shows no phone numbers (decision 17 Dec 2026)" % (rel(p), m.group(0)))
    for p in glob.glob(os.path.join(ROOT, "data", "*.json")):
        s = rd(p)
        for e in set(re.findall(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", s)):
            if not re.search(rules["allowed_email_domains"], e):
                bad.append("%s: personal email address %s" % (rel(p), e))
    (FAIL if bad else OK).append(("Secrets and personal data", "; ".join(bad[:8]) if bad else "no keys, private emails or phone numbers"))


# ---------------- 7. required legal elements ----------------
def check_required(rules):
    bad = []
    for p in html_files():
        r, s = rel(p), rd(p)
        if 'class="site-footer"' in s:
            for need in rules["footer_must_contain"]:
                if need not in s:
                    bad.append("%s: footer lacks “%s”" % (r, need))
        depth = "../" * r.count("/")
        if r not in rules["pages_without_scripts"] and ('src="%sjs/config.js"' % depth not in s or 'src="%sjs/app.js"' % depth not in s):
            bad.append("%s: does not load config.js and app.js" % r)
        if r in rules["noindex_pages"] and 'content="noindex' not in s:
            bad.append("%s: must not be indexed by search engines" % r)
    for r, needs in rules["page_must_contain"].items():
        p = os.path.join(ROOT, r)
        if not os.path.exists(p):
            bad.append("%s: required page missing" % r); continue
        s = rd(p)
        for need in needs:
            if need not in s:
                bad.append("%s: lacks “%s”" % (r, need))
    (FAIL if bad else OK).append(("Required legal elements", "; ".join(bad[:8]) if bad else "company line, disclaimer, grievance contact and noindex all in place"))


# ---------------- 8. launch state ----------------
def check_launch():
    s, get = config()
    preview = get("preview") != "false"
    robots = rd(os.path.join(ROOT, "robots.txt")) if os.path.exists(os.path.join(ROOT, "robots.txt")) else ""
    blocked = bool(re.search(r"^Disallow:\s*/\s*$", robots, re.M))
    if preview:
        OK.append(("Launch state", "PRIVATE PREVIEW: search engines blocked%s" % ("" if blocked else " by preview mode (robots.txt already open)")))
        return
    bad = []
    if blocked: bad.append("robots.txt still blocks search engines")
    for k in ("supabaseUrl", "supabaseKey"):
        if get(k) in (None, '""'): bad.append("config.js %s is empty: forms and the LIMS would receive nothing" % k)
    if get("payBillLink") in (None, '""'): WARN.append(("Launch state", "payBillLink is empty: 'Pay a bill' is switched off"))
    if get("clinicalEstablishmentReg") in (None, '""'): WARN.append(("Launch state", "Clinical Establishment registration number is not shown"))
    if not os.path.exists(os.path.join(ROOT, "sitemap.xml")): bad.append("sitemap.xml missing")
    (FAIL if bad else OK).append(("Launch state", "LIVE: " + ("; ".join(bad) if bad else "database connected and search engines allowed")))


def main():
    accept = None
    if "--accept-contract" in sys.argv:
        i = sys.argv.index("--accept-contract")
        accept = sys.argv[i + 1] if len(sys.argv) > i + 1 else ""
        if not accept.strip():
            sys.exit('Give the reason, for example: --accept-contract "added column referral_source, approved L-0012"')
    rules = json.loads(rd(RULES))
    check_links(); check_code(); check_generated(); check_wording(rules); check_contract(accept)
    check_secrets(rules); check_required(rules); check_launch()
    print("PÔLCHE WEBSITE GUARDIAN · %s · %s\n" % (dt.datetime.now().strftime("%Y-%m-%d %H:%M"), os.path.basename(ROOT)))
    for name, msg in FAIL: print("FAIL  %-30s %s" % (name, msg))
    for name, msg in WARN: print("WARN  %-30s %s" % (name, msg))
    for name, msg in OK: print("ok    %-30s %s" % (name, msg))
    print("\n%s" % ("DO NOT PUBLISH: fix the FAIL lines above." if FAIL else "All checks passed. Safe to publish."))
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
