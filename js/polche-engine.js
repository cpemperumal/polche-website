/* =====================================================================
   PÔLCHE ORDER, ACADEMIA AND WHATSAPP ENGINE
   One file, used in three places:
     1. the website (order and application passes, track page)
     2. the WhatsApp preview (whatsapp.html)
     3. the real WhatsApp connection on the server (Supabase Edge Function)
   It holds the statuses, Tracking IDs, the WhatsApp conversation and its
   wording in each language. It never stores anything itself: it calls an
   "api" object that is either the browser demo store (preview) or the
   real database.

   LANGUAGES: the first version is ENGLISH ONLY. Other languages are
   switched on with setLanguages(["en", "ta"]): on the website from
   POLCHE.languages in js/config.js, on the server from the setting
   POLCHE_LANGUAGES (for example "en,ta"). Until then nothing else is ever
   shown or sent, whatever a person types or chose before.
   The Tamil wording below is a DRAFT kept for later: a native speaker (and,
   for the consent, a lawyer) must check it before Tamil is switched on.
   To add another language: add it to LANGS and give it a block in TXT,
   STATUS_TEXT, APP_STATUS_TEXT and FORM_TEXT; missing lines fall back to English.
   ===================================================================== */
(function (root, factory) {
  var E = factory();
  if (root.POLCHE && root.POLCHE.languages) E.setLanguages(Object.keys(root.POLCHE.languages));   // website: js/config.js
  if (typeof module === "object" && module.exports) module.exports = E;
  root.PolcheEngine = E;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* Research and biobank questions: off unless window.POLCHE.research is true (config.js) */
  function research() { try { return !!(globalThis.POLCHE && globalThis.POLCHE.research === true); } catch (e) { return false; } }
  var RESEARCH_FIELDS = ["consent_clinical_intelligence", "consent_research_contact", "residual_sample", "consent_biobank_genetic", "consent_biobank_share_india", "consent_biobank_commercial", "residual_note"];
  var CONSENT_VERSION = "2026-12-v4";
  /* Consent shown in Tamil is recorded as its own version ("2026-12-v4-ta"); its exact Tamil
     wording is in the consent_notices table, so the record shows what the person read. */
  function consentVersion(lang) { return (research() ? CONSENT_VERSION : "2026-12-v5") + (langOf(lang) === "ta" ? "-ta" : ""); }
  var LANGS = { en: "English", ta: "தமிழ்" };
  var ON = { en: true };   // languages switched on (English only in the first version)
  function setLanguages(list) {
    ON = { en: true };
    (Array.isArray(list) ? list : String(list || "").split(",")).forEach(function (l) { l = String(l).trim().toLowerCase(); if (LANGS[l]) ON[l] = true; });
    return Object.keys(ON);
  }
  function langOf(x) {
    var v = String(x || "").trim().toLowerCase(), l = LANGS[v] ? v : /^ta\b|^ta-|tamil|தமிழ்/.test(v) ? "ta" : "en";
    return ON[l] ? l : "en";
  }

  /* ---------- test order journey ---------- */
  var STATUSES = [
    { id: "requested",  label: "Request received",     help: "We have your order request. Our front desk will call you within one working day." },
    { id: "confirmed",  label: "Confirmed",            help: "The test, final price and sample collection are confirmed. Please pay to book your sample collection." },
    { id: "paid",       label: "Payment received",     help: "Your payment is verified. A receipt has been sent to you." },
    { id: "collected",  label: "Sample collected",     help: "Your sample has been collected and labelled." },
    { id: "at_lab",     label: "At the laboratory",    help: "Your sample has reached the laboratory." },
    { id: "in_testing", label: "Testing in progress",  help: "Your test is being performed." },
    { id: "reported",   label: "Report sent",          help: "Your report has been reviewed by a pathologist and sent to you and your doctor." }
  ];
  var CANCELLED = { id: "cancelled", label: "Cancelled", help: "This order was cancelled." };

  /* ---------- Academia application journey ---------- */
  var APP_STATUSES = [
    { id: "applied",            label: "Application received", help: "We will review your application and contact you about a seat." },
    { id: "seat_offered",       label: "Seat offered",         help: "A seat is held for you. Pay the fee to confirm it." },
    { id: "paid",               label: "Fee received",         help: "Your payment is verified. Your receipt has been sent to you." },
    { id: "enrolled",           label: "Enrolled",             help: "You are enrolled. Joining details are sent before the course starts." },
    { id: "completed",          label: "Course completed",     help: "Well done. You can now request your course completion certificate." },
    { id: "certificate_issued", label: "Certificate issued",   help: "Your certificate has been issued. Anyone can check it on our Verify page." }
  ];
  var WITHDRAWN = { id: "withdrawn", label: "Withdrawn", help: "This application was withdrawn." };

  var STATUS_TEXT = {
    ta: {
      requested: ["கோரிக்கை பெறப்பட்டது", "உங்கள் ஆர்டர் கோரிக்கை கிடைத்தது. எங்கள் முன் மேசை ஒரு வேலை நாளுக்குள் உங்களை அழைக்கும்."],
      confirmed: ["உறுதிசெய்யப்பட்டது", "பரிசோதனை, இறுதிக் கட்டணம் மற்றும் மாதிரி சேகரிப்பு உறுதிசெய்யப்பட்டன. மாதிரி சேகரிப்பை பதிவு செய்ய கட்டணம் செலுத்துங்கள்."],
      paid: ["கட்டணம் பெறப்பட்டது", "உங்கள் கட்டணம் சரிபார்க்கப்பட்டது. ரசீது அனுப்பப்பட்டுள்ளது."],
      collected: ["மாதிரி சேகரிக்கப்பட்டது", "உங்கள் மாதிரி சேகரிக்கப்பட்டு லேபிள் இடப்பட்டது."],
      at_lab: ["ஆய்வகத்தில்", "உங்கள் மாதிரி ஆய்வகத்தை அடைந்தது."],
      in_testing: ["பரிசோதனை நடைபெறுகிறது", "உங்கள் பரிசோதனை நடைபெறுகிறது."],
      reported: ["அறிக்கை அனுப்பப்பட்டது", "நோயியல் நிபுணர் சரிபார்த்த அறிக்கை உங்களுக்கும் உங்கள் மருத்துவருக்கும் அனுப்பப்பட்டது."],
      cancelled: ["ரத்து செய்யப்பட்டது", "இந்த ஆர்டர் ரத்து செய்யப்பட்டது."]
    }
  };
  var APP_STATUS_TEXT = {
    ta: {
      applied: ["விண்ணப்பம் பெறப்பட்டது", "உங்கள் விண்ணப்பத்தை பரிசீலித்து இடம் பற்றி உங்களைத் தொடர்பு கொள்வோம்."],
      seat_offered: ["இடம் ஒதுக்கப்பட்டது", "உங்களுக்காக ஒரு இடம் ஒதுக்கப்பட்டுள்ளது. அதை உறுதிசெய்ய கட்டணம் செலுத்துங்கள்."],
      paid: ["கட்டணம் பெறப்பட்டது", "உங்கள் கட்டணம் சரிபார்க்கப்பட்டது. ரசீது அனுப்பப்பட்டுள்ளது."],
      enrolled: ["சேர்க்கை உறுதி", "நீங்கள் சேர்க்கப்பட்டுள்ளீர்கள். படிப்பு தொடங்கும் முன் இணைவதற்கான விவரங்கள் அனுப்பப்படும்."],
      completed: ["படிப்பு நிறைவு", "வாழ்த்துகள். இப்போது உங்கள் படிப்பு நிறைவுச் சான்றிதழைக் கோரலாம்."],
      certificate_issued: ["சான்றிதழ் வழங்கப்பட்டது", "உங்கள் சான்றிதழ் வழங்கப்பட்டது. எங்கள் சரிபார்ப்புப் பக்கத்தில் யார் வேண்டுமானாலும் சரிபார்க்கலாம்."],
      withdrawn: ["திரும்பப் பெறப்பட்டது", "இந்த விண்ணப்பம் திரும்பப் பெறப்பட்டது."]
    }
  };
  function localise(info, table, lang) {
    var t = table[langOf(lang)] && table[langOf(lang)][info.id];
    return t ? { id: info.id, label: t[0], help: t[1] } : info;
  }
  function statusInfo(id, lang) {
    var info = STATUSES[0];
    if (id === "cancelled") info = CANCELLED;
    else for (var i = 0; i < STATUSES.length; i++) if (STATUSES[i].id === id) info = STATUSES[i];
    return localise(info, STATUS_TEXT, lang);
  }
  function statusIndex(id) { for (var i = 0; i < STATUSES.length; i++) if (STATUSES[i].id === id) return i; return -1; }
  function appStatusInfo(id, lang) {
    var info = APP_STATUSES[0];
    if (id === "withdrawn") info = WITHDRAWN;
    else for (var i = 0; i < APP_STATUSES.length; i++) if (APP_STATUSES[i].id === id) info = APP_STATUSES[i];
    return localise(info, APP_STATUS_TEXT, lang);
  }
  function appStatusIndex(id) { for (var i = 0; i < APP_STATUSES.length; i++) if (APP_STATUSES[i].id === id) return i; return -1; }

  /* ---------- identifiers ---------- */
  var ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
  function randomChars(n) {
    var buf = new Uint8Array(n), out = "";
    (globalThis.crypto || {}).getRandomValues ? globalThis.crypto.getRandomValues(buf) : buf.forEach(function (_, i) { buf[i] = Math.floor(Math.random() * 256); });
    for (var i = 0; i < n; i++) out += ALPHA[buf[i] % 32];
    return out;
  }
  /* Tracking ID: PT- (test order) or AP- (Academia application) plus 16 random
     characters (80 bits), so it cannot be guessed. Every order or application
     gets a new one, however many a person makes. */
  var ID_PREFIXES = ["PT", "AP"];
  function makeTrackingId(prefix) {
    var p = ID_PREFIXES.indexOf(prefix) >= 0 ? prefix : "PT", r = randomChars(16);
    return p + "-" + r.slice(0, 4) + "-" + r.slice(4, 8) + "-" + r.slice(8, 12) + "-" + r.slice(12, 16);
  }
  function normalizeTrackingId(s) {
    var c = String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), p = "PT";
    if (c.length === 18 && ID_PREFIXES.indexOf(c.slice(0, 2)) >= 0) { p = c.slice(0, 2); c = c.slice(2); }
    if (c.length !== 16) return null;
    for (var i = 0; i < 16; i++) if (ALPHA.indexOf(c[i]) < 0) return null;
    return p + "-" + c.slice(0, 4) + "-" + c.slice(4, 8) + "-" + c.slice(8, 12) + "-" + c.slice(12, 16);
  }
  /* Each kind has its own track page: test orders on track.html, course applications on course-status.html */
  function trackPage(id) { return kindOf(id) === "application" ? "course-status.html" : "track.html"; }
  /* Link to the track page; Tamil messages open it in Tamil (test orders only) */
  function trackLink(base, id, lang) { return (base || "") + trackPage(id) + (langOf(lang) === "ta" && kindOf(id) !== "application" ? "?lang=ta" : "") + "#t=" + encodeURIComponent(id); }
  function kindOf(id) { return /^AP-/.test(String(id || "")) ? "application" : "order"; }
  function makeRef(prefix) {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    return (prefix || "PO") + "-" + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + "-" + randomChars(5);
  }
  function findRef(text) { var m = String(text || "").toUpperCase().match(/\bP[AOCEQ]-\d{6}-[A-Z0-9]{5}\b/); return m ? m[0] : null; }
  function findTrackingId(text) {
    var m = String(text || "").toUpperCase().match(/(PT|AP)[\s.-]*([A-Z0-9]{4})[\s.-]*([A-Z0-9]{4})[\s.-]*([A-Z0-9]{4})[\s.-]*([A-Z0-9]{4})/);
    return m ? normalizeTrackingId(m[1] + m.slice(2).join("")) : null;
  }
  /* Certificate number: PC- plus 12 characters */
  function makeCertificateCode() { var r = randomChars(12); return "PC-" + r.slice(0, 4) + "-" + r.slice(4, 8) + "-" + r.slice(8, 12); }
  function normalizeCertificateCode(s) {
    var c = String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (c.indexOf("PC") === 0 && c.length === 14) c = c.slice(2);
    if (c.length !== 12) return null;
    for (var i = 0; i < 12; i++) if (ALPHA.indexOf(c[i]) < 0) return null;
    return "PC-" + c.slice(0, 4) + "-" + c.slice(4, 8) + "-" + c.slice(8, 12);
  }

  /* ---------- privacy helpers ---------- */
  function maskName(n) {
    var parts = String(n || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "";
    return parts[0] + (parts.length > 1 ? " " + parts[parts.length - 1][0] + "." : "");
  }
  function digits(p) { return String(p || "").replace(/\D/g, ""); }
  function maskPhone(p) { var d = digits(p); return d.length < 4 ? "" : "•••••• " + d.slice(-4); }
  function samePhone(a, b) { var x = digits(a).slice(-10), y = digits(b).slice(-10); return x.length === 10 && x === y; }

  function rupees(n) { return n == null ? "" : "₹" + Number(n).toLocaleString("en-IN"); }
  /* Academia fees can be in rupees (India) or US dollars (outside India) */
  function money(n, cur) { return n == null ? "" : (cur === "USD" ? "US$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 }) : rupees(n)); }
  function locale(lang) { return langOf(lang) === "ta" ? "ta-IN" : "en-IN"; }
  function fmtDate(iso, lang) {
    if (!iso) return "";
    var d = new Date(iso);
    return d.toLocaleDateString(locale(lang), { day: "numeric", month: "short" }) + ", " + d.toLocaleTimeString(locale(lang), { hour: "numeric", minute: "2-digit" });
  }
  function fmtDay(iso, lang) { if (!iso) return ""; var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); var d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(iso); return d.toLocaleDateString(locale(lang), { weekday: "short", day: "numeric", month: "short" }); }

  /* What the public may see about an order (website track page and WhatsApp).
     order: a test_orders row; events: [{status, at}]; never includes notes or internal data.
     Labels in the view are English (the website); WhatsApp wording is chosen per language. */
  function sortEvents(events, first, at) {
    events = (events || []).slice().sort(function (a, b) { return new Date(a.at) - new Date(b.at); });
    return events.length ? events : [{ status: first, at: at }];
  }
  function publicView(order, events) {
    events = sortEvents(events, "requested", order.created_at);
    var current = order.status === "new" ? "requested" : order.status || "requested";
    var wasPaid = events.some(function (e) { return e.status === "paid"; }) || (statusIndex(current) >= statusIndex("paid"));
    return {
      kind: "order",
      ref: order.ref, tracking_id: order.tracking_id, channel: order.channel || "website", lang: langOf(order.preferred_language),
      name: maskName(order.patient_name), phone: maskPhone(order.phone),
      tests: order.tests_text || "To be confirmed from your doctor’s request",
      status: current, status_label: statusInfo(current).label, status_help: statusInfo(current).help,
      price: order.confirmed_price == null ? null : Number(order.confirmed_price),
      expected_report: order.expected_report_date || null,
      collection: order.collection_plan || null,
      pay_url: order.payment_link || null,
      paid: statusIndex(current) >= statusIndex("paid") && current !== "cancelled",
      was_paid: wasPaid,
      can_cancel: (current === "requested" || current === "confirmed") && !wasPaid,
      cancelled_by: order.cancelled_by || null,
      created_at: order.created_at,
      timeline: events.map(function (e) { return { status: e.status, label: statusInfo(e.status).label, at: e.at, note: e.public_note || "" }; })
    };
  }
  /* What the public may see about an Academia application */
  /* Academia fees exclude GST; 18% GST is added to the amount paid. (Diagnostic tests by a clinical establishment are GST-exempt.) */
  var GST_RATE = 0.18;
  function withGst(fee) { return fee == null ? null : Math.round(Number(fee) * (1 + GST_RATE)); }
  function courseText(c) { return Array.isArray(c) ? c.join(", ") : String(c || ""); }
  function publicApplicationView(app, events) {
    events = sortEvents(events, "applied", app.created_at);
    var current = app.status === "new" || !app.status ? "applied" : app.status;
    var wasPaid = events.some(function (e) { return e.status === "paid"; }) || appStatusIndex(current) >= appStatusIndex("paid");
    return {
      kind: "application",
      ref: app.ref, tracking_id: app.tracking_id, channel: app.channel || "website", lang: "en",   // Pôlche Academia is in English only
      name: maskName(app.full_name), phone: maskPhone(app.phone),
      course: courseText(app.course_title || app.courses) || "To be confirmed",
      course_code: app.courses || null,
      batch: app.batch || null, site: app.site || null,
      status: current, status_label: appStatusInfo(current).label, status_help: appStatusInfo(current).help,
      currency: app.fee_currency || "INR",
      fee: app.fee_confirmed == null ? null : Number(app.fee_confirmed),
      fee_total: app.fee_total != null ? Number(app.fee_total) : withGst(app.fee_confirmed),
      gst: app.fee_total != null ? Number(app.fee_gst || 0) : (app.fee_confirmed == null ? null : withGst(app.fee_confirmed) - Number(app.fee_confirmed)),
      pay_url: app.payment_link || null, receipt_url: app.receipt_url || null,
      paid: wasPaid && current !== "withdrawn",
      can_request_certificate: current === "completed",
      certificate_code: app.certificate_code || null,
      created_at: app.created_at,
      timeline: events.map(function (e) { return { status: e.status, label: appStatusInfo(e.status).label, at: e.at, note: e.public_note || "" }; })
    };
  }

  /* ---------- test search (same rules as the website test menu) ---------- */
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function searchTests(tests, q, limit) {
    var words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var hits = (tests || []).filter(function (t) {
      var hay = norm([t.name, t.genes, t.cancer, t.sample, t.purpose, t.cat, t.method].join(" "));
      return words.every(function (w) { return hay.indexOf(w) !== -1; });
    });
    hits.sort(function (a, b) {
      var an = norm(a.name).indexOf(words[0]) === 0 ? 0 : 1, bn = norm(b.name).indexOf(words[0]) === 0 ? 0 : 1;
      return an - bn;
    });
    return hits.slice(0, limit || 9);
  }

  /* ---------- places (same data as the collection page) ---------- */
  function placeFor(places, district, state) {
    var n = function (s) { return String(s || "").toLowerCase().replace(/&/g, "and").replace(/\(.*?\)/g, "").replace(/[^a-z]/g, ""); };
    var d = n(district); if (!d) return null;
    var all = [];
    (places || []).forEach(function (st) { st.places.forEach(function (p) { all.push({ p: p, state: st.state }); }); });
    for (var i = 0; i < all.length; i++) {
      var names = [all[i].p.name].concat(all[i].p.also || []).map(n);
      if (names.some(function (x) { return x && (x === d || d.indexOf(x) === 0 || x.indexOf(d) === 0); })) return { place: all[i].p, state: all[i].state };
    }
    return null;
  }

  /* ---------- WhatsApp: the order form (a WhatsApp Flow on the real platform) ---------- */
  var ORDER_FORM = [
    { name: "patient_name", label: "Patient’s full name", short: "patient’s name", type: "text", required: true },
    { name: "sex", label: "Sex", short: "sex", type: "select", required: true, options: [["female", "Female"], ["male", "Male"], ["other", "Other"], ["not_stated", "Prefer not to say"]] },
    { name: "age_years", label: "Age in years", short: "age", type: "number", required: true, min: 0, max: 120 },
    { name: "phone", label: "Mobile number", short: "a 10-digit mobile number", type: "tel", required: true, prefill: "phone" },
    { name: "pincode", label: "PIN code", short: "a 6-digit PIN code", type: "text", required: true, pattern: "^[1-9][0-9]{5}$" },
    { name: "address", label: "Address (for home collection)", type: "text" },
    { name: "referring_doctor", label: "Doctor who requested the test", short: "doctor", type: "text", required: true },
    { name: "hospital", label: "Hospital or clinic", type: "text" },
    { name: "sample_status", label: "Where is the sample now?", short: "where the sample is", type: "select", required: true, options: [["to_collect", "It still needs to be taken"], ["with_patient", "I have the block or slides"], ["at_hospital", "It is held at a hospital"], ["not_sure", "Not sure"]] },
    { name: "collection_preference", label: "How would you like to give the sample?", short: "how to give the sample", type: "select", required: true, options: [["walk_in", "At a collection point"], ["home", "Home collection"], ["from_hospital", "Collect from the hospital"], ["not_sure", "Please advise me"]] },
    { name: "consent_given_by", label: "Who is giving consent?", short: "who is giving consent", type: "radio", required: true, options: [["self", "The patient (18 or over)"], ["guardian", "Parent or legal guardian"], ["representative", "Legal representative"]] },
    { name: "consenter_name", label: "Your full name", short: "your name", type: "text", required: true, showIf: { consent_given_by: ["guardian", "representative"] } },
    { name: "consenter_relationship", label: "Your relationship to the patient", short: "your relationship to the patient", type: "text", required: true, showIf: { consent_given_by: ["guardian", "representative"] } },
    { name: "consent_testing", label: "Required. I agree that Pôlche Oncology Private Limited may use these details to arrange the tests, send the report to me (by WhatsApp or email) and to my doctor, bill me, and keep the records the law requires. I understand that the tests are performed, and the reports signed, by accredited partner laboratories in India on Pôlche’s behalf.", short: "consent for testing", type: "checkbox", required: true },
    { name: "consent_clinical_intelligence", label: "Optional. Use my information, with name and contact removed, to improve cancer services.", type: "checkbox" },
    { name: "consent_research_contact", label: "Optional. Contact me about ethics-approved research. I decide for each study.", type: "checkbox" },
    { name: "residual_sample", label: "Leftover sample after testing", short: "what to do with the leftover sample", type: "radio", required: true, options: [["discard", "Destroy it safely once it is no longer needed for my care and for legal record-keeping"], ["biobank", "Keep it: store my leftover DNA and RNA at Pôlche in India for up to 10 years, coded so that I cannot be identified, for technology development, clinical validation of tests and research approved by an ethics committee"], ["decide_later", "I will decide later"]] },
    { name: "consent_biobank_genetic", label: "Optional. My stored DNA and RNA may be used for genetic research.", type: "checkbox", showIf: { residual_sample: ["biobank"] } },
    { name: "consent_biobank_share_india", label: "Optional. Coded samples and data may be used by approved researchers in India, including Diagnostring Laboratories Pvt Ltd (Pôlche’s research partner), under a written agreement and ethics committee approval.", type: "checkbox", showIf: { residual_sample: ["biobank"] } },
    { name: "consent_biobank_commercial", label: "Optional. This work may lead to tests or products that are sold. I understand I will not be paid or receive any share of profits.", type: "checkbox", showIf: { residual_sample: ["biobank"] } },
    { name: "residual_note", label: "You will not receive results from research on your sample; your own test report is not affected. Samples and data never leave India. Until an ethics committee has approved the Pôlche sample repository, nothing is kept for research: leftover material is kept only for your care and legal record-keeping, then destroyed. You can ask us at any time to destroy your stored sample.", type: "note" }
  ];
  /* Tamil wording of the form: [label, short name, {option id: text}]. DRAFT: check before launch. */
  var FORM_TEXT = {
    ta: {
      patient_name: ["நோயாளியின் முழுப் பெயர்", "நோயாளியின் பெயர்"],
      sex: ["பாலினம்", "பாலினம்", { female: "பெண்", male: "ஆண்", other: "மற்றவை", not_stated: "சொல்ல விரும்பவில்லை" }],
      age_years: ["வயது (ஆண்டுகள்)", "வயது"],
      phone: ["மொபைல் எண்", "10 இலக்க மொபைல் எண்"],
      pincode: ["PIN குறியீடு", "6 இலக்க PIN குறியீடு"],
      address: ["முகவரி (வீட்டில் சேகரிப்புக்கு)"],
      referring_doctor: ["பரிசோதனையைப் பரிந்துரைத்த மருத்துவர்", "மருத்துவரின் பெயர்"],
      hospital: ["மருத்துவமனை அல்லது கிளினிக்"],
      sample_status: ["மாதிரி இப்போது எங்கே உள்ளது?", "மாதிரி இருக்கும் இடம்", { to_collect: "இன்னும் எடுக்கப்பட வேண்டும்", with_patient: "பிளாக் அல்லது ஸ்லைடுகள் என்னிடம் உள்ளன", at_hospital: "மருத்துவமனையில் உள்ளது", not_sure: "தெரியவில்லை" }],
      collection_preference: ["மாதிரியை எப்படி வழங்க விரும்புகிறீர்கள்?", "மாதிரி வழங்கும் முறை", { walk_in: "சேகரிப்பு மையத்தில்", home: "வீட்டில் சேகரிப்பு", from_hospital: "மருத்துவமனையிலிருந்து சேகரிக்க", not_sure: "ஆலோசனை தேவை" }],
      consent_given_by: ["ஒப்புதல் அளிப்பவர் யார்?", "ஒப்புதல் அளிப்பவர்", { self: "நோயாளி (18 வயது அல்லது மேல்)", guardian: "பெற்றோர் அல்லது சட்டப் பாதுகாவலர்", representative: "சட்டப்பூர்வ பிரதிநிதி" }],
      consenter_name: ["உங்கள் முழுப் பெயர்", "உங்கள் பெயர்"],
      consenter_relationship: ["நோயாளியுடன் உங்கள் உறவு", "நோயாளியுடன் உங்கள் உறவு"],
      consent_testing: ["அவசியம். இந்த விவரங்களைப் பயன்படுத்தி பரிசோதனைகளை ஏற்பாடு செய்யவும், அறிக்கையை எனக்கு (WhatsApp அல்லது மின்னஞ்சல் மூலம்) மற்றும் என் மருத்துவருக்கு அனுப்பவும், கட்டணம் வசூலிக்கவும், சட்டம் கோரும் பதிவுகளை வைத்திருக்கவும் Pôlche Oncology Private Limited-க்கு நான் ஒப்புதல் அளிக்கிறேன். பரிசோதனைகள் Pôlche சார்பாக இந்தியாவில் உள்ள அங்கீகரிக்கப்பட்ட கூட்டாளர் ஆய்வகங்களால் செய்யப்பட்டு, அவற்றின் அறிக்கைகளில் அந்த ஆய்வகங்களே கையொப்பமிடும் என்பதைப் புரிந்துகொள்கிறேன்.", "பரிசோதனைக்கான ஒப்புதல்"],
      consent_clinical_intelligence: ["விருப்பத்தேர்வு. என் பெயர் மற்றும் தொடர்பு விவரங்கள் நீக்கப்பட்ட நிலையில், பரிசோதனை முடிவுகளையும் சிகிச்சை விளைவுகளையும் ஆய்வு செய்து எங்கள் பகுதியின் புற்றுநோய் சேவைகளை மேம்படுத்த Pôlche என் தகவல்களைப் பயன்படுத்தலாம்."],
      consent_research_contact: ["விருப்பத்தேர்வு. நெறிமுறைக் குழு ஒப்புதல் பெற்ற ஆராய்ச்சி ஆய்வுகள் பற்றி Pôlche என்னைத் தொடர்பு கொள்ளலாம். ஒவ்வொரு ஆய்வுக்கும் நானே தனியாக முடிவு செய்வேன்."],
      residual_sample: ["பரிசோதனைக்குப் பின் மீதமுள்ள மாதிரி", "மீதமுள்ள மாதிரி பற்றிய முடிவு", { discard: "என் சிகிச்சைக்கும் சட்டப் பதிவுகளுக்கும் தேவையில்லாதபோது பாதுகாப்பாக அழிக்கவும்", biobank: "வைத்திருக்கவும்: என் மீதமுள்ள DNA, RNA-வை, என்னை அடையாளம் காண முடியாதபடி குறியிட்டு, இந்தியாவில் Pôlche-இல் 10 ஆண்டுகள் வரை, தொழில்நுட்ப மேம்பாடு, பரிசோதனைகளின் மருத்துவ சரிபார்ப்பு மற்றும் நெறிமுறைக் குழு ஒப்புதல் பெற்ற ஆராய்ச்சிக்காகச் சேமிக்கவும்", decide_later: "பின்னர் முடிவு செய்கிறேன்" }],
      consent_biobank_genetic: ["விருப்பத்தேர்வு. சேமிக்கப்பட்ட என் DNA, RNA-வை மரபணு ஆராய்ச்சிக்குப் பயன்படுத்தலாம்."],
      consent_biobank_share_india: ["விருப்பத்தேர்வு. குறியிடப்பட்ட மாதிரிகளையும் தரவையும், எழுத்துப்பூர்வ ஒப்பந்தம் மற்றும் நெறிமுறைக் குழு ஒப்புதலுடன், Pôlche-இன் ஆராய்ச்சிக் கூட்டாளரான Diagnostring Laboratories Pvt Ltd உட்பட இந்தியாவில் உள்ள அங்கீகரிக்கப்பட்ட ஆராய்ச்சியாளர்கள் பயன்படுத்தலாம்."],
      consent_biobank_commercial: ["விருப்பத்தேர்வு. இந்த ஆய்வு விற்பனை செய்யப்படும் பரிசோதனைகள் அல்லது பொருட்களுக்கு வழிவகுக்கலாம். எனக்கு எந்தப் பணமும் லாபப் பங்கும் கிடைக்காது என்பதைப் புரிந்துகொள்கிறேன்."],
      residual_note: ["உங்கள் மாதிரி மீதான ஆராய்ச்சியின் முடிவுகள் உங்களுக்குத் தெரிவிக்கப்படாது; உங்கள் பரிசோதனை அறிக்கை பாதிக்கப்படாது. மாதிரிகளும் தரவும் இந்தியாவை விட்டு வெளியே செல்லாது. Pôlche மாதிரிக் களஞ்சியத்திற்கு நெறிமுறைக் குழு ஒப்புதல் கிடைக்கும் வரை, ஆராய்ச்சிக்காக எதுவும் வைக்கப்படாது: மீதமுள்ள மாதிரி உங்கள் சிகிச்சைக்கும் சட்டப் பதிவுகளுக்கும் மட்டுமே வைக்கப்பட்டு, பின்னர் அழிக்கப்படும். சேமிக்கப்பட்ட உங்கள் மாதிரியை எப்போது வேண்டுமானாலும் அழிக்கச் சொல்லலாம்."]
    }
  };
  /* The order form in a given language (same fields, same rules; only the wording changes) */
  function formFor(lang) {
    var all = formForAll(lang);
    return research() ? all : all.filter(function (f) { return RESEARCH_FIELDS.indexOf(f.name) < 0; });
  }
  function formForAll(lang) {
    var t = FORM_TEXT[langOf(lang)];
    if (!t) return ORDER_FORM;
    return ORDER_FORM.map(function (f) {
      var x = t[f.name], g = {}; Object.keys(f).forEach(function (k) { g[k] = f[k]; });
      if (x) {
        g.label = x[0]; if (x[1]) g.short = x[1];
        if (x[2] && f.options) g.options = f.options.map(function (o) { return [o[0], x[2][o[0]] || o[1]]; });
      }
      return g;
    });
  }

  /* Check a submitted order form. Returns a list of problems (empty when it is fine). */
  function phoneDigits(p) { var d = String(p || "").replace(/\D/g, ""); if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2); if (d.length === 11 && d[0] === "0") d = d.slice(1); return d; }
  function fieldShown(f, data) { return !f.showIf || Object.keys(f.showIf).every(function (k) { return f.showIf[k].indexOf(data[k]) >= 0; }); }
  function validateOrderForm(data, lang) {
    var errs = [], F = formFor(lang);
    var X = langOf(lang) === "ta"
      ? { age: "0 முதல் 120 வரையிலான வயது", phone: "10 இலக்க மொபைல் எண்", minor: "பெற்றோர் அல்லது பாதுகாவலரின் ஒப்புதல் (நோயாளி 18 வயதுக்குக் கீழ்)" }
      : { age: "an age between 0 and 120", phone: "a 10-digit mobile number", minor: "consent from a parent or legal guardian (the patient is under 18)" };
    F.forEach(function (f) {
      if (!fieldShown(f, data) || f.type === "note") return;
      var v = data[f.name], empty = f.type === "checkbox" ? !v : !String(v == null ? "" : v).trim();
      if (f.required && empty) { errs.push(f.short || f.label); return; }
      if (empty) return;
      if (f.pattern && !new RegExp(f.pattern).test(String(v).trim())) errs.push(f.short || f.label);
    });
    var age = Number(data.age_years), ageTxt = String(data.age_years == null ? "" : data.age_years).trim();
    if (ageTxt && (!/^\d{1,3}$/.test(ageTxt) || age > 120)) errs.push(X.age);
    if (String(data.phone || "").trim() && !/^[6-9]\d{9}$/.test(phoneDigits(data.phone))) errs.push(X.phone);
    if (data.consent_given_by === "self" && /^\d{1,3}$/.test(ageTxt) && age < 18) errs.push(X.minor);
    return errs.filter(function (e, i, a) { return a.indexOf(e) === i; });
  }

  /* Build the database row for a WhatsApp order (same columns as the website order form) */
  function orderRowFromForm(data, cart, session) {
    session = session || {};
    var row = {
      ref: makeRef("PO"), tracking_id: makeTrackingId("PT"), channel: "whatsapp",
      preferred_language: langOf(session.lang), whatsapp_updates: true,
      tests: (cart || []).map(function (t) { return { id: t.id, name: t.name }; }),
      tests_text: (cart || []).map(function (t) { return t.name; }).join("; ") || null,
      patient_name: data.patient_name, sex: data.sex, age_years: data.age_years ? Number(data.age_years) : null,
      phone: data.phone ? "+91 " + phoneDigits(data.phone) : session.phone, pincode: data.pincode, address: data.address || null,
      referring_doctor: data.referring_doctor, hospital: data.hospital || null,
      sample_status: data.sample_status, collection_preference: data.collection_preference,
      notes: ["Ordered on WhatsApp from " + (session.phone || "unknown number") + (langOf(session.lang) !== "en" ? " (chat in " + LANGS[langOf(session.lang)] + ")" : "")].concat(session.photo ? ["Doctor’s request form photo received in chat"] : []).join(". "),
      consent_version: consentVersion(session.lang), consent_testing: !!data.consent_testing,
      consent_clinical_intelligence: research() && !!data.consent_clinical_intelligence, consent_research_contact: research() && !!data.consent_research_contact,
      residual_sample: research() ? data.residual_sample : "discard", consent_biobank_genetic: data.residual_sample === "biobank" && !!data.consent_biobank_genetic,
      consent_biobank_share_india: data.residual_sample === "biobank" && !!data.consent_biobank_share_india,
      consent_biobank_commercial: data.residual_sample === "biobank" && !!data.consent_biobank_commercial,
      consent_given_by: data.consent_given_by, consenter_name: data.consent_given_by === "self" ? null : (data.consenter_name || null),
      consenter_relationship: data.consent_given_by === "self" ? null : (data.consenter_relationship || null),
      consented_at: new Date().toISOString(), source_page: "whatsapp", user_agent: "WhatsApp " + (session.phone || "")
    };
    return row;
  }

  /* ---------- WhatsApp wording ---------- */
  var TXT = {
    en: {
      welcome: "Vanakkam 🙏 Welcome to *Pôlche Oncology*, Madurai.\n",
      how: "How can we help you today?", choose: "Choose",
      lang_set: "We will reply in English. For Tamil, type *தமிழ்*.",
      human_ack: "Thank you. A member of our front desk will reply here. Type *menu* at any time to go back.",
      human_waiting: "A member of our front desk will reply here. Type *menu* to go back to the automatic menu.",
      form_used: "This form has already been used. To place a new order, start again from the menu.",
      form_check: "Please check the form and add {list}. Tap *Fill in details* again.",
      order_received: "✅ *Order request received.*\nReference: {ref}\nTracking ID: {id}\n\nOur front desk will call you within one working day to confirm the test, the final price and the sample collection. Nothing is charged until then.",
      keep_pass: "Keep your order pass. It shows your Tracking ID and the status of your order.",
      updates_here: "You will get updates here as your order moves.",
      photo_ok: "📎 Thank you. We have your doctor’s request form. Our team will read it and confirm the exact tests with you.",
      ask_test: "Type the test name, gene or cancer type (for example *EGFR*, *BRCA* or *breast*).\nYou can also send a photo of your doctor’s request form.",
      your_orders: "Your orders and applications from this number:", choose_order: "Choose", your_orders_title: "Yours",
      ask_id: "Please send your Tracking ID (it starts with *PT-* for a test or *AP-* for Academia) or your order reference (it starts with *PO-*).",
      ask_pin: "Please send your 6-digit PIN code.",
      ask_pay: "Please send your order reference (PO-…) or Tracking ID (PT-…). We will send you the secure payment link once your price is confirmed.",
      ac_head: "*Pôlche Academia* · courses", ac_full: "Full certification",
      ac_note: "Fees are shown at the end of the online application. Seats are limited in each class. Scholarships are available for deserving candidates.",
      ac_read: "Read about each course and apply online.", ac_seats_q: "Would you like to check seats or track an application?",
      seats_ack: "Thank you. Pôlche Academia will reply here with seat availability. Type *menu* at any time to go back.",
      more: "Type another test name, gene or cancer type.",
      cleared: "Your list is empty. Type a test name, gene or cancer type to start again.",
      need_one: "Please choose at least one test, or send a photo of your doctor’s request form.",
      form_intro: "Next: patient details and consent. It takes about two minutes.",
      added: "Added. Your tests:\n{list}\n\nYou will see the price when you place the order.",
      price_title: "*Price*", price_total: "*Total: {total}*", price_unit_note: "Tests priced per marker are added once the number of markers is known.", price_extra: "Home collection or courier, if needed, is added and agreed with you before collection.",
      ask_team_ack: "No problem. Tell us the test name as your doctor wrote it, or send a photo of the request form. A member of our team will reply here.",
      medical: "We cannot give medical advice on WhatsApp. Please discuss your symptoms, results and treatment with your doctor. Our team can help with tests, samples, payments and reports.",
      not_found: "We could not find that. Check the Tracking ID (it starts with PT- or AP-) or the reference (it starts with PO-). A reference only works from the mobile number used for the order.",
      already_paid: "Order {ref} is already paid. Thank you.",
      pay_text: "Pay {amount} for order {ref} securely by UPI, card or net banking.",
      not_priced: "We have not confirmed the final price for order {ref} yet. We will send you the payment link as soon as it is confirmed.",
      bad_pin: "That does not look like a PIN code. Please send the 6 digits, for example 625006.",
      pin_unknown: "We could not find PIN code {pin}. Please check it and send it again, or ask our team.",
      pin_yes: "✅ We collect samples in *{place}*.\n\n*{point}*\n{address}{hours}\n\nBring your doctor’s request form, a photo ID and any previous reports.",
      open: "\nOpen: ", directions: "Directions to the collection point.", order_now: "Would you like to order now?",
      pin_no: "We are not collecting in {area} yet. Our front desk will message you here about sample pick-up or the nearest point.",
      search_none: "I could not find “{q}”. Try a gene (EGFR), a cancer (breast) or a sample (blood), or ask our team.",
      search_found: "I found {n} {tests} for “{q}”. Choose one to add.", test1: "test", testN: "tests",
      see_tests: "See tests", tests_title: "Tests", from: "From {price}", not_listed: "Not listed: ask us", not_listed_d: "Our team will find the test for you",
      pass_text: "Your pass and full timeline.",
      // timeline
      t_order: "Order", t_patient: "Patient", t_tests: "Tests", t_price: "Confirmed price", t_paid: " (paid)", t_report: "Expected report",
      t_app: "Application", t_student: "Applicant", t_course: "Course", t_fee: "Fee", t_cancelled: "❌ Cancelled", t_withdrawn: "❌ Withdrawn",
      // cancel
      cancel_q: "No longer need this test? You can cancel the order.",
      cancel_q_paid: "Need to cancel? This order is paid, so our front desk will arrange the cancellation and refund.",
      cancel_confirm: "Cancel order {ref} ({tests})? You can order again at any time.",
      cancelled_ok: "Order {ref} is cancelled. No payment was taken, and reminders have stopped. You can order again at any time.",
      cancel_paid: "Order {ref} is already paid, so a member of our front desk will contact you here about the cancellation and refund.",
      cancel_mismatch: "For your safety, an order can only be cancelled from the mobile number used for the order. Please call us or use the Track page on our website.",
      cancel_already: "Order {ref} is already cancelled.",
      cancel_too_late: "The sample for order {ref} has already been collected, so it cannot be cancelled here. Our front desk will contact you.",
      kept: "Good. Order {ref} stays open.",
      paid_ack: "Thank you. Payments made through our secure link are confirmed automatically, usually within a few minutes, and you will get a message here. You can check your order status at any time.",
      f_title: "Order details", f_secure: "Pôlche Oncology · secure form. See {consent} and {privacy}.", f_consent: "consent", f_privacy: "privacy",
      f_choose: "Choose…", f_optional: "(optional)", f_send: "Send", f_sent: "✓ Order details sent", f_add: "Please add {list}.",
      // notifications
      n_confirmed: "✅ *Your order {ref} is confirmed.*\nTests: {tests}{price}{collection}{report}\n\nPrices are confirmed only in this message. If anything looks wrong, reply here before collection.",
      n_price: "\nFinal price: ", n_collection: "\nSample collection: ", n_report: "\nExpected report: ",
      n_pay: "Pay {amount} securely by UPI, card or net banking.",
      n_paid: "💳 Payment of {amount} received for order {ref}. Thank you. Your receipt has been sent separately.",
      n_collected: "🧪 Your sample for order {ref} has been collected and labelled.",
      n_at_lab: "🏥 Your sample for order {ref} has reached the laboratory.",
      n_in_testing: "🔬 Testing has started for order {ref}.{report}", n_in_testing_report: " Expected report: {day}.",
      n_reported: "📄 Your report for order {ref} has been reviewed by a pathologist and sent to you and your doctor. Please discuss the results with your doctor.",
      n_report_caption: "Report for order {ref}",
      n_cancelled: "Your order {ref} has been cancelled.", n_refund: " Any payment will be refunded to the original method within 5 to 7 working days.",
      n_update: "Your order {ref} has been updated: {status}.",
      n_reminder: "⏰ *Payment reminder*\nPayment of {amount} for order {ref} ({tests}) is still due. Please pay so we can book your sample collection.",
      // Academia notifications
      a_seat: "🎓 A seat is held for you in *{course}*{batch}.\nFee: *{total}*{gstnote}. Please pay to confirm your seat.",
      a_pay: "Pay {total} (including GST) securely by UPI, card or net banking.",
      a_paid: "💳 Payment of {total}{gstnote} received for *{course}*. Thank you.", a_receipt: "Your receipt is ready.", a_receipt_email: " Your receipt has been sent by email.",
      a_enrolled: "🎓 You are enrolled in *{course}*. Joining details will be sent before the course starts.",
      a_completed: "🎉 Congratulations on completing *{course}*. You can now request your course completion certificate, signed by Prof. Philip Beer and Prof. Malayappan Shridhar.",
      a_cert: "📜 Your certificate for *{course}* has been issued.\nCertificate number: {code}\nAnyone can check it on our Verify page.",
      a_withdrawn: "Your application {ref} has been withdrawn. Any fee paid will be handled under our refund policy.",
      a_update: "Your application {ref} has been updated: {status}.",
      // buttons (20 characters at most)
      b_order: "Order a test", b_menu: "Menu", b_track: "Track my order", b_view_pass: "View order pass", b_continue: "Continue", b_add_test: "Add a test",
      b_courses: "Courses and fees", b_seats: "Check seats", b_track_app: "Track application", b_more: "Add another", b_clear: "Clear list",
      b_fill: "Fill in details", b_talk: "Talk to us", b_try: "Try again", b_pay: "Pay securely", b_directions: "Directions", b_ask: "Ask the team",
      b_cancel: "Cancel order", b_yes_cancel: "Yes, cancel", b_keep: "Keep order", b_refund: "Cancel and refund", b_view: "View order",
      b_receipt: "View receipt", b_cert: "Request certificate", b_verify: "Verify certificate", b_view_app: "View application",
      /* Satisfaction question: sent once, a few days after the report or the end of a course. About our service only, never about results. */
      n_feedback: "Thank you for choosing Pôlche for order {ref}. How did we do? Two quick questions about our service (not about your results), under a minute. Your answers help us improve.",
      a_feedback: "Thank you for learning with Pôlche Academia on *{course}*. How did we do? Two quick questions, under a minute. Your answers shape the next course.",
      b_feedback: "Give feedback"
    },
    ta: {
      welcome: "வணக்கம் 🙏 *Pôlche Oncology*, மதுரைக்கு வரவேற்கிறோம்.\n",
      how: "இன்று உங்களுக்கு எப்படி உதவலாம்?", choose: "தேர்வு செய்க",
      lang_set: "இனி தமிழில் பதிலளிப்போம். ஆங்கிலத்துக்கு மாற *English* என்று தட்டச்சு செய்யுங்கள்.",
      human_ack: "நன்றி. எங்கள் முன் மேசை ஊழியர் இங்கே பதிலளிப்பார். மீண்டும் மெனுவுக்குச் செல்ல *menu* என்று தட்டச்சு செய்யுங்கள்.",
      human_waiting: "எங்கள் முன் மேசை ஊழியர் இங்கே பதிலளிப்பார். தானியங்கி மெனுவுக்குத் திரும்ப *menu* என்று தட்டச்சு செய்யுங்கள்.",
      form_used: "இந்தப் படிவம் ஏற்கனவே பயன்படுத்தப்பட்டது. புதிய ஆர்டருக்கு மெனுவிலிருந்து மீண்டும் தொடங்குங்கள்.",
      form_check: "படிவத்தைச் சரிபார்த்து இவற்றைச் சேர்க்கவும்: {list}. மீண்டும் *விவரங்களை நிரப்பவும்* என்பதைத் தட்டவும்.",
      order_received: "✅ *ஆர்டர் கோரிக்கை பெறப்பட்டது.*\nகுறிப்பு எண்: {ref}\nடிராக்கிங் ID: {id}\n\nபரிசோதனை, இறுதிக் கட்டணம் மற்றும் மாதிரி சேகரிப்பை உறுதிசெய்ய எங்கள் முன் மேசை ஒரு வேலை நாளுக்குள் உங்களை அழைக்கும். அதுவரை எந்தக் கட்டணமும் வசூலிக்கப்படாது.",
      keep_pass: "உங்கள் ஆர்டர் பாஸை வைத்திருங்கள். அதில் உங்கள் டிராக்கிங் ID மற்றும் ஆர்டர் நிலை உள்ளது.",
      updates_here: "உங்கள் ஆர்டர் முன்னேறும்போது இங்கே தகவல் அனுப்புவோம்.",
      photo_ok: "📎 நன்றி. உங்கள் மருத்துவரின் பரிந்துரைப் படிவம் கிடைத்தது. எங்கள் குழு அதைப் படித்து சரியான பரிசோதனைகளை உங்களுடன் உறுதிசெய்யும்.",
      ask_test: "பரிசோதனையின் பெயர், ஜீன் அல்லது புற்றுநோய் வகையை ஆங்கிலத்தில் தட்டச்சு செய்யுங்கள் (எ.கா. *EGFR*, *BRCA* அல்லது *breast*).\nஉங்கள் மருத்துவரின் பரிந்துரைப் படிவத்தின் புகைப்படத்தையும் அனுப்பலாம்.",
      your_orders: "இந்த எண்ணிலிருந்து உங்கள் ஆர்டர்கள் மற்றும் விண்ணப்பங்கள்:", choose_order: "தேர்வு செய்க", your_orders_title: "உங்களுடையவை",
      ask_id: "உங்கள் டிராக்கிங் ID (பரிசோதனைக்கு *PT-*, Academia-வுக்கு *AP-* என்று தொடங்கும்) அல்லது ஆர்டர் குறிப்பு எண்ணை (*PO-* என்று தொடங்கும்) அனுப்புங்கள்.",
      ask_pin: "உங்கள் 6 இலக்க PIN குறியீட்டை அனுப்புங்கள்.",
      ask_pay: "உங்கள் ஆர்டர் குறிப்பு எண் (PO-…) அல்லது டிராக்கிங் ID (PT-…) அனுப்புங்கள். கட்டணம் உறுதியானதும் பாதுகாப்பான கட்டண இணைப்பை அனுப்புவோம்.",
      ac_head: "*Pôlche Academia* · படிப்புகள்", ac_full: "முழு சான்றிதழ் படிப்பு",
      ac_note: "கட்டணம் ஆன்லைன் விண்ணப்பத்தின் கடைசிப் படியில் காட்டப்படும். ஒவ்வொரு வகுப்பிலும் இடங்கள் குறைவு. தகுதியான மாணவர்களுக்கு உதவித்தொகை உண்டு.",
      ac_read: "ஒவ்வொரு படிப்பைப் பற்றியும் படித்து ஆன்லைனில் விண்ணப்பிக்கவும்.", ac_seats_q: "இடங்கள் உள்ளதா எனப் பார்க்கவா, அல்லது விண்ணப்ப நிலையை அறியவா?",
      seats_ack: "நன்றி. இடங்கள் பற்றி Pôlche Academia இங்கே பதிலளிக்கும். மீண்டும் மெனுவுக்குச் செல்ல *menu* என்று தட்டச்சு செய்யுங்கள்.",
      more: "மற்றொரு பரிசோதனையின் பெயர், ஜீன் அல்லது புற்றுநோய் வகையை ஆங்கிலத்தில் தட்டச்சு செய்யுங்கள்.",
      cleared: "உங்கள் பட்டியல் காலியாக உள்ளது. மீண்டும் தொடங்க பரிசோதனையின் பெயரைத் தட்டச்சு செய்யுங்கள்.",
      need_one: "குறைந்தது ஒரு பரிசோதனையைத் தேர்வு செய்யுங்கள், அல்லது மருத்துவரின் பரிந்துரைப் படிவத்தின் புகைப்படத்தை அனுப்புங்கள்.",
      form_intro: "அடுத்து: நோயாளி விவரங்கள் மற்றும் ஒப்புதல். சுமார் இரண்டு நிமிடங்கள் ஆகும்.",
      added: "சேர்க்கப்பட்டது. உங்கள் பரிசோதனைகள்:\n{list}\n\nஆர்டர் செய்யும்போது கட்டணத்தைக் காண்பீர்கள்.",
      price_title: "*கட்டணம்*", price_total: "*மொத்தம்: {total}*", price_unit_note: "மார்க்கர் கணக்கில் கட்டணம் உள்ள பரிசோதனைகள், மார்க்கர் எண்ணிக்கை தெரிந்ததும் சேர்க்கப்படும்.", price_extra: "தேவைப்பட்டால் வீட்டு சேகரிப்பு அல்லது கூரியர் கட்டணம், சேகரிப்புக்கு முன் உங்களுடன் ஒப்புக்கொண்டு சேர்க்கப்படும்.",
      ask_team_ack: "பரவாயில்லை. உங்கள் மருத்துவர் எழுதிய பரிசோதனையின் பெயரைச் சொல்லுங்கள், அல்லது பரிந்துரைப் படிவத்தின் புகைப்படத்தை அனுப்புங்கள். எங்கள் குழு இங்கே பதிலளிக்கும்.",
      medical: "WhatsApp-இல் நாங்கள் மருத்துவ ஆலோசனை வழங்க முடியாது. உங்கள் அறிகுறிகள், முடிவுகள் மற்றும் சிகிச்சை பற்றி உங்கள் மருத்துவரிடம் பேசுங்கள். பரிசோதனைகள், மாதிரிகள், கட்டணம் மற்றும் அறிக்கைகளில் எங்கள் குழு உதவும்.",
      not_found: "அதைக் கண்டுபிடிக்க முடியவில்லை. டிராக்கிங் ID (PT- அல்லது AP- என்று தொடங்கும்) அல்லது குறிப்பு எண்ணை (PO- என்று தொடங்கும்) சரிபார்க்கவும். குறிப்பு எண் ஆர்டர் செய்த மொபைல் எண்ணிலிருந்து மட்டுமே வேலை செய்யும்.",
      already_paid: "ஆர்டர் {ref}-க்கு ஏற்கனவே கட்டணம் செலுத்தப்பட்டது. நன்றி.",
      pay_text: "ஆர்டர் {ref}-க்கான {amount}-ஐ UPI, கார்டு அல்லது நெட் பேங்கிங் மூலம் பாதுகாப்பாகச் செலுத்துங்கள்.",
      not_priced: "ஆர்டர் {ref}-க்கான இறுதிக் கட்டணம் இன்னும் உறுதியாகவில்லை. உறுதியானதும் கட்டண இணைப்பை அனுப்புவோம்.",
      bad_pin: "இது PIN குறியீடு போல் இல்லை. 6 இலக்கங்களை அனுப்புங்கள், எ.கா. 625006.",
      pin_unknown: "PIN குறியீடு {pin} கிடைக்கவில்லை. சரிபார்த்து மீண்டும் அனுப்புங்கள், அல்லது எங்கள் குழுவிடம் கேளுங்கள்.",
      pin_yes: "✅ *{place}*-இல் மாதிரிகளைச் சேகரிக்கிறோம்.\n\n*{point}*\n{address}{hours}\n\nமருத்துவரின் பரிந்துரைப் படிவம், புகைப்பட அடையாள அட்டை மற்றும் முந்தைய அறிக்கைகளைக் கொண்டு வாருங்கள்.",
      open: "\nதிறந்திருக்கும் நேரம்: ", directions: "சேகரிப்பு மையத்துக்கான வழி.", order_now: "இப்போது ஆர்டர் செய்ய விரும்புகிறீர்களா?",
      pin_no: "{area}-இல் இன்னும் மாதிரி சேகரிப்பு இல்லை. மாதிரியை எடுத்துச் செல்வது அல்லது அருகிலுள்ள மையம் பற்றி எங்கள் முன் மேசை இங்கே தகவல் அனுப்பும்.",
      search_none: "“{q}” கிடைக்கவில்லை. ஒரு ஜீன் (EGFR), புற்றுநோய் வகை (breast) அல்லது மாதிரி (blood) என ஆங்கிலத்தில் முயலுங்கள், அல்லது எங்கள் குழுவிடம் கேளுங்கள்.",
      search_found: "“{q}”-க்கு {n} பரிசோதனைகள் கிடைத்தன. ஒன்றைத் தேர்வு செய்து சேர்க்கவும்.", test1: "", testN: "",
      see_tests: "பரிசோதனைகள்", tests_title: "பரிசோதனைகள்", from: "{price} முதல்", not_listed: "பட்டியலில் இல்லை", not_listed_d: "எங்கள் குழு உங்களுக்காகக் கண்டுபிடிக்கும்",
      pass_text: "உங்கள் பாஸ் மற்றும் முழு நிலை விவரம்.",
      t_order: "ஆர்டர்", t_patient: "நோயாளி", t_tests: "பரிசோதனைகள்", t_price: "உறுதியான கட்டணம்", t_paid: " (செலுத்தப்பட்டது)", t_report: "அறிக்கை எதிர்பார்ப்பு",
      t_app: "விண்ணப்பம்", t_student: "விண்ணப்பதாரர்", t_course: "படிப்பு", t_fee: "கட்டணம்", t_cancelled: "❌ ரத்து செய்யப்பட்டது", t_withdrawn: "❌ திரும்பப் பெறப்பட்டது",
      cancel_q: "இந்தப் பரிசோதனை இனி தேவையில்லையா? ஆர்டரை ரத்து செய்யலாம்.",
      cancel_q_paid: "ரத்து செய்ய வேண்டுமா? இந்த ஆர்டருக்குக் கட்டணம் செலுத்தப்பட்டதால், ரத்து மற்றும் பணம் திரும்பப் பெறுவதை எங்கள் முன் மேசை ஏற்பாடு செய்யும்.",
      cancel_confirm: "ஆர்டர் {ref} ({tests}) ரத்து செய்யவா? எப்போது வேண்டுமானாலும் மீண்டும் ஆர்டர் செய்யலாம்.",
      cancelled_ok: "ஆர்டர் {ref} ரத்து செய்யப்பட்டது. எந்தக் கட்டணமும் வசூலிக்கப்படவில்லை; நினைவூட்டல்கள் நிறுத்தப்பட்டன. எப்போது வேண்டுமானாலும் மீண்டும் ஆர்டர் செய்யலாம்.",
      cancel_paid: "ஆர்டர் {ref}-க்கு ஏற்கனவே கட்டணம் செலுத்தப்பட்டுள்ளது. ரத்து மற்றும் பணத்தைத் திரும்பப் பெறுவது பற்றி எங்கள் முன் மேசை இங்கே உங்களைத் தொடர்பு கொள்ளும்.",
      cancel_mismatch: "உங்கள் பாதுகாப்புக்காக, ஆர்டர் செய்த மொபைல் எண்ணிலிருந்து மட்டுமே ரத்து செய்ய முடியும். எங்களை அழையுங்கள் அல்லது இணையதளத்தின் Track பக்கத்தைப் பயன்படுத்துங்கள்.",
      cancel_already: "ஆர்டர் {ref} ஏற்கனவே ரத்து செய்யப்பட்டது.",
      cancel_too_late: "ஆர்டர் {ref}-க்கான மாதிரி ஏற்கனவே சேகரிக்கப்பட்டதால் இங்கே ரத்து செய்ய முடியாது. எங்கள் முன் மேசை உங்களைத் தொடர்பு கொள்ளும்.",
      kept: "சரி. ஆர்டர் {ref} தொடர்கிறது.",
      paid_ack: "நன்றி. எங்கள் பாதுகாப்பான இணைப்பின் மூலம் செலுத்திய கட்டணம் சில நிமிடங்களில் தானாகவே உறுதிசெய்யப்படும்; இங்கே உங்களுக்குத் தகவல் வரும். உங்கள் ஆர்டர் நிலையை எப்போது வேண்டுமானாலும் பார்க்கலாம்.",
      f_title: "ஆர்டர் விவரங்கள்", f_secure: "Pôlche Oncology · பாதுகாப்பான படிவம். {consent} மற்றும் {privacy} பார்க்கவும்.", f_consent: "ஒப்புதல்", f_privacy: "தனியுரிமை",
      f_choose: "தேர்வு செய்க…", f_optional: "(விருப்பத்தேர்வு)", f_send: "அனுப்பு", f_sent: "✓ ஆர்டர் விவரங்கள் அனுப்பப்பட்டன", f_add: "இவற்றைச் சேர்க்கவும்: {list}.",
      n_confirmed: "✅ *உங்கள் ஆர்டர் {ref} உறுதிசெய்யப்பட்டது.*\nபரிசோதனைகள்: {tests}{price}{collection}{report}\n\nகட்டணம் இந்தச் செய்தியில் மட்டுமே உறுதிசெய்யப்படுகிறது. ஏதேனும் தவறாகத் தோன்றினால், மாதிரி சேகரிப்புக்கு முன் இங்கே பதிலளியுங்கள்.",
      n_price: "\nஇறுதிக் கட்டணம்: ", n_collection: "\nமாதிரி சேகரிப்பு: ", n_report: "\nஅறிக்கை எதிர்பார்ப்பு: ",
      n_pay: "{amount}-ஐ UPI, கார்டு அல்லது நெட் பேங்கிங் மூலம் பாதுகாப்பாகச் செலுத்துங்கள்.",
      n_paid: "💳 ஆர்டர் {ref}-க்கான {amount} கட்டணம் பெறப்பட்டது. நன்றி. உங்கள் ரசீது தனியாக அனுப்பப்பட்டுள்ளது.",
      n_collected: "🧪 ஆர்டர் {ref}-க்கான உங்கள் மாதிரி சேகரிக்கப்பட்டு லேபிள் இடப்பட்டது.",
      n_at_lab: "🏥 ஆர்டர் {ref}-க்கான உங்கள் மாதிரி ஆய்வகத்தை அடைந்தது.",
      n_in_testing: "🔬 ஆர்டர் {ref}-க்கான பரிசோதனை தொடங்கியது.{report}", n_in_testing_report: " அறிக்கை எதிர்பார்ப்பு: {day}.",
      n_reported: "📄 ஆர்டர் {ref}-க்கான அறிக்கையை நோயியல் நிபுணர் சரிபார்த்து உங்களுக்கும் உங்கள் மருத்துவருக்கும் அனுப்பியுள்ளார். முடிவுகளைப் பற்றி உங்கள் மருத்துவரிடம் பேசுங்கள்.",
      n_report_caption: "ஆர்டர் {ref}-க்கான அறிக்கை",
      n_cancelled: "உங்கள் ஆர்டர் {ref} ரத்து செய்யப்பட்டது.", n_refund: " செலுத்திய தொகை 5 முதல் 7 வேலை நாட்களுக்குள் அதே முறையில் திருப்பி அளிக்கப்படும்.",
      n_update: "உங்கள் ஆர்டர் {ref} புதுப்பிக்கப்பட்டது: {status}.",
      n_reminder: "⏰ *கட்டண நினைவூட்டல்*\nஆர்டர் {ref} ({tests})-க்கான {amount} கட்டணம் இன்னும் செலுத்தப்படவில்லை. மாதிரி சேகரிப்பை பதிவு செய்ய கட்டணம் செலுத்துங்கள்.",
      a_seat: "🎓 *{course}*{batch} படிப்பில் உங்களுக்காக ஒரு இடம் ஒதுக்கப்பட்டுள்ளது.\nகட்டணம்: *{total}*{gstnote}. இடத்தை உறுதிசெய்ய கட்டணம் செலுத்துங்கள்.",
      a_pay: "{total}-ஐ (GST உட்பட) UPI, கார்டு அல்லது நெட் பேங்கிங் மூலம் பாதுகாப்பாகச் செலுத்துங்கள்.",
      a_paid: "💳 *{course}* படிப்புக்கான {total}{gstnote} பெறப்பட்டது. நன்றி.", a_receipt: "உங்கள் ரசீது தயார்.", a_receipt_email: " உங்கள் ரசீது மின்னஞ்சலில் அனுப்பப்பட்டுள்ளது.",
      a_enrolled: "🎓 *{course}* படிப்பில் நீங்கள் சேர்க்கப்பட்டுள்ளீர்கள். படிப்பு தொடங்கும் முன் இணைவதற்கான விவரங்கள் அனுப்பப்படும்.",
      a_completed: "🎉 *{course}* படிப்பை நிறைவு செய்ததற்கு வாழ்த்துகள். Prof. Philip Beer மற்றும் Prof. Malayappan Shridhar கையெழுத்திட்ட படிப்பு நிறைவுச் சான்றிதழை இப்போது கோரலாம்.",
      a_cert: "📜 *{course}* படிப்புக்கான உங்கள் சான்றிதழ் வழங்கப்பட்டது.\nசான்றிதழ் எண்: {code}\nஎங்கள் சரிபார்ப்புப் பக்கத்தில் யார் வேண்டுமானாலும் சரிபார்க்கலாம்.",
      a_withdrawn: "உங்கள் விண்ணப்பம் {ref} திரும்பப் பெறப்பட்டது. செலுத்திய கட்டணம் எங்கள் பணத்திருப்பக் கொள்கைப்படி கையாளப்படும்.",
      a_update: "உங்கள் விண்ணப்பம் {ref} புதுப்பிக்கப்பட்டது: {status}.",
      b_order: "பரிசோதனை ஆர்டர்", b_menu: "மெனு", b_track: "ஆர்டர் நிலை", b_view_pass: "ஆர்டர் பாஸ்", b_continue: "தொடரவும்", b_add_test: "பரிசோதனை சேர்க்க",
      b_courses: "படிப்புகள், கட்டணம்", b_seats: "இடங்கள் உள்ளதா?", b_track_app: "விண்ணப்ப நிலை", b_more: "மேலும் சேர்க்க", b_clear: "பட்டியலை அழி",
      b_fill: "விவரங்களை நிரப்பவும்", b_talk: "எங்களுடன் பேச", b_try: "மீண்டும் முயல", b_pay: "பணம் செலுத்த", b_directions: "வழி", b_ask: "குழுவிடம் கேட்க",
      b_cancel: "ஆர்டரை ரத்து செய்", b_yes_cancel: "ஆம், ரத்து செய்", b_keep: "ஆர்டர் தொடரட்டும்", b_refund: "ரத்து, பணம் திரும்ப", b_view: "ஆர்டரைப் பார்க்க",
      b_receipt: "ரசீதைப் பார்க்க", b_cert: "சான்றிதழ் கோர", b_verify: "சான்றிதழ் சரிபார்க்க", b_view_app: "விண்ணப்பம் பார்க்க",
      n_feedback: "ஆர்டர் {ref}-க்கு Pôlche-ஐத் தேர்ந்தெடுத்ததற்கு நன்றி. எங்கள் சேவை எப்படி இருந்தது? எங்கள் சேவை பற்றிய இரண்டு சிறிய கேள்விகள் (உங்கள் முடிவுகள் பற்றி அல்ல), ஒரு நிமிடத்திற்குள். உங்கள் பதில்கள் எங்களை மேம்படுத்த உதவும்.",
      b_feedback: "கருத்து தெரிவிக்க"
    }
  };
  var UNIT_TEXT = { ta: { "per marker": "ஒரு மார்க்கருக்கு", "per session": "ஒரு அமர்வுக்கு" } };
  function unitText(u, lang) { var t = UNIT_TEXT[langOf(lang)]; return (t && t[u]) || u; }
  function tr(lang, key, vars) {
    var L = TXT[langOf(lang)] || TXT.en, s = L[key] != null ? L[key] : TXT.en[key];
    if (s == null) return key;
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? vars[k] : ""; });
  }

  var MENU = [
    ["m_order",    { en: ["Order a test", "Search tests and book a sample collection"], ta: ["பரிசோதனை ஆர்டர்", "பரிசோதனைகளைத் தேடி மாதிரி சேகரிப்பைப் பதிவு செய்ய"] }],
    ["m_track",    { en: ["Track my order", "Order or application status, payment, report"], ta: ["ஆர்டர் / விண்ணப்ப நிலை", "நிலை, கட்டணம், அறிக்கை"] }],
    ["m_pin",      { en: ["Find a collection point", "Send your PIN code"], ta: ["சேகரிப்பு மையம்", "உங்கள் PIN குறியீட்டை அனுப்புங்கள்"] }],
    ["m_pay",      { en: ["Pay a bill", "Secure payment by UPI, card or net banking"], ta: ["கட்டணம் செலுத்த", "UPI, கார்டு, நெட் பேங்கிங் மூலம்"] }],
    ["m_academia", { en: ["Pôlche Academia", "Courses and seats"], ta: ["Pôlche Academia", "Courses and seats"] }],
    ["m_human",    { en: ["Talk to the front desk", "A team member replies in working hours"], ta: ["முன் மேசையுடன் பேச", "பணி நேரத்தில் எங்கள் குழு பதிலளிக்கும்"] }],
    ["m_lang",     { en: ["தமிழில் தொடர", "Continue in Tamil"], ta: ["Continue in English", "ஆங்கிலத்துக்கு மாற"] }]
  ];
  function menuRows(lang) { return MENU.filter(function (m) { return m[0] !== "m_lang" || ON.ta; }).map(function (m) { var t = m[1][langOf(lang)] || m[1].en; return { id: m[0], title: t[0], description: t[1] }; }); }

  /* ---------- WhatsApp: message shapes ---------- */
  function text(t) { return { type: "text", text: t }; }
  function buttons(t, list) { return { type: "buttons", text: t, buttons: list.slice(0, 3).map(function (b) { return { id: b[0], title: b[1].slice(0, 20) }; }) }; }
  function cta(t, title, url) { return { type: "cta", text: t, title: title.slice(0, 20), url: url }; }
  function list(t, button, sections) { return { type: "list", text: t, button: button.slice(0, 20), sections: sections }; }

  /* Timeline as WhatsApp text */
  function timelineText(v, lang) {
    lang = v && v.kind === "application" ? "en" : langOf(lang || v.lang);   // Academia: English only
    var done = {}; (v.timeline || []).forEach(function (e) { done[e.status] = e; });
    var lines;
    if (v.kind === "application") {
      lines = ["*" + tr(lang, "t_app") + " " + v.ref + "*", tr(lang, "t_student") + ": " + v.name, tr(lang, "t_course") + ": " + v.course + (v.batch ? " · " + v.batch : "") + (v.site ? " · " + v.site : ""), ""];
      if (v.status === "withdrawn") lines.push(tr(lang, "t_withdrawn"));
      else APP_STATUSES.forEach(function (s) { var e = done[s.id]; lines.push((e ? "✅ " : "▫️ ") + appStatusInfo(s.id, lang).label + (e ? " · " + fmtDate(e.at, lang) : "")); });
      if (v.fee != null) lines.push("", tr(lang, "t_fee") + ": " + money(v.fee, v.currency) + (v.gst ? " + GST = " + money(v.fee_total, v.currency) : "") + (v.paid ? tr(lang, "t_paid") : ""));
      if (v.certificate_code) lines.push("📜 " + v.certificate_code);
      return lines.join("\n");
    }
    lines = ["*" + tr(lang, "t_order") + " " + v.ref + "*", tr(lang, "t_patient") + ": " + v.name, tr(lang, "t_tests") + ": " + v.tests, ""];
    if (v.status === "cancelled") lines.push(tr(lang, "t_cancelled"));
    else STATUSES.forEach(function (s) { var e = done[s.id]; lines.push((e ? "✅ " : "▫️ ") + statusInfo(s.id, lang).label + (e ? " · " + fmtDate(e.at, lang) : "")); });
    if (v.price != null) lines.push("", tr(lang, "t_price") + ": " + rupees(v.price) + (v.paid ? tr(lang, "t_paid") : ""));
    if (v.expected_report) lines.push(tr(lang, "t_report") + ": " + fmtDay(v.expected_report, lang));
    return lines.join("\n");
  }

  /* Messages sent when staff move an order or application on (and the daily payment reminder).
     cfg: { siteUrl, lang } — lang overrides the language saved with the order. */
  function notification(v, status, cfg) {
    cfg = cfg || {};
    var lang = v.kind === "application" ? "en" : langOf(cfg.lang || v.lang), base = cfg.siteUrl || "";
    var trackUrl = trackLink(base, v.tracking_id, lang);
    var T = function (k, x) { return tr(lang, k, x); };
    if (v.kind === "application") {
      var A = { ref: v.ref, course: v.course, fee: money(v.fee, v.currency), gst: money(v.gst, v.currency), total: money(v.fee_total, v.currency), gstnote: v.gst ? " (" + money(v.fee, v.currency) + " + GST " + money(v.gst, v.currency) + ")" : "", batch: v.batch ? " (" + v.batch + ")" : "", code: v.certificate_code || "" };
      switch (status) {
        case "seat_offered":
          var so = [text(T("a_seat", A))];
          if (v.pay_url && !v.paid) so.push(cta(T("a_pay", A), T("b_pay"), v.pay_url));
          return so;
        case "paid": return v.receipt_url ? [cta(T("a_paid", A) + " " + T("a_receipt"), T("b_receipt"), v.receipt_url)] : [text(T("a_paid", A) + T("a_receipt_email"))];
        case "enrolled": return [text(T("a_enrolled", A))];
        case "completed": return [cta(T("a_completed", A), T("b_cert"), base + "certificate.html#t=" + encodeURIComponent(v.tracking_id))];
        case "certificate_issued": return [cta(T("a_cert", A), T("b_verify"), base + "verify.html#c=" + encodeURIComponent(v.certificate_code || ""))];
        case "withdrawn": return [text(T("a_withdrawn", A))];
        case "feedback": return v.feedback_url ? [cta(T("a_feedback", A), T("b_feedback"), v.feedback_url)] : [];
        default: return [cta(T("a_update", { ref: v.ref, status: appStatusInfo(status, lang).label }), T("b_view_app"), trackUrl)];
      }
    }
    var O = { ref: v.ref, tests: v.tests, amount: rupees(v.price) };
    switch (status) {
      case "confirmed":
        var out = [text(T("n_confirmed", { ref: v.ref, tests: v.tests,
          price: v.price != null ? T("n_price") + rupees(v.price) : "",
          collection: v.collection ? T("n_collection") + v.collection : "",
          report: v.expected_report ? T("n_report") + fmtDay(v.expected_report, lang) : "" }))];
        if (v.pay_url && !v.paid) out.push(cta(T("n_pay", O), T("b_pay"), v.pay_url));
        return out;
      case "reminder":
        if (v.status !== "confirmed" || v.paid) return [];
        var r = [v.pay_url ? cta(T("n_reminder", O), T("b_pay"), v.pay_url) : text(T("n_reminder", O))];
        r.push(buttons(T("cancel_q"), [["c_ask_" + v.tracking_id, T("b_cancel")], ["m_human", T("b_talk")]]));
        return r;
      case "paid": return [text(T("n_paid", O))];
      case "collected": return [text(T("n_collected", O))];
      case "at_lab": return [text(T("n_at_lab", O))];
      case "in_testing": return [text(T("n_in_testing", { ref: v.ref, report: v.expected_report ? T("n_in_testing_report", { day: fmtDay(v.expected_report, lang) }) : "" }))];
      case "reported": return [text(T("n_reported", O)),
        { type: "document", filename: "Polche_Report_" + v.ref + ".pdf", caption: T("n_report_caption", O) }];
      case "cancelled": return [text(T("n_cancelled", O) + (v.was_paid ? T("n_refund") : ""))];
      case "feedback": return v.feedback_url ? [cta(T("n_feedback", O), T("b_feedback"), v.feedback_url)] : [];
      default: return [cta(T("n_update", { ref: v.ref, status: statusInfo(status, lang).label }), T("b_view"), trackUrl)];
    }
  }

  var MEDICAL_Q = /\b(what does (my|the|this) (report|result)|what do (my|the) results|(is|are) (it|this|that|my report|the report|my result|the result|my results|the results) (serious|bad|good|normal|cancer|dangerous|curable)|do i have|am i (going to|ok|okay|dying)|will i (die|survive|be ok)|(report|result)s? (says?|shows?|is|came) (positive|negative|abnormal)|(positive|negative) (report|result)|what next|(should|can|must) i (take|start|stop|have) (the |my |a |this )?(drug|medicine|tablet|chemo|treatment|surgery|radiation|therapy)|how long (will|do|can) (i|he|she|they) (live|survive)|life expectancy|treatment (for|options)|which (drug|medicine|treatment)|side effects?|is (there )?a cure|can (it|this|cancer) be cured|survival (rate|chance)s?|stage (i|ii|iii|iv|[1-4])\b.*\?|prognosis|what does (positive|negative|it|this|that|mutation|.{1,30}) mean|what should (i|we) do|can (i|he|she|we) take \w+|is (it|this) cancer|do i need (chemo|surgery|treatment)|is (my|the) (report|result)s? (normal|ok|okay))/i;
  var MEDICAL_TA = /(புற்றுநோய்|கேன்சர்|கான்சர்).*(இருக்க|உள்ளத|வந்திருக்க)|(ரிப்போர்ட்|அறிக்கை|முடிவு|ரிசல்ட்).*(சீரியஸ|ஆபத்|அர்த்தம்|நல்லத|கெட்டத|பாசிட்டிவ|நெகட்டிவ|பயப்பட)|என்ன சிகிச்சை|எந்த மருந்து|மருந்து.*(எடுக்கலாம|சாப்பிடலாம|நிறுத்தலாம)|குணமாகும|எவ்வளவு (நாள்|காலம்)|பக்க விளைவு|புற்றுநோயா|கேன்சரா|கான்சரா|கீமோ|நார்மலா|என்ன சொல்லுது|என்ன அர்த்தம்|ஆபரேஷன் (வேண்டுமா|தேவையா)/;
  var GREETING = /^\s*(hi+|hello|hey|vanakkam|namaste|menu|start|main menu|hai)\b|^\s*(வணக்கம்|ஹாய்|ஹலோ|மெனு)/i;
  var TAMIL_SCRIPT = /[஀-௿]/;

  /* createBot(deps): deps = { api, tests, places, courses, cfg }
     api: createOrder(row) -> {ref, tracking_id}; track({tracking_id}|{ref, phone}) -> public view (order or application) or null;
          ordersForPhone(phone) -> [public view]; lookupPin(pin) -> {district, state} or null; requestHuman(phone, reason);
          cancelOrder({tracking_id, phone, by, channel}) -> {ok:true, view} | {ok:false, reason, view?} */
  function createBot(deps) {
    var api = deps.api, cfg = deps.cfg || {};
    var site = cfg.siteUrl || "";

    function menu(lang, greet) {
      return [list((greet ? tr(lang, "welcome") : "") + tr(lang, "how"), tr(lang, "choose"), [{ title: "Pôlche", rows: menuRows(lang) }])];
    }
    function cartText(cart) { return cart.map(function (t, i) { return (i + 1) + ". " + t.name; }).join("\n"); }   // no prices before the order is placed
    /* The price, sent once the order is saved (quote from the database: lines, total, has_unit_prices) */
    function priceText(q, lang) {
      if (!q || !q.lines || !q.lines.length) return "";
      return [tr(lang, "price_title")].concat(q.lines.map(function (l) { return "• " + l.name + ": " + rupees(l.price) + (l.unit ? " " + unitText(l.unit, lang) : ""); }),
        [tr(lang, "price_total", { total: rupees(q.total) })], q.has_unit_prices ? [tr(lang, "price_unit_note")] : [], ["", tr(lang, "price_extra")]).join("\n");
    }

    function showTrack(v, lang, retry) {
      if (!v) return [buttons(tr(lang, "not_found"), [[retry || "m_track", tr(lang, "b_try")], ["m_human", tr(lang, "b_talk")], ["menu", tr(lang, "b_menu")]])];
      var out = [text(timelineText(v, lang))], pass = trackLink(site, v.tracking_id, lang);
      if (v.kind === "application") {
        lang = "en";   // Academia: English only
        if (["applied", "new", "seat_offered"].indexOf(v.status) !== -1 && v.pay_url && !v.paid) out.push(cta(tr(lang, "a_pay", { total: money(v.fee_total, v.currency) }), tr(lang, "b_pay"), v.pay_url));
        if (v.receipt_url) out.push(cta(tr(lang, "a_receipt"), tr(lang, "b_receipt"), v.receipt_url));
        if (v.certificate_code) out.push(cta("📜 " + v.certificate_code, tr(lang, "b_verify"), site + "verify.html#c=" + encodeURIComponent(v.certificate_code)));
        if (v.can_request_certificate) out.push(cta(tr(lang, "a_completed", { course: v.course }), tr(lang, "b_cert"), site + "certificate.html#t=" + encodeURIComponent(v.tracking_id)));
        out.push(cta(tr(lang, "pass_text"), tr(lang, "b_view_app"), pass));
        return out;
      }
      if (v.status === "confirmed" && v.pay_url && !v.paid) out.push(cta(tr(lang, "n_pay", { amount: rupees(v.price) }), tr(lang, "b_pay"), v.pay_url));
      out.push(cta(tr(lang, "pass_text"), tr(lang, "b_view_pass"), pass));
      if (v.can_cancel) out.push(buttons(tr(lang, "cancel_q"), [["c_ask_" + v.tracking_id, tr(lang, "b_cancel")], ["menu", tr(lang, "b_menu")]]));
      else if (v.was_paid && v.status !== "cancelled" && v.status !== "reported") out.push(buttons(tr(lang, "cancel_q_paid"), [["c_refund_" + v.tracking_id, tr(lang, "b_refund")], ["menu", tr(lang, "b_menu")]]));
      return out;
    }

    async function handle(session, msg) {
      session = session || {};
      session.cart = session.cart || [];
      var t = msg.type === "text" ? String(msg.text || "").trim() : "";
      var id = msg.type === "interactive" ? msg.id : "";

      // While a team member has the chat, the bot stays quiet; only "menu" brings it back
      if (session.mode === "human") {
        if (id === "menu" || /^\s*((main )?menu|மெனு)\s*$/i.test(t)) { session.mode = "bot"; session.state = "idle"; return { session: session, replies: menu(session.lang, false) }; }
        return { session: session, replies: [] };
      }
      // Language: English by default; Tamil when chosen or when the person writes in Tamil
      if (!session.lang) session.lang = "en";
      if (!ON.ta) session.lang = "en";   // only English is switched on
      if (ON.ta && TAMIL_SCRIPT.test(t) && session.lang !== "ta" && !/^\s*english\s*$/i.test(t)) session.lang = "ta"; // writing in Tamil means replying in Tamil
      if (ON.ta && (id === "m_lang" || /^\s*(tamil|தமிழ்)\s*$/i.test(t) || /^\s*english\s*$/i.test(t))) {
        session.lang = id === "m_lang" ? (session.lang === "ta" ? "en" : "ta") : (/english/i.test(t) ? "en" : "ta");
        session.state = "idle";
        return { session: session, replies: [text(tr(session.lang, "lang_set"))].concat(menu(session.lang, false)) };
      }
      var L = session.lang;
      var T = function (k, x) { return tr(L, k, x); };

      if (GREETING.test(t) || id === "menu") { session.mode = "bot"; session.state = "idle"; return { session: session, replies: menu(L, GREETING.test(t)) }; }
      // "I have paid": Razorpay confirms payments by itself, so point to the order status
      if (!id && /^(i )?(have |'ve |’ve )?paid\b|^i'?ve paid|^i’ve paid|payment (is )?(done|made|sent|completed)|பணம் (கட்டி|அனுப்பி|செலுத்தி)|கட்டிட்டேன்|செலுத்திவிட்டேன்/i.test(t)) {
        return { session: session, replies: [buttons(T("paid_ack"), [["m_track", T("b_track")], ["m_human", T("b_talk")], ["menu", T("b_menu")]])] };
      }
      // Typed menu titles, in any language
      var ALIAS = { "ஆர்டர் நிலை": "m_track", "விண்ணப்ப நிலை": "m_track", "நிலை": "m_track", "கட்டணம்": "m_pay", "ஆர்டர்": "m_order", "சேகரிப்பு மையம்": "m_pin", "படிப்புகள்": "m_academia" };
      if (!id && t && ALIAS[t.trim()]) id = ALIAS[t.trim()];
      if (!id && t) { var tl = t.toLowerCase(); MENU.forEach(function (m) { Object.keys(m[1]).forEach(function (k) { if (m[1][k][0].toLowerCase() === tl) id = m[0]; }); }); }
      if (id === "m_lang" && ON.ta) { session.lang = /english/i.test(t) ? "en" : "ta"; session.state = "idle"; return { session: session, replies: [text(tr(session.lang, "lang_set"))].concat(menu(session.lang, false)) }; }
      // Typed versions of the menu choices
      if (!id && t) {
        if (/^(track|status|where is)\b.*\b(order|application)\b|^track\b/i.test(t) && !findTrackingId(t) && !findRef(t)) id = "m_track";
        else if (/^(pay|payment)\b/i.test(t) && !findTrackingId(t) && !findRef(t)) id = "m_pay";
        else if (/^(order|book)( a)? test\b/i.test(t)) id = "m_order";
        else if (/^(collection point|pin ?code|find a collection)/i.test(t)) id = "m_pin";
        else if (/^(academia|courses?)\b/i.test(t)) id = "m_academia";
        else if (/^cancel\b/i.test(t) && !findTrackingId(t)) id = "m_track";
      }
      if (/^(agent|human|talk|front desk|call me)\b/i.test(t) || id === "m_human") {
        session.mode = "human"; session.state = "idle";
        await api.requestHuman(session.phone, "Asked for the front desk");
        return { session: session, replies: [text(T("human_ack"))] };
      }

      // Flow (form) submitted
      if (msg.type === "flow" && msg.flow === "order") {
        if (session.state !== "order_form" || (!session.cart.length && !session.photo)) {
          return { session: session, replies: [buttons(T("form_used"), [["m_order", T("b_order")], ["menu", T("b_menu")]])] };
        }
        var problems = validateOrderForm(msg.data || {}, L);
        if (problems.length) return { session: session, replies: [text(T("form_check", { list: problems.join(", ") }))] };
        var row = orderRowFromForm(msg.data || {}, session.cart, session);
        var res = await api.createOrder(row);
        session.cart = []; session.photo = false; session.state = "idle";
        session.last_tracking_id = res.tracking_id;
        return { session: session, replies: [
          text(T("order_received", { ref: res.ref, id: res.tracking_id }))
        ].concat(priceText(res.quote, L) ? [text(priceText(res.quote, L))] : [], [
          cta(T("keep_pass"), T("b_view_pass"), trackLink(site, res.tracking_id, L)),
          buttons(T("updates_here"), [["m_track", T("b_track")], ["menu", T("b_menu")]])
        ]) };
      }

      // Photo of the doctor's request form
      if (msg.type === "image") {
        session.photo = true; session.state = session.state === "order_cart" ? "order_cart" : "order_search";
        return { session: session, replies: [buttons(T("photo_ok"), [["o_continue", T("b_continue")], ["m_order", T("b_add_test")], ["menu", T("b_menu")]])] };
      }

      // Cancelling an order
      if (id.indexOf("c_ask_") === 0) {
        var cv = await api.track({ tracking_id: id.slice(6) });
        if (!cv) return { session: session, replies: showTrack(null, L) };
        if (cv.status === "cancelled") return { session: session, replies: [text(T("cancel_already", { ref: cv.ref }))] };
        if (cv.was_paid) { await api.requestHuman(session.phone, "Cancellation and refund request for " + cv.ref); return { session: session, replies: [text(T("cancel_paid", { ref: cv.ref }))] }; }
        return { session: session, replies: [buttons(T("cancel_confirm", { ref: cv.ref, tests: cv.tests }), [["c_yes_" + cv.tracking_id, T("b_yes_cancel")], ["c_keep_" + cv.tracking_id, T("b_keep")]])] };
      }
      if (id.indexOf("c_keep_") === 0) {
        var kv = await api.track({ tracking_id: id.slice(7) });
        return { session: session, replies: [buttons(T("kept", { ref: kv ? kv.ref : "" }), [["m_track", T("b_track")], ["menu", T("b_menu")]])] };
      }
      if (id.indexOf("c_yes_") === 0 || id.indexOf("c_refund_") === 0) {
        var ctid = id.slice(id.indexOf("c_yes_") === 0 ? 6 : 9);
        var cr = await api.cancelOrder({ tracking_id: ctid, phone: session.phone, by: "patient", channel: "whatsapp" });
        var cref = (cr.view && cr.view.ref) || "";
        if (cr.ok) return { session: session, replies: [text(T("cancelled_ok", { ref: cref }))] };
        if (cr.reason === "paid") { await api.requestHuman(session.phone, "Cancellation and refund request for " + cref); return { session: session, replies: [text(T("cancel_paid", { ref: cref }))] }; }
        if (cr.reason === "too_late") { await api.requestHuman(session.phone, "Cancellation request after collection for " + cref); return { session: session, replies: [text(T("cancel_too_late", { ref: cref }))] }; }
        if (cr.reason === "already_cancelled") return { session: session, replies: [text(T("cancel_already", { ref: cref }))] };
        if (cr.reason === "phone_mismatch") return { session: session, replies: [text(T("cancel_mismatch"))] };
        return { session: session, replies: showTrack(null, L) };
      }

      // Menu choices and buttons
      if (id === "m_order") { session.state = "order_search"; return { session: session, replies: [text(T("ask_test"))] }; }
      if (id === "m_track") {
        var mine = await api.ordersForPhone(session.phone);
        if (mine && mine.length) {
          if (mine.length === 1) return { session: session, replies: showTrack(mine[0], L) };
          return { session: session, replies: [list(T("your_orders"), T("choose_order"), [{ title: T("your_orders_title"), rows: mine.slice(0, 10).map(function (v) {
            var label = v.kind === "application" ? appStatusInfo(v.status, L).label : statusInfo(v.status, L).label;
            return { id: "t_" + v.tracking_id, title: v.ref, description: (label + " · " + (v.kind === "application" ? v.course : v.tests)).slice(0, 72) };
          }) }])] };
        }
        session.state = "track_ask";
        return { session: session, replies: [text(T("ask_id"))] };
      }
      if (/^t_(PT|AP)-/.test(id)) return { session: session, replies: showTrack(await api.track({ tracking_id: id.slice(2) }), L) };
      if (id === "m_pin") { session.state = "pin_ask"; return { session: session, replies: [text(T("ask_pin"))] }; }
      if (id === "m_pay") { session.state = "pay_ask"; return { session: session, replies: [text(T("ask_pay"))] }; }
      if (id === "m_academia" || id === "a_info" || id === "a_seats") T = function (k, x) { return tr("en", k, x); };   // Academia: English only
      if (id === "m_academia" || id === "a_info") {
        var A = deps.courses, lines = [T("ac_head")];
        if (A) {   // course names only: fees are shown at the end of the online application
          A.programmes.forEach(function (p) { p.courses.forEach(function (c) { lines.push("• " + c.code + " " + c.title); }); lines.push("  " + T("ac_full") + ": " + p.title); });
          lines.push("• " + A.diploma.title);
          lines.push("• " + A.shortCourse.title);
          lines.push("", T("ac_note"));
        }
        return { session: session, replies: [text(lines.join("\n")), cta(T("ac_read"), T("b_courses"), site + "courses.html"),
          buttons(T("ac_seats_q"), [["a_seats", T("b_seats")], ["m_track", T("b_track_app")], ["menu", T("b_menu")]])] };
      }
      if (id === "a_seats") {
        session.mode = "human";
        await api.requestHuman(session.phone, "Academia: check seat availability");
        return { session: session, replies: [text(T("seats_ack"))] };
      }
      if (id === "o_more") { session.state = "order_search"; return { session: session, replies: [text(T("more"))] }; }
      if (id === "o_clear") { session.cart = []; session.photo = false; session.state = "order_search"; return { session: session, replies: [text(T("cleared"))] }; }
      if (id === "o_continue") {
        if (!session.cart.length && !session.photo) { session.state = "order_search"; return { session: session, replies: [text(T("need_one"))] }; }
        session.state = "order_form";
        return { session: session, replies: [{ type: "flow", flow: "order", lang: L, text: T("form_intro"), cta: T("b_fill"), fields: formFor(L), prefill: { phone: session.phone || "" } }] };
      }
      if (id.indexOf("o_add_") === 0) {
        var tid = id.slice(6), test = (deps.tests || []).filter(function (x) { return x.id === tid; })[0];
        if (test && !session.cart.some(function (c) { return c.id === tid; })) session.cart.push({ id: test.id, name: test.name });
        session.state = "order_cart";
        return { session: session, replies: [buttons(T("added", { list: cartText(session.cart, L) }), [["o_more", T("b_more")], ["o_continue", T("b_continue")], ["o_clear", T("b_clear")]])] };
      }
      if (id === "o_ask") {
        session.mode = "human"; await api.requestHuman(session.phone, "Test not found in menu");
        return { session: session, replies: [text(T("ask_team_ack"))] };
      }

      // Free text by state
      if (t) {
        if (MEDICAL_Q.test(t) || MEDICAL_TA.test(t)) {
          return { session: session, replies: [buttons(T("medical"), [["m_human", T("b_talk")], ["menu", T("b_menu")]])] };
        }
        var tid2 = findTrackingId(t), ref = findRef(t);
        if (tid2 || ref || ((session.state === "pay_ask" || session.state === "track_ask") && !/^\d{6}$/.test(t))) {
          var v = tid2 ? await api.track({ tracking_id: tid2 }) : ref ? await api.track({ ref: ref, phone: session.phone }) : null;
          var wasPay = session.state === "pay_ask"; session.state = "idle";
          if (wasPay && !v) return { session: session, replies: showTrack(null, L, "m_pay") };
          if (wasPay && v && v.kind !== "application") {
            if (v.paid) return { session: session, replies: [text(T("already_paid", { ref: v.ref }))] };
            if (v.pay_url) return { session: session, replies: [cta(T("pay_text", { amount: rupees(v.price), ref: v.ref }), T("b_pay"), v.pay_url)] };
            return { session: session, replies: [text(T("not_priced", { ref: v.ref }))] };
          }
          return { session: session, replies: showTrack(v, L) };
        }
        if (session.state === "pin_ask" || /^\d{6}$/.test(t)) {
          session.state = "idle";
          if (!/^[1-9]\d{5}$/.test(t)) return { session: session, replies: [text(T("bad_pin"))] };
          var loc = await api.lookupPin(t), m = loc ? placeFor(deps.places, loc.district, loc.state) : null;
          if (!loc) return { session: session, replies: [buttons(T("pin_unknown", { pin: t }), [["m_pin", T("b_try")], ["m_human", T("b_talk")], ["menu", T("b_menu")]])] };
          if (m && m.place.status === "yes" && m.place.points && m.place.points.length) {
            var pt = m.place.points[0];
            return { session: session, replies: [text(T("pin_yes", { place: m.place.name, point: pt.name, address: pt.address, hours: pt.hours ? T("open") + pt.hours : "" })),
              cta(T("directions"), T("b_directions"), pt.mapLink || site + "collection.html"), buttons(T("order_now"), [["m_order", T("b_order")], ["menu", T("b_menu")]])] };
          }
          await api.requestHuman(session.phone, "Collection outside network, PIN " + t + " (" + loc.district + ", " + loc.state + ")");
          return { session: session, replies: [buttons(T("pin_no", { area: loc.district + ", " + loc.state }), [["m_order", T("b_order")], ["menu", T("b_menu")]])] };
        }
        if (session.state === "order_search" || session.state === "order_cart") {
          var hits = searchTests(deps.tests, t, 9);
          if (!hits.length) return { session: session, replies: [buttons(T("search_none", { q: t }), [["o_ask", T("b_ask")], ["menu", T("b_menu")]])] };
          var rows = hits.map(function (h) { return { id: "o_add_" + h.id, title: h.name.length > 24 ? h.name.slice(0, 23) + "…" : h.name, description: (h.sample + " · " + h.cancer).slice(0, 72) }; });
          rows.push({ id: "o_ask", title: T("not_listed"), description: T("not_listed_d") });
          return { session: session, replies: [list(T("search_found", { n: hits.length, tests: hits.length === 1 ? T("test1") : T("testN"), q: t }), T("see_tests"), [{ title: T("tests_title"), rows: rows }])] };
        }
      }
      // Anything else: show the menu
      session.state = "idle";
      return { session: session, replies: menu(L, false) };
    }

    return { handle: handle };
  }

  return {
    CONSENT_VERSION: CONSENT_VERSION, consentVersion: consentVersion, setLanguages: setLanguages, languages: function () { return Object.keys(ON); }, FORM_TEXT: FORM_TEXT, LANGS: LANGS, STATUSES: STATUSES, APP_STATUSES: APP_STATUSES,
    statusInfo: statusInfo, statusIndex: statusIndex, appStatusInfo: appStatusInfo, appStatusIndex: appStatusIndex,
    makeTrackingId: makeTrackingId, normalizeTrackingId: normalizeTrackingId, kindOf: kindOf, trackPage: trackPage, trackLink: trackLink, makeRef: makeRef, findRef: findRef, findTrackingId: findTrackingId,
    makeCertificateCode: makeCertificateCode, normalizeCertificateCode: normalizeCertificateCode,
    maskName: maskName, maskPhone: maskPhone, samePhone: samePhone, rupees: rupees, money: money, fmtDate: fmtDate, fmtDay: fmtDay,
    publicView: publicView, publicApplicationView: publicApplicationView, searchTests: searchTests, placeFor: placeFor,
    ORDER_FORM: ORDER_FORM, formFor: formFor, orderRowFromForm: orderRowFromForm, validateOrderForm: validateOrderForm, phoneDigits: phoneDigits,
    notification: notification, timelineText: timelineText, tr: tr, langOf: langOf, withGst: withGst, unitText: unitText, createBot: createBot
  };
});
