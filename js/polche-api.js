/* Pôlche data: demo store (preview) or the real database.
   In preview mode, or on the WhatsApp preview page, test orders, Academia
   applications, certificates, suggestions and partner enquiries live only
   in this browser so every journey can be tried before going live. */
(function () {
  "use strict";
  var C = window.POLCHE || {}, E = window.PolcheEngine;
  var KEY = "polche_demo_v1", mem = null, listeners = [];
  var EMPTY = function () { return { orders: [], events: [], handoffs: [], apps: [], appEvents: [], certs: [], certRequests: [], suggestions: [], partners: [] }; };

  function load() {
    var db = null;
    try { var s = window.localStorage.getItem(KEY); if (s) db = JSON.parse(s); } catch (e) {}
    db = db || mem || EMPTY();
    var e = EMPTY(); Object.keys(e).forEach(function (k) { if (!Array.isArray(db[k])) db[k] = e[k]; });
    return db;
  }
  function store(db) { mem = db; try { window.localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }
  function emit(evt) { listeners.forEach(function (fn) { try { fn(evt); } catch (e) {} }); }
  window.addEventListener("storage", function (e) { if (e.key === KEY) emit({ type: "sync" }); });
  function today(addDays) { var d = new Date(); d.setDate(d.getDate() + (addDays || 0)); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

  function view(db, o) { return E.publicView(o, db.events.filter(function (e) { return e.ref === o.ref; })); }
  function appView(db, a) {
    var cert = db.certs.filter(function (c) { return c.tracking_id === a.tracking_id && c.status === "valid"; })[0];
    return E.publicApplicationView(Object.assign({}, a, { certificate_code: cert ? cert.code : null }), db.appEvents.filter(function (e) { return e.ref === a.ref; }));
  }
  function findOrder(db, id) { return db.orders.filter(function (x) { return x.tracking_id === id; })[0]; }
  function findApp(db, id) { return db.apps.filter(function (x) { return x.tracking_id === id; })[0]; }
  function courseFee(codes) {
    var A = window.POLCHE_ACADEMIA, fee = 0, titles = [];
    if (!A) return { fee: null, title: codes };
    var all = [];
    A.programmes.forEach(function (p) { all.push({ code: p.code, title: p.title, fee: p.fee }); p.courses.forEach(function (c) { all.push(c); }); });
    all.push({ code: A.diploma.code, title: A.diploma.title, fee: A.diploma.fee }, { code: A.shortCourse.code, title: A.shortCourse.title, fee: A.shortCourse.fee });
    String(codes || "").split(/[,;\s]+/).filter(Boolean).forEach(function (c) { var m = all.filter(function (x) { return x.code === c; })[0]; if (m) { fee += m.fee; titles.push(m.title); } });
    return { fee: fee || null, title: titles.join(", ") || codes };
  }

  var demo = {
    isDemo: true,
    /* ---- test orders ---- */
    createOrder: async function (row) {
      var db = load(), now = new Date().toISOString();
      while (findOrder(db, row.tracking_id)) row.tracking_id = E.makeTrackingId("PT"); // never reuse a Tracking ID
      var o = Object.assign({}, row, { status: "requested", created_at: now, reminder_count: 0 });
      db.orders.push(o); db.events.push({ ref: o.ref, status: "requested", at: now });
      store(db); emit({ type: "created", order: o });
      return { ref: o.ref, tracking_id: o.tracking_id };
    },
    track: async function (q) {
      var db = load(), id = q.tracking_id && E.normalizeTrackingId(q.tracking_id);
      if (id && E.kindOf(id) === "application") { var a = findApp(db, id); return a ? appView(db, a) : null; }
      var ref = String(q.ref || "").toUpperCase().trim();
      if (!id && /^PA-/.test(ref)) { var a2 = db.apps.filter(function (x) { return x.ref === ref && E.samePhone(x.phone, q.phone); })[0]; return a2 ? appView(db, a2) : null; }
      var o = db.orders.filter(function (x) { return id ? x.tracking_id === id : (x.ref === ref && E.samePhone(x.phone, q.phone)); })[0];
      return o ? view(db, o) : null;
    },
    ordersForPhone: async function (phone) {
      var db = load();
      var mine = db.orders.filter(function (o) { return E.samePhone(o.phone, phone); }).map(function (o) { return [o.created_at, view(db, o)]; })
        .concat(db.apps.filter(function (a) { return E.samePhone(a.phone, phone); }).map(function (a) { return [a.created_at, appView(db, a)]; }));
      return mine.sort(function (a, b) { return a[0] < b[0] ? 1 : -1; }).map(function (x) { return x[1]; });
    },
    lookupPin: async function (pin) {
      try {
        var ctrl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 6000);
        var j = await fetch("https://api.postalpincode.in/pincode/" + pin, ctrl ? { signal: ctrl.signal } : {}).then(function (r) { return r.json(); });
        clearTimeout(t);
        var po = j && j[0] && j[0].PostOffice && j[0].PostOffice[0];
        if (po) return { district: po.District, state: po.State };
      } catch (e) {}
      return /^625/.test(pin) ? { district: "Madurai", state: "Tamil Nadu" } : null;
    },
    requestHuman: async function (phone, reason) { var db = load(); db.handoffs.push({ phone: phone, reason: reason, at: new Date().toISOString() }); store(db); },
    /* Cancel: the patient may cancel an unpaid order (from the order's phone, or with its last 4 digits);
       staff may cancel any order that is not yet reported. */
    cancelOrder: async function (q) {
      var db = load(), o = findOrder(db, E.normalizeTrackingId(q.tracking_id));
      if (!o) return { ok: false, reason: "not_found" };
      var v = view(db, o);
      if (o.status === "cancelled") return { ok: false, reason: "already_cancelled", view: v };
      if (q.by !== "staff") {
        var last4 = String(q.phone_last4 || "").replace(/\D/g, ""), d = String(o.phone || "").replace(/\D/g, "");
        var phoneOk = q.phone ? E.samePhone(o.phone, q.phone) : (last4.length === 4 && d.slice(-4) === last4);
        if (!phoneOk) return { ok: false, reason: "phone_mismatch" };
        if (v.was_paid) return { ok: false, reason: E.statusIndex(o.status) >= E.statusIndex("collected") ? "too_late" : "paid", view: v };
      } else if (o.status === "reported") return { ok: false, reason: "too_late", view: v };
      o.status = "cancelled"; o.cancelled_by = q.by === "staff" ? "staff" : "patient"; o.cancel_reason = q.reason || null;
      db.events.push({ ref: o.ref, status: "cancelled", at: new Date().toISOString() });
      store(db); v = view(db, o);
      emit({ type: "status", order: o, view: v, status: "cancelled", by: o.cancelled_by });
      return { ok: true, view: v };
    },
    /* Front desk actions, for the demo only */
    advance: function (trackingId, status, extra) {
      var db = load(), o = findOrder(db, trackingId);
      if (!o) return null;
      // Only move forward (or cancel); a repeated or backwards step is ignored
      if (o.status === "cancelled" || (status !== "cancelled" && E.statusIndex(status) <= E.statusIndex(o.status))) return view(db, o);
      if (status === "confirmed") {
        o.confirmed_price = (extra && extra.price) || o.demo_total || 6000;   // preview: the example price shown when the order was placed
        o.payment_link = "#demo-pay:" + o.tracking_id;
        o.expected_report_date = today(7);
        o.collection_plan = o.collection_preference === "home" ? "Home collection tomorrow, 8 to 10 AM" : "Walk in at Pôlche Oncology, Madurai, Monday to Saturday, 8 AM to 6 PM";
      }
      if (status === "cancelled") { o.cancelled_by = "staff"; }
      o.status = status;
      db.events.push({ ref: o.ref, status: status, at: new Date().toISOString() });
      store(db);
      var v = view(db, o);
      emit({ type: "status", order: o, view: v, status: status });
      return v;
    },
    /* Daily payment reminder (on the live service the server sends it every 24 hours) */
    remind: function (trackingId) {
      var db = load(), o = findOrder(db, trackingId);
      if (!o || o.status !== "confirmed" || o.reminders_paused) return null;
      o.reminder_count = (o.reminder_count || 0) + 1; o.last_reminder_at = new Date().toISOString();
      store(db); var v = view(db, o);
      emit({ type: "status", order: o, view: v, status: "reminder" });
      return v;
    },
    pauseReminders: function (trackingId, paused) { var db = load(), o = findOrder(db, trackingId); if (!o) return; o.reminders_paused = !!paused; store(db); emit({ type: "sync" }); },

    /* ---- Academia applications ---- */
    createApplication: async function (row) {
      var db = load(), now = new Date().toISOString();
      while (!row.tracking_id || findApp(db, row.tracking_id)) row.tracking_id = E.makeTrackingId("AP");
      var a = Object.assign({}, row, { status: "applied", created_at: now });
      db.apps.push(a); db.appEvents.push({ ref: a.ref, status: "applied", at: now });
      store(db); emit({ type: "created", app: a });
      return { ref: a.ref, tracking_id: a.tracking_id };
    },
    advanceApp: function (trackingId, status) {
      var db = load(), a = findApp(db, trackingId);
      if (!a || a.status === "withdrawn") return null;
      if (status !== "withdrawn" && E.appStatusIndex(status) <= E.appStatusIndex(a.status)) return appView(db, a);
      if (status === "seat_offered") {
        var f = courseFee(a.courses);
        if (a.fee_confirmed == null) { a.fee_confirmed = 10000; a.fee_currency = "INR"; }   // example amount in the preview only
        a.course_title = a.course_title || f.title; a.payment_link = "#demo-pay:" + a.tracking_id;
        a.batch = a.batch || "January 2027"; a.site = a.site || (/WEEK1/.test(a.courses || "") ? "Madurai" : "Live online");
      }
      if (status === "paid") a.receipt_url = "#demo-receipt:" + a.tracking_id;
      if (status === "completed") { a.attendance_ok = true; a.assessment_passed = true; a.completed_at = today(0); }
      if (status === "certificate_issued") return demo.issueCertificate(trackingId);
      a.status = status;
      db.appEvents.push({ ref: a.ref, status: status, at: new Date().toISOString() });
      store(db); var v = appView(db, a);
      emit({ type: "status", app: a, view: v, status: status });
      return v;
    },
    requestCertificate: async function (q) {
      var db = load(), a = findApp(db, E.normalizeTrackingId(q.tracking_id));
      if (!a || (a.email && String(q.email || "").trim().toLowerCase() !== String(a.email).trim().toLowerCase())) return { ok: false, reason: "not_found" };
      if (a.status === "certificate_issued") { var ic = db.certs.filter(function (c) { return c.tracking_id === a.tracking_id && c.status === "valid"; })[0]; return { ok: false, reason: "already_issued", code: ic && ic.code }; }
      if (a.status === "certificate_issued") return { ok: false, reason: "already_issued", view: appView(db, a) };
      if (a.status !== "completed") return { ok: false, reason: "not_eligible", view: appView(db, a) };
      db.certRequests.push({ tracking_id: a.tracking_id, email: q.email, name_on_certificate: q.name_on_certificate, at: new Date().toISOString() });
      store(db); emit({ type: "sync" });
      return { ok: true, view: appView(db, a) };
    },
    issueCertificate: function (trackingId) {
      var db = load(), a = findApp(db, trackingId);
      if (!a || a.status !== "completed" || !a.attendance_ok || !a.assessment_passed) return null;
      var req = db.certRequests.filter(function (r) { return r.tracking_id === trackingId; }).slice(-1)[0];
      var code; do { code = E.makeCertificateCode(); } while (db.certs.some(function (c) { return c.code === code; }));
      db.certs.push({ code: code, tracking_id: trackingId, name: (req && req.name_on_certificate) || a.full_name, course: a.course_title || a.courses, site: a.site,
        completion_date: a.completed_at || today(0), issued_at: today(0), status: "valid",
        signatories: "Prof. Philip Beer, Director, Pôlche Academia; Prof. Malayappan Shridhar, Inaugural Chair, Pôlche Academia" });
      a.status = "certificate_issued";
      db.appEvents.push({ ref: a.ref, status: "certificate_issued", at: new Date().toISOString() });
      store(db); var v = appView(db, a);
      emit({ type: "status", app: a, view: v, status: "certificate_issued" });
      return v;
    },
    verifyCertificate: async function (code) {
      var db = load(), c = E.normalizeCertificateCode(code);
      var x = c && db.certs.filter(function (k) { return k.code === c; })[0];
      return x ? { code: x.code, name: x.name, course: x.course, site: x.site, completion_date: x.completion_date, issued_at: x.issued_at, status: x.status, signatories: x.signatories } : null;
    },
    /* ---- suggestion box and partner enquiries (saved here only in preview) ---- */
    saveSuggestion: async function (row) { var db = load(); db.suggestions.push(Object.assign({ at: new Date().toISOString() }, row)); store(db); return { ok: true }; },
    savePartner: async function (row) { var db = load(); db.partners.push(Object.assign({ at: new Date().toISOString() }, row)); store(db); return { ok: true }; },

    reset: function () { store(EMPTY()); emit({ type: "sync" }); },
    all: function () { var db = load(); return db.orders.slice().reverse().map(function (o) { var v = view(db, o); v.reminders_paused = !!o.reminders_paused; v.reminder_count = o.reminder_count || 0; return v; }); },
    allApps: function () { var db = load(); return db.apps.slice().reverse().map(function (a) { return appView(db, a); }); },
    on: function (fn) { listeners.push(fn); }
  };

  /* The live service: the page talks to the polche-track Edge Function (it cannot read the database itself) */
  function callTrack(body) {
    var key = C.supabaseKey || "", headers = { "Content-Type": "application/json", apikey: key };
    if (/^eyJ/.test(key)) headers.Authorization = "Bearer " + key;
    return fetch(C.supabaseUrl.replace(/\/$/, "") + "/functions/v1/polche-track", { method: "POST", headers: headers, body: JSON.stringify(body) });
  }
  var live = {
    isDemo: false,
    track: async function (q) {
      var r = await callTrack(q);
      if (r.status === 404) return null;
      if (r.status === 429) throw new Error("Too many look-ups. Please wait a minute and try again.");
      if (!r.ok) throw new Error("Tracking is unavailable just now (" + r.status + ").");
      return r.json();
    },
    cancelOrder: async function (q) {
      var r = await callTrack({ action: "cancel", tracking_id: q.tracking_id, phone_last4: q.phone_last4, reason: q.reason });
      var j = {}; try { j = await r.json(); } catch (e) {}
      if (r.status === 429) throw new Error("Too many attempts. Please wait a minute and try again.");
      return j && typeof j.ok === "boolean" ? j : { ok: false, reason: r.status === 404 ? "not_found" : "error" };
    },
    requestCertificate: async function (q) {
      var r = await callTrack({ action: "certificate_request", tracking_id: q.tracking_id, email: q.email, name_on_certificate: q.name_on_certificate, note: q.note });
      var j = {}; try { j = await r.json(); } catch (e) {}
      if (r.status === 429) throw new Error("Too many attempts. Please wait a minute and try again.");
      if (r.status === 404) return { ok: false, reason: "not_found" };
      if (j.already_issued) return { ok: false, reason: "already_issued", code: j.code };
      if (j.ok) return { ok: true };
      return { ok: false, reason: j.reason === "not_completed" ? "not_eligible" : (j.reason || "error"), message: j.message };
    },
    verifyCertificate: async function (code) {
      var r = await callTrack({ action: "verify", code: code });
      if (r.status === 404) return null;
      if (r.status === 429) throw new Error("Too many look-ups. Please wait a minute and try again.");
      if (!r.ok) throw new Error("Verification is unavailable just now (" + r.status + ").");
      var j = await r.json(), c = j && j.certificate;
      return c ? { code: c.code, name: c.full_name, course: c.course_title, site: c.site, completion_date: c.completion_date, issued_at: c.issued_on, status: c.status, signatories: c.signatories } : null;
    }
  };

  window.PolcheDemo = demo;
  window.PolcheOrders = (C.supabaseUrl && C.supabaseKey) ? live : demo;

  /* Demo payment window (no money moves) */
  window.PolcheDemoPay = function (v, done) {
    if (document.querySelector(".pay-demo")) return; // one payment window at a time
    var esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
    var opener = document.activeElement, busy = false, isApp = v.kind === "application", amount = isApp ? (v.fee_total != null ? v.fee_total : v.fee) : v.price;
    var wrap = document.createElement("div");
    wrap.className = "pay-demo";
    wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-labelledby", "pay-demo-title");
    wrap.innerHTML = '<div class="pay-card"><p class="pay-tag">Demo payment · no money moves</p>' +
      '<h3 id="pay-demo-title">Pay ' + E.money(amount, v.currency) + '</h3><p class="muted small">' + (isApp ? "Application " : "Order ") + esc(v.ref) + ' · ' + (isApp ? "Pôlche Academia, " : "") + 'Pôlche Oncology Private Limited</p>' +
      '<div class="pay-methods"><button type="button" data-m="UPI">UPI</button><button type="button" data-m="Card">Card</button><button type="button" data-m="Net banking">Net banking</button></div>' +
      '<p class="small muted">On the live site this is Razorpay’s secure page.</p><button type="button" class="btn ghost small" data-close>Cancel</button></div>';
    document.body.appendChild(wrap);
    var openedAt = Date.now();
    var first = wrap.querySelector("button"); if (first) first.focus();
    function close() {
      if (busy) return;
      wrap.remove(); document.removeEventListener("keydown", onKey, true);
      if (opener && opener.focus && document.contains(opener)) opener.focus();
    }
    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key === "Tab") { // keep keyboard focus inside the window
        var f = wrap.querySelectorAll("button:not([disabled])"); if (!f.length) { e.preventDefault(); return; }
        var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
        else if (!wrap.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
      }
    }
    document.addEventListener("keydown", onKey, true);
    wrap.addEventListener("click", function (e) {
      if (busy) return;
      if (e.target === wrap) { if (Date.now() - openedAt > 400) close(); return; }
      if (e.target.hasAttribute("data-close")) return close();
      var m = e.target.getAttribute("data-m"); if (!m) return;
      busy = true;
      wrap.querySelector(".pay-card").innerHTML = '<p class="pay-tag">Demo payment</p><h3 id="pay-demo-title">Processing…</h3><p class="muted small" role="status">Paying ' + E.money(amount, v.currency) + ' by ' + esc(m) + '</p>';
      setTimeout(function () {
        if (isApp) demo.advanceApp(v.tracking_id, "paid"); else demo.advance(v.tracking_id, "paid");
        busy = false;
        wrap.querySelector(".pay-card").innerHTML = '<p class="pay-tag">Demo payment</p><h3 id="pay-demo-title">Payment received</h3><p role="status">' + E.money(amount, v.currency) + ' paid by ' + esc(m) + ' for ' + (isApp ? "application " : "order ") + esc(v.ref) + '.' + (isApp ? " Your receipt is ready." : "") + '</p><button type="button" class="btn small" data-close>Done</button>';
        var d = wrap.querySelector("[data-close]"); if (d) d.focus();
        if (done) done();
      }, 1200);
    });
  };

  /* Demo receipt (on the live service this is the Razorpay receipt or GST invoice) */
  window.PolcheDemoReceipt = function (v) {
    if (document.querySelector(".pay-demo")) return;
    var esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
    var opener = document.activeElement, wrap = document.createElement("div");
    wrap.className = "pay-demo"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-labelledby", "rcpt-title");
    wrap.innerHTML = '<div class="pay-card"><p class="pay-tag">Demo receipt · not a tax invoice</p><h3 id="rcpt-title">Receipt</h3>' +
      '<dl class="track-facts" style="margin:0 0 14px"><div><dt>Received from</dt><dd>' + esc(v.name) + '</dd></div><div><dt>For</dt><dd>' + esc(v.course || v.tests) + '</dd></div>' +
      '<div><dt>Reference</dt><dd>' + esc(v.ref) + '</dd></div>' + (v.fee != null ? '<div><dt>Fee</dt><dd>' + E.money(v.fee, v.currency) + '</dd></div>' + (v.gst ? '<div><dt>GST (18%)</dt><dd>' + E.money(v.gst, v.currency) + '</dd></div>' : '') + '<div><dt>Amount paid</dt><dd>' + E.money(v.fee_total, v.currency) + '</dd></div>' : '<div><dt>Amount</dt><dd>' + E.rupees(v.price) + '</dd></div>') + '</dl>' +
      '<p class="small muted">On the live service your Razorpay receipt and the GST invoice of Pôlche Oncology Private Limited are sent by email, with a copy on WhatsApp.</p><button type="button" class="btn small" data-close>Close</button></div>';
    document.body.appendChild(wrap);
    var b = wrap.querySelector("[data-close]"); b.focus();
    function close() { wrap.remove(); document.removeEventListener("keydown", onKey, true); if (opener && opener.focus && document.contains(opener)) opener.focus(); }
    function onKey(e) { if (e.key === "Escape") { e.preventDefault(); close(); } if (e.key === "Tab") { e.preventDefault(); b.focus(); } }
    document.addEventListener("keydown", onKey, true);
    wrap.addEventListener("click", function (e) { if (e.target === wrap || e.target.hasAttribute("data-close")) close(); });
  };

  /* Progress timeline (shared by the track pages and the example order on demo.html) */
  /* Other languages (switched off in the first version) for test orders on pages that load js/lang.js; applications stay in English */
  function TR(s, vars) { return window.PolcheLang ? window.PolcheLang.t(s, vars) : String(s).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? vars[k] : m; }); }
  function langFor(v) { return v.kind !== "application" && window.PolcheLang && window.PolcheLang.ta ? "ta" : "en"; }
  window.PolcheTr = TR; window.PolcheLangFor = langFor;
  window.PolcheJourney = function (v) {
    var esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
    var isApp = v.kind === "application", list = isApp ? E.APP_STATUSES : E.STATUSES;
    var idx = isApp ? E.appStatusIndex : E.statusIndex, info = isApp ? E.appStatusInfo : E.statusInfo;
    var done = {}; v.timeline.forEach(function (e) { done[e.status] = e; });
    var cur = idx(v.status), lang = langFor(v);
    return '<ol class="journey">' + list.map(function (s, i) {
      var cls = i < cur ? "done" : i === cur ? "now" : "todo";
      var e = done[s.id];
      return '<li class="' + cls + '"><span class="j-dot" aria-hidden="true"></span><div><b>' + esc(info(s.id, lang).label) + '</b>' +
        (e ? '<span class="j-time">' + E.fmtDate(e.at, lang) + '</span>' : '') + (i === cur ? '<p>' + esc(info(v.status, lang).help) + '</p>' : '') + '</div></li>';
    }).join("") + '</ol>';
  };

  /* Order pass (shared by the order page, track page and WhatsApp preview) */
  window.PolchePass = function (v) {
    var esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
    var qr = "", base = (window.POLCHE && window.POLCHE.siteUrl) || (location.origin + location.pathname.replace(/[^\/]*$/, ""));
    var isApp = v.kind === "application", lang = langFor(v), T = isApp ? function (x) { return x; } : TR;
    v = { ref: esc(v.ref), tracking_id: esc(v.tracking_id), name: esc(v.name), tests: esc(isApp ? v.course : v.tests), created_at: v.created_at, raw_id: v.tracking_id,
      status_label: esc(isApp || lang === "en" || !v.status ? v.status_label : E.statusInfo(v.status, lang).label) };
    try { var q = window.qrcode(0, "M"); q.addData(base + E.trackPage(v.raw_id) + "#t=" + v.raw_id); q.make(); qr = q.createSvgTag({ cellSize: 3, margin: 0, scalable: true }); } catch (e) {}
    var share = "https://wa.me/?text=" + encodeURIComponent((isApp ? "My Pôlche Academia application " : "My Pôlche order ") + v.ref + ". Tracking ID: " + v.tracking_id + ". Track it at the Pôlche website (Track order).");
    return '<div class="pass" id="order-pass">' +
      '<div class="pass-top"><img src="images/mark-navy.png" alt=""><div><div class="pass-brand">PÔLCHE ' + (isApp ? "ACADEMIA" : "ONCOLOGY") + '</div><div class="pass-kind">' + (isApp ? "Application pass" : T("Order pass")) + '</div></div><div class="pass-qr" role="img" aria-label="' + esc(isApp ? "QR code that opens the track page for this application" : T("QR code that opens the track page for this order")) + '">' + qr + '</div></div>' +
      '<div class="pass-id-label">' + T("Tracking ID") + '</div><div class="pass-id">' + v.tracking_id + '</div>' +
      '<dl class="pass-meta"><div><dt>' + T("Reference") + '</dt><dd>' + v.ref + '</dd></div><div><dt>' + (isApp ? "Applicant" : T("Patient")) + '</dt><dd>' + (v.name || "–") + '</dd></div>' +
      '<div class="wide"><dt>' + (isApp ? "Course" : T("Tests")) + '</dt><dd>' + v.tests + '</dd></div><div><dt>' + T("Requested") + '</dt><dd>' + E.fmtDay(v.created_at, lang) + '</dd></div><div><dt>' + T("Status") + '</dt><dd>' + v.status_label + '</dd></div></dl>' +
      '<p class="pass-note">' + (isApp ? "Keep this pass to follow your application, payment and certificate. Anyone with the Tracking ID can see this application’s status, so share it only with people you trust." : T("Show this pass when you give your sample. Anyone with the Tracking ID can see this order’s status, so share it only with people you trust.")) + '</p></div>' +
      '<div class="actions pass-actions"><button type="button" class="btn small" data-print>' + T("Print or save as PDF") + '</button>' +
      '<button type="button" class="btn small ghost" data-copy="' + v.tracking_id + '">' + T("Copy Tracking ID") + '</button>' +
      '<a class="btn small ghost" target="_blank" rel="noopener" href="' + share + '">' + T("Share on WhatsApp") + '</a></div>';
  };
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("[data-print]")) { window.print(); return; }   // no inline onclick: pages with a strict CSP block it
    var c = e.target.closest && e.target.closest("[data-copy]"); if (!c) return;
    var val = c.getAttribute("data-copy");
    (navigator.clipboard ? navigator.clipboard.writeText(val) : Promise.reject()).then(function () { c.textContent = TR("Copied"); }, function () { c.textContent = val; });
  });
})();
