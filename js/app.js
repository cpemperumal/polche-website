/* Pôlche website: shared behaviour. Settings live in js/config.js, not here. */
(function () {
  "use strict";
  var C = window.POLCHE || {};
  if (C.research === true) document.documentElement.classList.add("research-on");   // shows [data-research] blocks
  var CONSENT_VERSION = "2026-12-v4";
  window.POLCHE_CONSENT_VERSION = CONSENT_VERSION;

  /* ---------- small helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function rupees(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
  window.PolcheUtil = { $: $, $$: $$, esc: esc, rupees: rupees };

  /* Storage that never breaks the page (some browsers block it) */
  var mem = {};
  var store = {
    get: function (k) { try { var v = window.localStorage.getItem(k); return v === null ? (mem[k] || null) : v; } catch (e) { return mem[k] || null; } },
    set: function (k, v) { mem[k] = v; try { window.localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { delete mem[k]; try { window.localStorage.removeItem(k); } catch (e) {} }
  };

  /* ---------- page furniture ---------- */
  // Search engines must not index the private preview (one place for every page)
  if (C.preview && !document.querySelector('meta[name="robots"]')) {
    var robots = document.createElement("meta"); robots.name = "robots"; robots.content = "noindex, nofollow"; document.head.appendChild(robots);
  }
  document.addEventListener("DOMContentLoaded", function () {
    if (C.preview) {
      var bar = document.createElement("div");
      bar.className = "preview-bar";
      bar.textContent = "Private preview · forms are not yet live and no payments are taken";
      document.body.insertBefore(bar, document.body.firstChild);
    }
    var t = $(".nav-toggle"), n = $(".nav");
    if (t && n) {
      t.addEventListener("click", function () { var o = n.classList.toggle("open"); t.setAttribute("aria-expanded", o); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && n.classList.contains("open")) { n.classList.remove("open"); t.setAttribute("aria-expanded", "false"); t.focus(); } });
    }

    /* Remove an empty contact item together with its line break, so no gap or placeholder shows */
    function dropLine(el) { var n = el.nextSibling, p = el.previousSibling; if (n && n.nodeName === "BR") n.remove(); else if (p && p.nodeName === "BR") p.remove(); el.remove(); }
    $$("[data-phone]").forEach(function (el) {
      var ph = el.getAttribute("data-phone") === "academia" ? (C.academiaPhone || C.phone) : C.phone;
      var keep = el.hasAttribute("data-keep-label");
      if (ph) { if (!keep) el.textContent = ph; if (el.tagName === "A") el.href = "tel:" + ph.replace(/[^\d+]/g, ""); }
      else if (!keep) dropLine(el);
    });
    $$("[data-email]").forEach(function (el) {
      var which = el.getAttribute("data-email"), addr = which === "academia" ? (C.academiaEmail || C.email) : which === "privacy" ? C.grievanceEmail : C.email;
      el.textContent = addr; if (el.tagName === "A") el.href = "mailto:" + addr + (which === "privacy" ? "?subject=Grievances" : "");
    });
    $$("[data-wa]").forEach(function (el) {
      if (!C.whatsapp) { el.style.display = "none"; return; }
      var msg = el.getAttribute("data-wa") || "Hello Pôlche";
      el.href = "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(msg);
    });
    $$("[data-hours]").forEach(function (el) { if (C.hours) el.textContent = C.hours; else dropLine(el); });
    $$("[data-grievance-name]").forEach(function (el) { el.textContent = C.grievanceName || "Grievance Officer"; });
    $$("[data-reg]").forEach(function (el) {
      var parts = [];
      if (C.clinicalEstablishmentReg) parts.push("Clinical Establishment Reg. No. " + C.clinicalEstablishmentReg);
      if (C.gstin) parts.push("GSTIN " + C.gstin);
      if (parts.length) el.textContent = " · " + parts.join(" · ");
    });
    $$("[data-paybill]").forEach(function (el) {
      if (C.payBillLink) { el.href = C.payBillLink; el.removeAttribute("aria-disabled"); }
      else { el.removeAttribute("href"); el.setAttribute("aria-disabled", "true"); el.classList.add("disabled"); el.setAttribute("title", "Payment link will be added soon"); }
    });
    $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
    /* Founding-sponsor line: hidden unless config.js sponsor.show is true with a name and an https link */
    var S = C.sponsor || {}, legal = $(".site-footer .legalline");
    if (legal && S.show === true && S.name && /^https:\/\/[^\s"'<>]+$/.test(S.url || "")) {
      var sp = document.createElement("p");
      sp.className = "sponsor-line";
      sp.innerHTML = "Pôlche Oncology is a founding sponsor of <a href=\"" + esc(S.url) + "\" target=\"_blank\" rel=\"noopener noreferrer\">" + esc(S.name) +
        "</a>, an independent cancer charity in India. Some of its founders are also founders of Pôlche.";
      legal.insertBefore(sp, legal.firstChild);
    }
    updateBasketBar();
  });

  /* ---------- test basket ---------- */
  var BKEY = "polche_basket";
  function basket() { try { return JSON.parse(store.get(BKEY) || "[]"); } catch (e) { return []; } }
  function saveBasket(b) { store.set(BKEY, JSON.stringify(b)); updateBasketBar(); }
  function updateBasketBar() {
    var bar = $(".basket"); if (!bar) return;
    var b = basket(); bar.classList.toggle("show", b.length > 0);
    var c = $("[data-basket-count]", bar); if (c) c.textContent = b.length + (b.length === 1 ? " test selected" : " tests selected");
  }
  window.PolcheBasket = {
    list: basket,
    has: function (id) { return basket().some(function (t) { return t.id === id; }); },
    toggle: function (t) {
      var b = basket(), i = b.findIndex(function (x) { return x.id === t.id; });
      if (i >= 0) b.splice(i, 1); else b.push({ id: t.id, name: t.name });   // never a price: prices are not in public files
      saveBasket(b); return i < 0;
    },
    remove: function (id) { saveBasket(basket().filter(function (x) { return x.id !== id; })); },
    clear: function () { store.del(BKEY); updateBasketBar(); }
  };

  /* ---------- where visitors come from (no cookies, no IP address, no personal data) ----------
     The first page of each visit records the campaign tags (utm_source etc.) and the referring site.
     They are attached to any form sent in that visit, so we can see which campaigns bring orders.
     Anonymous page views and searches help us see what people look for. Nothing is recorded when
     the browser asks not to be tracked (Do Not Track / Global Privacy Control). */
  var ATTR_KEY = "polche_attr";
  function noTrack() { return navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl === true; }
  function attribution() {
    var a = null; try { a = JSON.parse(sessionStorage.getItem(ATTR_KEY) || "null"); } catch (e) {}
    if (!a) {
      var qp = new URLSearchParams(location.search), ref = "";
      try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
      if (ref === location.hostname) ref = "";
      var rnd = new Uint8Array(8); (window.crypto && window.crypto.getRandomValues) ? window.crypto.getRandomValues(rnd) : rnd.forEach(function (_, i) { rnd[i] = Math.random() * 255; });
      a = { session_id: Array.prototype.map.call(rnd, function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""),
            utm_source: (qp.get("utm_source") || "").slice(0, 60) || null, utm_medium: (qp.get("utm_medium") || "").slice(0, 60) || null,
            utm_campaign: (qp.get("utm_campaign") || "").slice(0, 80) || null, landing_page: (location.pathname.split("/").pop() || "index.html").slice(0, 80),
            referrer_host: ref.slice(0, 100) || null };
      try { sessionStorage.setItem(ATTR_KEY, JSON.stringify(a)); } catch (e) {}
    }
    return a;
  }
  function beacon(table, row) {
    if (noTrack() || !C.supabaseUrl || !C.supabaseKey || C.preview) return;
    try {
      fetch(C.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + table, { method: "POST", keepalive: true,
        headers: { "apikey": C.supabaseKey, "Content-Type": "application/json", "Prefer": "return=minimal" }, body: JSON.stringify(row) }).catch(function () {});
    } catch (e) {}
  }
  var ATTR = attribution();
  window.PolcheAttribution = attribution;
  beacon("site_page_views", { session_id: ATTR.session_id, path: (location.pathname.split("/").pop() || "index.html").slice(0, 80), referrer_host: ATTR.referrer_host,
    utm_source: ATTR.utm_source, utm_medium: ATTR.utm_medium, utm_campaign: ATTR.utm_campaign, lang: (navigator.language || "").slice(0, 10),
    device: /Mobi|Android/i.test(navigator.userAgent) ? "mobile" : "desktop" });
  /* PolcheDemand("test_search", "egfr", {matched: true}) — anonymous signals of what people want, and where */
  window.PolcheDemand = function (kind, value, extra) {
    extra = extra || {};
    beacon("site_demand", { session_id: ATTR.session_id, kind: kind, value: String(value || "").slice(0, 100), district: extra.district || null,
      state: extra.state || null, matched: extra.matched == null ? null : !!extra.matched, utm_source: ATTR.utm_source });
  };

  /* ---------- saving to the database ---------- */
  /* Only these columns are sent to each table. They match backend/supabase_schema.sql. */
  var COLUMNS = {
    test_orders: ["ref","tracking_id","channel","tests","tests_text","patient_name","date_of_birth","age_years","sex","phone","email","address","pincode","district","state","preferred_language",
      "referring_doctor","doctor_contact","hospital","diagnosis","cancer_type","sample_type","sample_status","collection_preference","previous_treatment",
      "family_history","tobacco_use","alcohol_use","education","occupation","payment_mode","notes",
      "consent_version","consent_testing","consent_clinical_intelligence","consent_research_contact","residual_sample","consent_biobank_genetic","consent_biobank_share_india","consent_biobank_commercial",
      "consent_given_by","consenter_name","consenter_relationship","consented_at","source_page","user_agent","whatsapp_updates","utm_source","utm_medium","utm_campaign","landing_page","referrer_host"],
    collection_enquiries: ["ref","name","phone","whatsapp_ok","pincode","address","district_found","state_found","matched_status","consent_version","consent_contact","consented_at","user_agent","utm_source","utm_medium","utm_campaign","landing_page","referrer_host"],
    course_applications: ["ref","courses","fee_category","full_name","email","phone","country","city","profession","qualification","institution","years_experience","how_heard",
      "scholarship_request","statement","adult_confirmed","consent_version","consent_processing","consent_marketing","consent_media","consented_at","user_agent",
      "tracking_id","channel","whatsapp_updates","preferred_language","utm_source","utm_medium","utm_campaign","landing_page","referrer_host"],
    suggestions: ["ref","about","course_code","message","anonymous","name","email","may_contact","user_agent"],
    partner_enquiries: ["ref","institution","institution_type","city","state","country","has_molecular_lab","facilities","interests","contact_name","designation","email","phone","message","consent","consent_version","user_agent","utm_source","utm_medium","utm_campaign","landing_page","referrer_host"],
    enquiries: ["ref","enquiry_type","name","organisation","role","email","phone","city","message","consent_version","consent_processing","consented_at","user_agent","utm_source","utm_medium","utm_campaign","landing_page","referrer_host"]
  };

  function makeRef(prefix) {
    var d = new Date(), p = function (n) { return (n < 10 ? "0" : "") + n; };
    var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", r = "";
    var buf = new Uint8Array(5); (window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(buf) : buf.forEach(function (_, i) { buf[i] = Math.random() * 255; });
    for (var i = 0; i < 5; i++) r += a[buf[i] % a.length];
    return prefix + "-" + String(d.getFullYear()).slice(2) + p(d.getMonth() + 1) + p(d.getDate()) + "-" + r;
  }

  function formToObject(form) {
    var o = {};
    $$("input, select, textarea", form).forEach(function (el) {
      if (!el.name || el.classList.contains("hp-field")) return;
      if (el.type === "checkbox") o[el.name] = el.checked;
      else if (el.type === "radio") { if (el.checked) o[el.name] = el.value; else if (!(el.name in o)) o[el.name] = null; }
      else if (el.type === "number") o[el.name] = el.value === "" ? null : Number(el.value);
      else o[el.name] = el.value.trim() === "" ? null : el.value.trim();
    });
    return o;
  }

  function save(table, data, attempt) {
    var cols = COLUMNS[table], row = {};
    cols.forEach(function (c) { if (data[c] !== undefined) row[c] = data[c]; });
    if (!C.supabaseUrl || !C.supabaseKey) return Promise.resolve({ preview: true });
    return fetch(C.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + table, {
      method: "POST",
      headers: { "apikey": C.supabaseKey, "Content-Type": "application/json", "Prefer": "return=minimal" },
      body: JSON.stringify(row)
    }).then(function (res) {
      // A reference or Tracking ID that already exists (very unlikely): make new ones and try again
      if (res.status === 409 && (attempt || 0) < 3) {
        data.ref = makeRef(String(data.ref || "PL").slice(0, 2));
        if (data.tracking_id && window.PolcheEngine) data.tracking_id = window.PolcheEngine.makeTrackingId(data.tracking_id.slice(0, 2));
        return save(table, data, (attempt || 0) + 1);
      }
      if (!res.ok) return res.text().then(function (t) { throw new Error("Save failed (" + res.status + "): " + t); });
      return { preview: false };
    });
  }

  /* Wire up a form: data-table="..." data-ref="PO" */
  window.PolcheForm = function (form, opts) {
    opts = opts || {};
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var hp = $(".hp-field", form); if (hp && hp.value) return;        // bot trap
      if (form.reportValidity && !form.reportValidity()) return;
      if (opts.validate) { var msg = opts.validate(form); if (msg) { showMsg(form, msg, "warn"); return; } }
      var data = formToObject(form);
      data.ref = makeRef(form.getAttribute("data-ref") || "PL");
      data.consent_version = CONSENT_VERSION;
      data.consented_at = new Date().toISOString();
      data.user_agent = navigator.userAgent.slice(0, 250);
      data.source_page = location.pathname.split("/").pop() || "index.html";
      ["utm_source", "utm_medium", "utm_campaign", "landing_page", "referrer_host"].forEach(function (k) { if (ATTR[k]) data[k] = ATTR[k]; });
      if (opts.enrich) opts.enrich(data);
      var btn = $("button[type=submit]", form); if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
      save(form.getAttribute("data-table"), data).then(function (r) {
        var done = $(form.getAttribute("data-done") || "#done");
        form.hidden = true;
        if (done) {
          done.hidden = false;
          $$("[data-ref-out]", done).forEach(function (el) { el.textContent = data.ref; });
          var pv = $("[data-preview-note]", done); if (pv) pv.hidden = !r.preview;
          done.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        if (window.PolcheVisit) window.PolcheVisit({ test_orders: "order", course_applications: "apply" }[form.getAttribute("data-table")] || "enquiry");
        if (opts.after) opts.after(data, r);
      }).catch(function (err) {
        if (btn) { btn.disabled = false; btn.textContent = btn.getAttribute("data-label") || "Submit"; }
        showMsg(form, "Sorry, we could not send this just now. Please try again, or message us on WhatsApp. (" + esc(err.message).slice(0, 140) + ")", "warn");
      });
    });
    var b = $("button[type=submit]", form); if (b) b.setAttribute("data-label", b.textContent);
  };

  function showMsg(form, msg, kind) {
    var box = $(".form-msg", form);
    if (!box) { box = document.createElement("div"); box.className = "form-msg notice"; form.insertBefore(box, form.firstChild); }
    box.className = "form-msg notice " + (kind || "");
    box.innerHTML = msg; box.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  window.PolcheShowMsg = showMsg;
})();
