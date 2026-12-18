/* Pôlche Oncology: step-by-step test order (order.html)
   One short question per screen. Before any personal details, the visitor proves they are a
   person (Cloudflare Turnstile) and gets an anonymous session; only that session can place an
   order (database function oncology_submit, which checks every answer again and limits orders).
   Prices are not in the website files: the database returns the price after the order is saved.
   The doctor's request form (photo or PDF) can be added on the doctor step: it goes straight into
   private storage (bucket order-request-forms) and only Pôlche staff can open it, in the LIMS.
   Languages: English only in the first version. Every sentence goes through T() (js/lang.js), so
   other languages can be switched on later (backend/languages/README.md).
   Choices: data/order-form.js · Tests: data/tests.js · Engine: js/wizard.js */
(function () {
  "use strict";
  var C = window.POLCHE || {}, F = window.POLCHE_ORDER_FORM || {}, TESTS = window.POLCHE_TESTS || [], E = window.PolcheEngine || {};
  var W = window.PolcheWizard, esc = W.esc, tiles = W.tiles, select = W.select, T = W.tr;
  var TA = !!(window.PolcheLang && window.PolcheLang.ta);
  /* Message languages offered = those switched on in js/config.js (English only in the first version) */
  var CODE = { English: "en", Tamil: "ta" }, ON = (window.PolcheLang && window.PolcheLang.languages) || ["en"];
  var LANGS = (F.languages || []).filter(function (l) { return ON.indexOf(CODE[l[0]] || "") >= 0; });
  var N = function (s) { return s; };   // marks English text that is translated later (step titles, table labels)
  var LIVE = !!(C.supabaseUrl && C.supabaseKey), SB = (C.supabaseUrl || "").replace(/\/$/, "");
  var RESEARCH = (window.POLCHE || {}).research === true;   // config.js: research and biobank questions
  var CONSENT_VERSION = RESEARCH ? "2026-12-v4" : "2026-12-v5";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var byId = {}; TESTS.forEach(function (t) { byId[t.id] = t; });
  var label = function (list, code) { var x = (list || []).filter(function (i) { return i[0] === code; })[0]; return x ? T(x[1]) : ""; };
  var wz, S;

  /* ---------------- checks (the database repeats every one) ---------------- */
  var NAME_BAD = /[<>{}\[\]\\|^~`=$%*_@#0-9;:"]/, TEXT_BAD = /[<>{}\[\]\\|^~`=$%*;"]/;
  var EMAIL_RE = /^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
  var TYPOS = { "gmial.com": "gmail.com", "gamil.com": "gmail.com", "gmai.com": "gmail.com", "gmail.co": "gmail.com", "gmail.con": "gmail.com", "yaho.com": "yahoo.com", "hotmial.com": "hotmail.com", "outlok.com": "outlook.com", "rediffmial.com": "rediffmail.com" };
  function clean(s) { return String(s || "").replace(/\s+/g, " ").trim(); }
  function nameOk(n) { return n.length >= 2 && n.length <= 120 && !NAME_BAD.test(n) && /\p{L}/u.test(n); }
  function mobile(s) { var d = String(s || "").replace(/\D/g, ""); if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2); if (d.length === 11 && d[0] === "0") d = d.slice(1); return d; }
  function years() {
    if (S.date_of_birth) { var b = new Date(S.date_of_birth), n = new Date(); var y = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) y--; return y; }
    return S.age_years === "" || S.age_years == null ? null : Number(S.age_years);
  }
  function minor() { var y = years(); return y != null && y < 18; }
  function today() { return new Date().toISOString().slice(0, 10); }

  /* ---------------- human check: Turnstile → anonymous session ---------------- */
  var captchaToken = "";
  function loadCaptcha(el) {
    if (!LIVE || !C.turnstileSiteKey || !el) return;
    function draw() { try { window.turnstile.render(el, { sitekey: C.turnstileSiteKey, callback: function (t) { captchaToken = t; }, "expired-callback": function () { captchaToken = ""; } }); } catch (e) {} }
    if (window.turnstile) return draw();
    window.__polcheTurnstile = draw;
    var s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__polcheTurnstile&render=explicit"; s.async = true; document.head.appendChild(s);
  }
  function sessionOk() { return !LIVE || (S.session && Date.now() < (S.session_exp || 0) - 120000); }
  function startSession() {
    if (sessionOk()) return Promise.resolve("");
    if (C.turnstileSiteKey && !captchaToken) return Promise.resolve(T("Please complete the check above that shows you are a person, then press Next."));
    var body = { data: {} }; if (captchaToken) body.gotrue_meta_security = { captcha_token: captchaToken };
    return fetch(SB + "/auth/v1/signup", { method: "POST", headers: { "Content-Type": "application/json", apikey: C.supabaseKey }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
      .then(function (r) {
        captchaToken = ""; try { window.turnstile && window.turnstile.reset(); } catch (e) {}
        if (!r.ok || !r.j.access_token) return T(r.status === 429 ? "Too many orders are being started from this connection. Please wait a few minutes, or message our front desk on WhatsApp." : "The check did not work. Please try it again.");
        S.session = r.j.access_token; S.session_exp = Date.now() + (r.j.expires_in || 3600) * 1000;
        var had = (S.forms || []).length; S.forms = (S.forms || []).filter(function (f) { return f.path.indexOf(uid() + "/") === 0; });   // files belong to one session
        if (had !== S.forms.length) S.forms_dropped = true;
        wz.save(); return "";
      }, function () { return T("No connection. Please check your internet and try again."); });
  }

  /* ---------------- address from the PIN code or the phone's location ---------------- */
  function normState(s) { s = String(s || "").replace(/&/g, "and").toLowerCase().trim(); return (F.states || []).filter(function (x) { return x.toLowerCase() === s; })[0] || ""; }
  var pinBusy = "";
  function lookupPin(pin) {
    var msg = $("#pin-msg"); if (!/^[1-9]\d{5}$/.test(pin) || pinBusy === pin) return;
    pinBusy = pin; if (msg) msg.textContent = T("Finding your area…");
    var ctrl = window.AbortController ? new AbortController() : null, timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 7000);
    fetch("https://api.postalpincode.in/pincode/" + pin, ctrl ? { signal: ctrl.signal } : {}).then(function (r) { return r.json(); }).then(function (j) {
      var list = (j && j[0] && j[0].PostOffice) || []; if (!list.length) throw new Error("none");
      S.pin_places = list.slice(0, 40).map(function (p) { return p.Name; }); S.pin_for = pin;
      S.district = list[0].District || S.district; S.state = normState(list[0].State) || S.state;
      if (S.pin_places.indexOf(S.locality) < 0) S.locality = S.pin_places.length === 1 ? S.pin_places[0] : "";
      wz.save(); fillAddress(); if ($("#pin-msg")) $("#pin-msg").textContent = "✓ " + S.district + ", " + T(S.state) + ". " + T("Please choose your area.");
    }).catch(function () { if ($("#pin-msg")) $("#pin-msg").textContent = T("We could not look up this PIN code. Please type the district and choose the state."); })
      .then(function () { clearTimeout(timer); pinBusy = ""; });
  }
  function fillAddress() {
    if (!$("#f-pin")) return;
    $("#f-pin").value = S.pincode || "";
    $("#area-box").innerHTML = S.pin_places && S.pin_for === S.pincode ?
      '<label for="f-area">' + T("Area or post office") + "</label>" + select("f-area", S.pin_places, S.locality, "Choose your area…") :
      '<label for="f-area">' + T("Area or locality") + ' <span class="opt">' + T("(optional)") + '</span></label><input id="f-area" maxlength="100" autocomplete="address-level3" value="' + esc(S.locality || "") + '">';
    $("#f-district").value = S.district || ""; $("#f-state").value = S.state || "";
  }
  function locate(btn) {
    var msg = $("#pin-msg");
    if (!navigator.geolocation) { msg.textContent = T("Your phone or browser cannot share its location. Please type the PIN code."); return; }
    btn.disabled = true; msg.textContent = T("Finding your location…");
    navigator.geolocation.getCurrentPosition(function (pos) {
      fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=" + pos.coords.latitude.toFixed(4) + "&longitude=" + pos.coords.longitude.toFixed(4) + "&localityLanguage=en")
        .then(function (r) { return r.json(); }).then(function (j) {
          btn.disabled = false;
          var pin = String(j.postcode || "").replace(/\D/g, "");
          if (String(j.countryCode).toUpperCase() !== "IN") { msg.textContent = T("You seem to be outside India. Please type the address in India for sample collection."); return; }
          if (/^[1-9]\d{5}$/.test(pin)) { S.pincode = pin; wz.save(); fillAddress(); lookupPin(pin); }
          else { S.state = normState(j.principalSubdivision) || S.state; S.district = j.city || j.locality || S.district; wz.save(); fillAddress(); msg.textContent = T("Filled in what we could. Please type the PIN code."); }
        }, function () { btn.disabled = false; msg.textContent = T("We could not find the address. Please type the PIN code."); });
    }, function () { btn.disabled = false; msg.textContent = T("Location not shared. Please type the PIN code."); }, { timeout: 10000, maximumAge: 600000 });
  }

  /* ---------------- choosing tests ---------------- */
  function picked() { return (S.tests || []).filter(function (id) { return byId[id]; }); }
  function testRow(t) {
    var on = picked().indexOf(t.id) >= 0;
    return '<li><div><b>' + esc(t.name) + '</b><span class="small muted">' + esc(t.genes && t.genes !== "—" ? t.genes + " · " : "") + esc(t.cancer) + " · " + T("Sample:") + " " + esc(t.sample) + "</span></div>" +
      '<button type="button" class="btn small ' + (on ? "gold" : "ghost") + '" data-test="' + esc(t.id) + '" aria-pressed="' + on + '">' + (on ? "✓ " + T("Added") : T("Add")) + "</button></li>";
  }
  function searchTests() {
    var q = clean($("#f-q") && $("#f-q").value).toLowerCase(), f = S.filter ? new RegExp(S.filter, "i") : null;
    var hits = TESTS.filter(function (t) {
      if (f && !f.test(t.cancer + " " + t.cat + " " + t.name)) return false;
      if (!q) return !!f;
      return (t.name + " " + t.genes + " " + t.cancer + " " + t.purpose + " " + t.cat + " " + t.id).toLowerCase().indexOf(q) >= 0;
    }).slice(0, 25);
    $("#test-hits").innerHTML = hits.length ? '<ul class="pick-list">' + hits.map(testRow).join("") + "</ul>" : (q || f ? '<p class="small muted">' + T("No test matches. Try another word, or describe it below.") + "</p>" : "");
  }
  function drawBasket() {
    var p = picked();
    $("#basket").innerHTML = p.length ? '<p class="small"><b>' + T("Your tests ({n})", { n: p.length }) + "</b></p><ul class=\"pick-list chosen\">" + p.map(function (id) { return testRow(byId[id]); }).join("") + "</ul>" : '<p class="small muted">' + T("No tests chosen yet.") + "</p>";
  }

  /* ---------------- the steps ---------------- */
  var checkbox = function (id, on, text) { return '<label class="check"><input type="checkbox" id="' + id + '"' + (on ? " checked" : "") + "> <span>" + text + "</span></label>"; };
  var opt = function (text) { return ' <span class="opt">' + T(text || "(optional)") + "</span>"; };
  var STEPS = [
    { id: "who", title: N("Who is placing this order?"), auto: true,
      html: function () { return tiles("who", F.who, S.who, "wz-tiles-3") + '<p class="small muted">' + T("Most cancer tests need a request from a doctor. Nothing is charged now.") + "</p>"; },
      check: function () { return S.who ? "" : T("Please choose one."); } },

    { id: "tests", title: N("Which test did the doctor ask for?"),
      html: function () {
        return '<label for="f-q">' + T("Search by test name, gene or cancer") + '</label><input id="f-q" type="search" data-no-enter autocomplete="off" placeholder="' + esc(T("For example EGFR, BRCA, PD-L1, leukaemia")) + '">' +
          '<div class="chips" role="group" aria-label="' + esc(T("Filter by cancer")) + '">' + (F.cancerFilters || []).map(function (c) { return '<button type="button" class="chip" data-filter="' + esc(c[1]) + '" aria-pressed="' + (S.filter === c[1]) + '">' + esc(T(c[0])) + "</button>"; }).join("") + "</div>" +
          '<div id="test-hits"></div><div id="basket"></div>' +
          '<label for="f-notes">' + T("Not sure of the test name? Tell us what the doctor wrote") + opt(N("(optional if you chose a test)")) + "</label>" +
          '<textarea id="f-notes" maxlength="2000" placeholder="' + esc(T("For example: “EGFR, ALK, PD-L1 on biopsy block”")) + '">' + esc(S.notes || "") + "</textarea>" +
          '<div class="consent-box">' + checkbox("c-form-instead", S.form_instead, T("I have the doctor’s request form. I will add a photo of it in a later step, so our front desk can read the test from it.")) + "</div>";
      },
      after: function () { searchTests(); drawBasket(); $("#f-q").addEventListener("input", searchTests); },
      read: function () { S.notes = clean($("#f-notes").value).slice(0, 2000); S.form_instead = $("#c-form-instead").checked; },
      check: function () {
        if (picked().length > 12) return T("Please choose at most 12 tests in one order.");
        return picked().length || (S.notes || "").length >= 5 || S.form_instead ? "" : T("Please add at least one test, describe what the doctor asked for, or tick the box to send the request form.");
      } },

    { id: "sample", title: N("About the sample"),
      html: function () {
        if (!S.sample_type) S.sample_type = suggestSample();
        return '<h3 class="wz-group">' + T("What kind of sample?") + "</h3>" + tiles("sample_type", F.sampleType, S.sample_type, "wz-tiles-4") +
          '<h3 class="wz-group">' + T("Where is it now?") + "</h3>" + tiles("sample_status", F.sampleStatus, S.sample_status) +
          '<h3 class="wz-group">' + T("How would you like to give it?") + "</h3>" + tiles("collection_preference", F.collection, S.collection_preference);
      },
      check: function () { return T(!S.sample_type ? "Please choose the type of sample (or “Not sure”)." : !S.sample_status ? "Please say where the sample is now (or “Not sure”)." : !S.collection_preference ? "Please choose how you would like to give the sample." : "") ; } },

    { id: "patient", title: N("About the patient"),
      html: function () {
        var needCheck = LIVE && !sessionOk();
        return (needCheck ? '<p class="small muted">' + T("First, a quick check that you are a person (this protects patients’ phones from spam orders).") + '</p><div id="captcha" class="wz-captcha"></div>' : "") +
          '<label for="f-name">' + T("Patient’s full name") + '</label><input id="f-name" autocomplete="' + (S.who === "patient" ? "name" : "off") + '" maxlength="120" value="' + esc(S.patient_name || "") + '">' +
          "<label>" + T("Sex") + "</label>" + tiles("sex", F.sex, S.sex, "wz-tiles-4 wz-tiles-small") +
          '<div class="row"><div><label for="f-dob">' + T("Date of birth") + '</label><input id="f-dob" type="date" max="' + today() + '" min="1900-01-01" value="' + esc(S.date_of_birth || "") + '"></div>' +
          '<div><label for="f-age">' + T("or age in years") + '</label><input id="f-age" type="number" inputmode="numeric" min="0" max="120" value="' + esc(S.age_years == null ? "" : S.age_years) + '"></div></div>';
      },
      after: function () { loadCaptcha($("#captcha")); },
      read: function () { S.patient_name = clean($("#f-name").value); S.date_of_birth = $("#f-dob").value; S.age_years = S.date_of_birth ? "" : $("#f-age").value.trim(); },
      check: function () {
        if (!nameOk(S.patient_name || "")) return T("Please enter the patient’s full name using letters only.");
        if (!S.sex) return T("Please choose the patient’s sex.");
        if (S.date_of_birth && (S.date_of_birth > today() || S.date_of_birth < "1900-01-01")) return T("Please check the date of birth.");
        var y = years(); if (y == null || y < 0 || y > 120 || isNaN(y)) return T("Please give the date of birth or the age in years.");
        return "";
      },
      beforeNext: function () { return startSession(); } },

    { id: "contact", title: N("How can we reach you?"),
      html: function () {
        if (!S.updates_channel) S.updates_channel = "whatsapp";
        if (!S.preferred_language || !LANGS.some(function (l) { return l[0] === S.preferred_language; })) S.preferred_language = TA ? "Tamil" : "English";
        return '<label for="f-phone">' + T("Mobile number") + '</label><div class="wz-phone"><span class="wz-dial">+91</span><input id="f-phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="14" placeholder="98765 43210" value="' + esc(S.phone_local || "") + '"></div>' +
          '<p class="small muted">' + T("We call this number to confirm the test, the price and the collection.") + "</p>" +
          "<label>" + T("Send updates by") + "</label>" + tiles("updates_channel", F.updates, S.updates_channel) +
          '<label for="f-email">' + T("Email") + ' <span class="opt" id="email-opt">' + emailHint() + '</span></label><input id="f-email" type="email" inputmode="email" autocomplete="email" maxlength="120" value="' + esc(S.email || "") + '"><p class="small" id="typo" hidden></p>' +
          (LANGS.length > 1 ? "<label>" + T("Language for messages") + "</label>" + tiles("preferred_language", LANGS, S.preferred_language, "wz-tiles-small") : "");
      },
      picked: function (n) { if (n === "updates_channel") $("#email-opt").textContent = emailHint(); },
      after: function () {
        var e = $("#f-email"), t = $("#typo");
        e.addEventListener("input", function () { var d = e.value.trim().toLowerCase().split("@")[1] || "", s = TYPOS[d] ? e.value.trim().split("@")[0] + "@" + TYPOS[d] : ""; t.hidden = !s; if (s) t.innerHTML = T("Did you mean {email}?", { email: '<button type="button" class="linkish" data-fix="' + esc(s) + '">' + esc(s) + "</button>" }); });
        t.addEventListener("click", function (ev) { var b = ev.target.closest("[data-fix]"); if (b) { e.value = b.getAttribute("data-fix"); t.hidden = true; } });
      },
      read: function () { S.phone_local = mobile($("#f-phone").value); $("#f-phone").value = S.phone_local; S.email = $("#f-email").value.trim().toLowerCase(); },
      check: function () {
        if (!/^[6-9]\d{9}$/.test(S.phone_local || "")) return T("Please enter the 10-digit mobile number (it starts with 6, 7, 8 or 9).");
        if (S.email && !EMAIL_RE.test(S.email)) return T("Please check the email address, or leave it empty.");
        if (S.updates_channel === "email_sms" && !S.email) return T("Please add an email address, so that we can send the report by email.");
        return "";
      } },

    { id: "address", title: N("Address for sample collection and billing"),
      html: function () {
        return '<button type="button" class="btn small ghost" data-act="locate">📍 ' + T("Use my location") + '</button> <span class="small muted" id="pin-msg" role="status"></span>' +
          '<label for="f-pin">' + T("PIN code") + '</label><input id="f-pin" inputmode="numeric" autocomplete="postal-code" maxlength="6" placeholder="625001">' +
          '<div id="area-box"></div>' +
          '<div class="row"><div><label for="f-district">' + T("District") + '</label><input id="f-district" maxlength="60" autocomplete="address-level2"></div>' +
          '<div><label for="f-state">' + T("State") + "</label>" + select("f-state", F.states, S.state) + "</div></div>" +
          '<label for="f-street">' + T("House number and street") + '</label><input id="f-street" maxlength="250" autocomplete="address-line1" value="' + esc(S.address_line || "") + '">';
      },
      after: function () {
        fillAddress();
        $("#f-pin").addEventListener("input", function () { var v = this.value.replace(/\D/g, "").slice(0, 6); this.value = v; if (v.length === 6 && v !== S.pin_for) { S.pincode = v; lookupPin(v); } });
        if (S.pincode && S.pin_for !== S.pincode) lookupPin(S.pincode);
      },
      read: function () {
        S.pincode = $("#f-pin").value.replace(/\D/g, ""); S.locality = clean($("#f-area") && $("#f-area").value);
        S.district = clean($("#f-district").value); S.state = $("#f-state").value; S.address_line = clean($("#f-street").value);
      },
      check: function () {
        if (!/^[1-9]\d{5}$/.test(S.pincode || "")) return T("Please enter the 6-digit PIN code.");
        if (S.pin_places && S.pin_for === S.pincode && !S.locality) return T("Please choose your area or post office.");
        if ((S.district || "").length < 2 || NAME_BAD.test(S.district)) return T("Please enter the district.");
        if (!S.state) return T("Please choose the state.");
        if ((S.address_line || "").length < 3 || TEXT_BAD.test(S.address_line)) return T("Please enter the house number and street.");
        return "";
      } },

    { id: "doctor", title: N("The doctor who asked for the test"),
      html: function () {
        return '<h3 class="wz-group">' + T("Doctor’s request form") + opt(S.form_instead ? N("(needed: you chose to send it)") : N("(recommended)")) + "</h3>" +
          '<p class="small muted">' + T("A clear photo or PDF of the form the doctor wrote, up to 3 files. It helps us order exactly the right test. Only Pôlche staff can open it. Photos are made smaller, and lose their hidden location data, before they leave your phone.") + "</p>" +
          (S.forms_dropped ? '<p class="notice small">' + T("For safety, files added before the check was repeated had to be removed. Please add the request form again.") + "</p>" : "") +
          '<input type="file" id="f-form" accept="image/*,application/pdf" multiple hidden>' +
          '<ul class="form-list" id="form-list"></ul><button type="button" class="btn small ghost" data-act="add-form" id="add-form">📷 ' + T("Take a photo or add a file") + '</button> <span class="small" id="form-msg" role="status"></span>' +
          '<h3 class="wz-group">' + T("Doctor’s details") + "</h3>" +
          '<label for="f-doc">' + T("Doctor’s name") + '</label><input id="f-doc" maxlength="120" placeholder="Dr …" value="' + esc(S.referring_doctor || "") + '">' +
          '<label for="f-hosp">' + T("Hospital or clinic") + opt() + '</label><input id="f-hosp" maxlength="160" autocomplete="organization" value="' + esc(S.hospital || "") + '">' +
          '<label for="f-doc-c">' + T("Doctor’s phone or email") + opt(N("(optional: so we can send the report to them)")) + '</label><input id="f-doc-c" maxlength="120" value="' + esc(S.doctor_contact || "") + '">' +
          '<label for="f-diag">' + T("Diagnosis, known or suspected") + opt() + '</label><input id="f-diag" maxlength="200" value="' + esc(S.diagnosis || "") + '">' +
          '<label for="f-treat">' + T("Treatment so far") + opt() + '</label><input id="f-treat" maxlength="300" value="' + esc(S.previous_treatment || "") + '">';
      },
      after: function () {
        drawForms();
        $("#f-form").addEventListener("change", function () { Array.prototype.slice.call(this.files || []).forEach(upload); this.value = ""; });
      },
      read: function () { S.referring_doctor = clean($("#f-doc").value); S.hospital = clean($("#f-hosp").value); S.doctor_contact = clean($("#f-doc-c").value); S.diagnosis = clean($("#f-diag").value); S.previous_treatment = clean($("#f-treat").value); },
      check: function () {
        if (uploading) return T("Please wait until the file has finished uploading.");
        if (S.form_instead && !(S.forms || []).length) return T("Please add a photo or PDF of the doctor’s request form, or go back and choose the test.");
        if ((S.referring_doctor || "").length < 2 || /[<>{}\[\]\\|^~`=$%*_@#0-9;:"]/.test(S.referring_doctor)) return T("Please enter the doctor’s name (letters only).");
        if (S.doctor_contact && !/^(\+?[0-9][0-9 \-]{7,14}|[a-zA-Z0-9._%+'-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,})$/.test(S.doctor_contact)) return T("Please enter the doctor’s phone number or email, or leave it empty.");
        if ([S.hospital, S.diagnosis, S.previous_treatment].some(function (x) { return x && TEXT_BAD.test(x); })) return T("Please use plain text without symbols such as < > { }.");
        return "";
      } },

    { id: "about", title: N("A few optional questions"), skippable: true,
      html: function () {
        var q = function (id, text, list, v) { return '<label for="' + id + '">' + T(text) + "</label>" + select(id, list, v); };
        return '<p class="muted">' + T("These help us improve cancer care in our region. They are used only as you agree on the next screen. Skip them if you prefer.") + "</p>" +
          '<div class="row">' + "<div>" + q("f-fam", N("Cancer in close family?"), F.familyHistory, S.family_history) + "</div><div>" + q("f-tob", N("Tobacco"), F.tobacco, S.tobacco_use) + "</div><div>" + q("f-alc", N("Alcohol"), F.alcohol, S.alcohol_use) + "</div></div>" +
          '<div class="row">' + "<div>" + q("f-edu", N("Education"), F.education, S.education) + "</div><div>" + q("f-pay", N("Paying by"), F.paymentMode, S.payment_mode) + '</div><div><label for="f-occ">' + T("Occupation") + '</label><input id="f-occ" maxlength="80" value="' + esc(S.occupation || "") + '"></div></div>';
      },
      read: function () { S.family_history = $("#f-fam").value; S.tobacco_use = $("#f-tob").value; S.alcohol_use = $("#f-alc").value; S.education = $("#f-edu").value; S.payment_mode = $("#f-pay").value; S.occupation = clean($("#f-occ").value); },
      skip: function () { ["family_history", "tobacco_use", "alcohol_use", "education", "payment_mode", "occupation"].forEach(function (k) { S[k] = ""; }); },
      check: function () { return S.occupation && TEXT_BAD.test(S.occupation) ? T("Please use plain text for the occupation.") : ""; } },

    { id: "consent", title: N("Consent"),
      html: function () {
        if (minor()) S.consent_given_by = "guardian"; else if (!S.consent_given_by && S.who === "patient") S.consent_given_by = "self";
        var res = function (v, text) { return '<label class="check"><input type="radio" name="residual" value="' + v + '"' + (S.residual_sample === v ? " checked" : "") + "> <span>" + esc(text) + "</span></label>"; };
        return "<p>" + (RESEARCH ? T("Please read <a href=\"consent.html\" target=\"_blank\">Consent, research and biobank</a> and our <a href=\"privacy.html\" target=\"_blank\">privacy notice</a>. You can change or withdraw any choice later. Saying no to the optional items does not affect the test or care.") : T("Please read our <a href=\"consent.html\" target=\"_blank\">consent page</a> and <a href=\"privacy.html\" target=\"_blank\">privacy notice</a>.")) + "</p>" +
          (TA ? '<p class="small muted">' + T("This consent is shown in Tamil. The English wording on the consent page is the reference version.") + "</p>" : "") +
          (S.who === "clinic" ? '<p class="notice small">' + T(RESEARCH ? "You are ordering for a patient. Tick only the choices the patient (or their guardian) has agreed to." : "You are ordering for a patient. Tick the consent only if the patient (or their guardian) has agreed.") + "</p>" : "") +
          "<label>" + T("Who is giving consent?") + "</label>" + tiles("consent_given_by", minor() ? F.consentBy.filter(function (c) { return c[0] !== "self"; }) : F.consentBy, S.consent_given_by) +
          (minor() ? '<p class="small muted">' + T("The patient is under 18, so a parent or legal guardian gives consent.") + "</p>" : "") +
          '<div id="guardian"' + (S.consent_given_by && S.consent_given_by !== "self" ? "" : " hidden") + ' class="row"><div><label for="f-cname">' + T("Full name of the person giving consent") + '</label><input id="f-cname" maxlength="120" value="' + esc(S.consenter_name || "") + '"></div>' +
          '<div><label for="f-rel">' + T("Relationship to the patient") + "</label>" + select("f-rel", F.relationship, S.consenter_relationship) + "</div></div>" +
          '<div class="consent-box">' + checkbox("c-testing", S.consent_testing, T("<b>Required.</b> I agree that Pôlche Oncology Private Limited may use these details to arrange the tests, send the report to me (by WhatsApp or email) and to my doctor, bill me, and keep the records the law requires. I understand that the tests are performed, and the reports signed, by accredited partner laboratories in India on Pôlche’s behalf.")) + "</div>" +
          (RESEARCH ? '<div class="consent-box">' + checkbox("c-ci", S.consent_clinical_intelligence, T("<b>Optional.</b> Pôlche may use my information, with my name and contact details removed, to study test results and outcomes and improve cancer services in our region.")) + "</div>" +
          '<div class="consent-box">' + checkbox("c-rc", S.consent_research_contact, T("<b>Optional.</b> Pôlche may contact me about research studies approved by an ethics committee. I will decide separately for each study.")) + "</div>" +
          '<div class="consent-box"><b>' + T("Leftover sample.") + "</b> " + T("After testing, some sample, DNA or RNA may be left over. What should happen to it?") +
          res("discard", label(F.residual, "discard")) + res("biobank", label(F.residual, "biobank")) +
          '<div id="biobank-options"' + (S.residual_sample === "biobank" ? "" : " hidden") + ' class="sub-options">' +
          checkbox("c-bg", S.consent_biobank_genetic, T("Optional. My stored DNA and RNA may be used for genetic research.")) +
          checkbox("c-bs", S.consent_biobank_share_india, T("Optional. Coded samples and data may be used by approved researchers in India, including Diagnostring Laboratories Pvt Ltd (Pôlche’s research partner), under a written agreement and ethics committee approval.")) +
          checkbox("c-bc", S.consent_biobank_commercial, T("Optional. This work may lead to tests or products that are sold. I understand I will not be paid or receive any share of profits.")) + "</div>" +
          res("decide_later", label(F.residual, "decide_later")) +
          '<p class="small muted">' + T("You will not receive results from research on your sample; your own test report is not affected. Samples and data never leave India. Until an ethics committee has approved the Pôlche sample repository, nothing is kept for research: leftover material is kept only for your care and legal record-keeping, then destroyed. You can ask us at any time to destroy your stored sample.") + "</p></div>"
          : '<p class="small muted">' + T("Any sample left after testing is kept only as long as needed for the patient’s care, repeat testing and the records the law requires, then destroyed safely. Tissue blocks and slides belong to the patient and can be returned on request.") + "</p>");
      },
      picked: function (n, v) { if (n === "consent_given_by") $("#guardian").hidden = v === "self"; },
      after: function () { $$('input[name="residual"]').forEach(function (r) { r.addEventListener("change", function () { $("#biobank-options").hidden = this.value !== "biobank"; }); }); },
      read: function () {
        var r = $('input[name="residual"]:checked'); S.residual_sample = RESEARCH ? (r ? r.value : "") : "discard";
        S.consenter_name = clean($("#f-cname").value); S.consenter_relationship = $("#f-rel").value;
        S.consent_testing = $("#c-testing").checked; S.consent_clinical_intelligence = RESEARCH && $("#c-ci").checked; S.consent_research_contact = RESEARCH && $("#c-rc").checked;
        var bio = S.residual_sample === "biobank";
        S.consent_biobank_genetic = bio && $("#c-bg").checked; S.consent_biobank_share_india = bio && $("#c-bs").checked; S.consent_biobank_commercial = bio && $("#c-bc").checked;
      },
      check: function () {
        if (!S.consent_given_by) return T("Please say who is giving consent.");
        if (minor() && S.consent_given_by === "self") return T("The patient is under 18, so a parent or legal guardian must give consent.");
        if (S.consent_given_by !== "self") { if (!nameOk(S.consenter_name || "")) return T("Please enter the full name of the person giving consent."); if (!S.consenter_relationship) return T("Please choose the relationship to the patient."); }
        if (!S.consent_testing) return T("We need this consent to arrange the test. Without it we cannot accept the order.");
        if (!S.residual_sample) return T("Please choose what should happen to any leftover sample (you can choose “I will decide later”).");
        return "";
      } },

    { id: "review", title: N("Check and place your order"), next: N("Place order"),
      html: function () {
        var row = function (l, v, step) { return "<tr><th>" + esc(T(l)) + "</th><td>" + esc(v || "–") + '</td><td><button type="button" class="linkish" data-goto="' + step + '">' + T("Change") + "</button></td></tr>"; };
        var age = S.date_of_birth ? S.date_of_birth.split("-").reverse().join("/") + " (" + T("{n} years", { n: years() }) + ")" : T("{n} years", { n: S.age_years });
        var nf = (S.forms || []).length;
        return '<table class="wz-review"><tbody>' +
          row(N("Tests"), picked().map(function (id) { return byId[id].name; }).join("; ") + (S.notes ? (picked().length ? " · " : "") + T("Notes:") + " " + S.notes : "") + (!picked().length && !S.notes && S.form_instead ? T("From the request form") : ""), "tests") +
          row(N("Request form"), nf ? T(nf === 1 ? "1 file added" : "{n} files added", { n: nf }) : T("Not added"), "doctor") +
          row(N("Sample"), label(F.sampleType, S.sample_type) + " · " + label(F.sampleStatus, S.sample_status) + " · " + label(F.collection, S.collection_preference), "sample") +
          row(N("Patient"), S.patient_name + " · " + label(F.sex, S.sex) + " · " + age, "patient") +
          row(N("Mobile"), "+91 " + S.phone_local + " · " + T("updates by") + " " + label(F.updates, S.updates_channel) + (LANGS.length > 1 ? " · " + label(F.languages, S.preferred_language) : ""), "contact") +
          row(N("Email"), S.email || T("Not given"), "contact") +
          row(N("Address"), [S.address_line, S.locality, S.district, T(S.state), S.pincode].filter(Boolean).join(", "), "address") +
          row(N("Doctor"), S.referring_doctor + (S.hospital ? ", " + S.hospital : ""), "doctor") +
          row(N("Consent"), label(F.consentBy, S.consent_given_by) + (S.consent_given_by !== "self" ? " (" + S.consenter_name + ")" : "") + (RESEARCH ? " · " + T("leftover sample:") + " " + T(({ discard: "destroy", biobank: "keep for research", decide_later: "decide later" })[S.residual_sample]) : ""), "consent") +
          "</tbody></table>" +
          '<p class="small muted">' + T("When you place the order you will see the price. Nothing is charged now: our front desk calls you to confirm the test and the collection, then sends a secure payment link.") + "</p>";
      },
      check: function () { return ""; } }
  ];
  function emailHint() { var needed = S.updates_channel === "email_sms"; return needed ? T("(needed for the report)") : T("(optional)"); }

  /* ---------------- the doctor's request form: photo or PDF into private storage ---------------- */
  var MAX_FORMS = 3, MAX_BYTES = 8 * 1024 * 1024, uploading = 0;
  function uid() {   // the session's user id, from its token (files are kept under it)
    try { var p = String(S.session).split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); return JSON.parse(atob(p + "===".slice((p.length + 3) % 4))).sub || ""; } catch (e) { return ""; }
  }
  function newId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join("");
    return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join("-");
  }
  function shrink(file) {   // photos: at most 2000 pixels on the long side, saved again as JPG (drops location data)
    return new Promise(function (ok, no) {
      if (!window.createImageBitmap) return no();
      createImageBitmap(file).then(function (img) {
        var k = Math.min(1, 2000 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(function (b) { if (b) ok(b); else no(); }, "image/jpeg", 0.85);
      }, function () { no(); });
    });
  }
  function prepare(file) {
    if (file.type === "application/pdf" || /\.pdf$/i.test(file.name || "")) {
      if (file.size > MAX_BYTES) return Promise.reject(T("This PDF is larger than 8 MB. Please send a smaller file, or a photo of each page."));
      return file.slice(0, 5).text().then(function (h) { if (h !== "%PDF-") throw T("This file does not look like a PDF. Please choose a photo or a PDF."); return { blob: file, ext: "pdf", type: "application/pdf" }; });
    }
    if (!/^image\//.test(file.type) && !/\.(jpe?g|png|heic|heif|webp)$/i.test(file.name || "")) return Promise.reject(T("Please choose a photo (JPG or PNG) or a PDF."));
    return shrink(file).then(function (b) { return { blob: b, ext: "jpg", type: "image/jpeg" }; }, function () {
      if (/^image\/(jpeg|png)$/.test(file.type) && file.size <= MAX_BYTES) return { blob: file, ext: file.type === "image/png" ? "png" : "jpg", type: file.type };
      throw T("We could not open this photo. Please take it again with the camera, or choose a JPG or PNG.");
    });
  }
  function formMsg(m) { var e = $("#form-msg"); if (e) e.textContent = m || ""; }
  function drawForms() {
    var list = $("#form-list"); if (!list) return;
    list.innerHTML = (S.forms || []).map(function (f, i) {
      return "<li><span>" + (f.pdf ? "📄 " : "🖼️ ") + esc(f.name) + ' <span class="small muted">(' + f.kb + " KB) ✓ " + T("Added") + '</span></span><button type="button" class="linkish" data-act="remove-form" data-i="' + i + '">' + T("Remove") + "</button></li>";
    }).join("") + (uploading ? '<li class="muted">' + T("Uploading…") + "</li>" : "");
    $("#add-form").disabled = (S.forms || []).length + uploading >= MAX_FORMS;
  }
  function upload(file) {
    if ((S.forms || []).length + uploading >= MAX_FORMS) { formMsg(T("You can add up to 3 files. Remove one to add another.")); return; }
    uploading++; S.forms_dropped = false; drawForms(); formMsg(""); wz.err("");
    prepare(file).then(function (f) {
      if (!LIVE) return { path: "preview/" + newId() + "." + f.ext, f: f };   // preview: nothing leaves the browser
      if (!sessionOk() || !uid()) throw T("For safety, the check that you are a person has expired. Please go back to “About the patient” and press Next.");
      var path = uid() + "/" + newId() + "." + f.ext;
      return fetch(SB + "/storage/v1/object/order-request-forms/" + path, { method: "POST", headers: { apikey: C.supabaseKey, Authorization: "Bearer " + S.session, "Content-Type": f.type, "x-upsert": "false" }, body: f.blob })
        .then(function (r) {
          if (!r.ok) throw T(r.status === 413 ? "This file is too large. Please send a smaller one." : r.status === 400 || r.status === 403 ? "We could not accept this file. Too many files may have been added in this session; you can send it on WhatsApp instead." : "We could not upload the file. Please try again.");
          return { path: path, f: f };
        }, function () { throw T("No connection. Please check your internet and try again."); });
    }).then(function (x) {
      S.forms = (S.forms || []).concat({ path: x.path, name: String(file.name || "photo").slice(0, 60), kb: Math.max(1, Math.round(x.f.blob.size / 1024)), pdf: x.f.ext === "pdf" });
      wz.save();
    }, function (e) { formMsg(typeof e === "string" ? e : T("We could not upload the file. Please try again.")); })
      .then(function () { uploading--; drawForms(); });
  }
  function suggestSample() {
    var s = picked().map(function (id) { return byId[id].sample || ""; }).join(" ");
    if (!s) return "";
    if (/FFPE|block|slides/i.test(s) && !/Blood|BM|Plasma|Serum/i.test(s)) return "ffpe_block";
    if (/^(Blood|Plasma|Serum|\s)+$/i.test(s.replace(/\(.*?\)/g, ""))) return "blood";
    if (/\bBM\b/.test(s) && !/FFPE/.test(s)) return "bone_marrow";
    return "";
  }

  /* ---------------- placing the order ---------------- */
  var STEP_OF = { who: "who", tests: "tests", sample_type: "sample", sample_status: "sample", collection_preference: "sample", patient_name: "patient", sex: "patient",
    date_of_birth: "patient", human: "patient", phone: "contact", email: "contact", updates_channel: "contact", preferred_language: "contact", pincode: "address",
    address: "address", district: "address", state: "address", referring_doctor: "doctor", hospital: "doctor", doctor_contact: "doctor", about: "about",
    consent_given_by: "consent", consent_testing: "consent", residual_sample: "consent", request_form: "doctor" };
  function payload() {
    var at = (window.PolcheAttribution && window.PolcheAttribution()) || {};
    var p = { tests: picked(), phone: "+91" + S.phone_local, consent_version: CONSENT_VERSION, user_agent: navigator.userAgent.slice(0, 250),
      utm_source: at.utm_source || null, utm_medium: at.utm_medium || null, utm_campaign: at.utm_campaign || null, landing_page: at.landing_page || null, referrer_host: at.referrer_host || null };
    ["who", "notes", "patient_name", "sex", "date_of_birth", "age_years", "email", "updates_channel", "preferred_language", "address_line", "locality", "pincode", "district", "state",
      "referring_doctor", "hospital", "doctor_contact", "diagnosis", "previous_treatment", "sample_type", "sample_status", "collection_preference",
      "family_history", "tobacco_use", "alcohol_use", "education", "occupation", "payment_mode", "consent_given_by", "consenter_name", "consenter_relationship",
      "consent_testing", "consent_clinical_intelligence", "consent_research_contact", "residual_sample", "consent_biobank_genetic", "consent_biobank_share_india", "consent_biobank_commercial"]
      .forEach(function (k) { p[k] = S[k] == null ? "" : S[k]; });
    if (p.consent_given_by === "self") { p.consenter_name = ""; p.consenter_relationship = ""; }
    p.request_forms = (S.forms || []).map(function (f) { return f.path; });
    p.consent_language = TA ? "ta" : "en";   // the language the consent was shown in
    return p;
  }
  function submit() {
    if (!sessionOk()) { S.session = ""; wz.save(); wz.go("patient"); wz.err(T("For safety, the check that you are a person has expired. Please do it again, then press Next.")); return; }
    wz.setBusy(true); $("#wz-next").textContent = T("Placing your order…");
    var p = payload();
    var job = LIVE ? fetch(SB + "/rest/v1/rpc/oncology_submit", { method: "POST", headers: { "Content-Type": "application/json", apikey: C.supabaseKey, Authorization: "Bearer " + S.session }, body: JSON.stringify({ p: p }) })
      .then(function (r) { return r.json().then(function (j) { if (r.ok) return j; var e = new Error((j && j.message) || "We could not place the order."); e.field = j && j.details; e.status = r.status; throw e; }); })
      : demoSubmit(p);
    job.then(function (res) {
      wz.setBusy(false);
      S.result = res; S.done = true; wz.save();
      if (window.PolcheBasket) window.PolcheBasket.clear();
      if (window.PolcheVisit) window.PolcheVisit("order");
      showResult();
    }, function (e) {
      wz.setBusy(false); $("#wz-next").textContent = T("Place order");
      if (e.status === 401 || e.field === "human") { S.session = ""; wz.save(); }
      if (e.field && STEP_OF[e.field]) wz.go(STEP_OF[e.field]);
      wz.err(/fetch|network/i.test(e.message) ? T("No connection. Please check your internet and press the button again.") : T(e.message));
    });
  }
  /* Preview only (website not yet connected to the database): an EXAMPLE price, not a real one */
  function demoSubmit(p) {
    var lines = p.tests.map(function (id) { return { id: id, name: byId[id].name, price: 5000, unit: "" }; });
    var total = lines.length * 5000, ref = E.makeRef("PO"), tid = E.makeTrackingId("PT");
    var row = Object.assign({}, p, { ref: ref, tracking_id: tid, channel: "website", status: "requested", patient_name: p.patient_name, phone: p.phone,
      tests: lines.map(function (l) { return { id: l.id, name: l.name }; }), tests_text: lines.map(function (l) { return l.name; }).join("; "), whatsapp_updates: p.updates_channel === "whatsapp", demo_total: total || 6000,
      notes: [p.notes, p.request_forms.length ? p.request_forms.length + " request form file(s) added (preview: not uploaded)" : ""].filter(Boolean).join(". ") });
    if (window.PolcheDemo) window.PolcheDemo.createOrder(row);
    return Promise.resolve({ existing: false, ref: ref, tracking_id: tid, lines: lines, total: total, has_unit_prices: false, notes_only: !lines.length, demo: true });
  }
  function rupees(n) { return "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 }); }
  function showResult() {
    var r = S.result || {};
    $("#wz-count").textContent = T("Order placed"); $("#wz-fill").style.width = "100%"; $("#wz-nav").hidden = true; wz.err("");
    var priceRows = (r.lines || []).map(function (l) { return "<tr><th>" + esc(l.name) + "</th><td>" + rupees(l.price) + (l.unit ? " " + esc(T(l.unit)) : "") + "</td></tr>"; }).join("");
    var view = E.publicView({ ref: r.ref, tracking_id: r.tracking_id, patient_name: S.patient_name, phone: "+91" + S.phone_local, status: "requested", created_at: new Date().toISOString(),
      tests: (r.lines || []).map(function (l) { return { id: l.id, name: l.name }; }), tests_text: (r.lines || []).map(function (l) { return l.name; }).join("; ") || S.notes || T("From the request form") }, []);
    var wa = C.whatsapp ? "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent("Track " + r.tracking_id) : "";
    var by = S.updates_channel === "whatsapp" ? N("You receive a secure payment link on WhatsApp. Nothing is charged before that.") : N("You receive a secure payment link by SMS and email. Nothing is charged before that.");
    $("#wz-step").innerHTML =
      '<h2 class="wz-title" tabindex="-1">' + T(r.existing ? "This order is already placed" : "Thank you. Your order is placed.") + "</h2>" +
      "<p>" + T("Reference <b>{ref}</b>. Keep your Tracking ID: <b>{tid}</b>.", { ref: esc(r.ref), tid: esc(r.tracking_id) }) + "</p>" +
      (r.demo && !r.notes_only ? '<p class="notice warn">' + T("<b>Preview:</b> the website is not yet connected to the database, so this shows an <b>example price</b> (₹5,000 a test), not a real one.") + "</p>" : "") +
      (r.notes_only ? '<p class="notice">' + T("You did not choose a test from the list, so our front desk will tell you the price when they call, once they have checked exactly which test the doctor asked for.") + "</p>" :
        '<h3 class="wz-group">' + T("Price") + '</h3><table class="wz-review wz-fee"><tbody>' + priceRows +
        '<tr class="wz-total"><th>' + T("Total") + (r.has_unit_prices ? " " + T("(tests priced per marker are added once the number of markers is known)") : "") + "</th><td>" + rupees(r.total) + "</td></tr></tbody></table>" +
        '<p class="small muted">' + T("Home collection or courier, if you need them, are added and agreed with you before collection.") + "</p>") +
      '<h3 class="wz-group">' + T("What happens next") + '</h3><ol class="next-steps"><li>' + T("Our front desk calls you on +91 {phone} to confirm the test and how the sample will be collected.", { phone: esc(S.phone_local) }) + "</li>" +
      "<li>" + T(by) + "</li><li>" + T("You can follow every step on the tracking page.") + "</li></ol>" +
      (window.PolchePass ? '<h3 class="wz-group">' + T("Your order pass") + "</h3>" + window.PolchePass(view) : "") +
      '<div class="actions"><a class="btn" href="track.html#t=' + encodeURIComponent(r.tracking_id) + '">' + T("Track this order") + "</a>" + (wa && S.updates_channel === "whatsapp" ? '<a class="btn ghost" href="' + esc(wa) + '">' + T("Open WhatsApp") + "</a>" : "") + "</div>" +
      '<p class="small"><button type="button" class="linkish" data-act="new">' + T("Place another order") + '</button> · <a href="index.html">' + T("Home") + "</a></p>";
    var h = $(".wz-title"); if (h) h.focus();
  }

  /* ---------------- start ---------------- */
  document.addEventListener("DOMContentLoaded", function () {
    if (!$("#wz")) return;
    (window.PolcheLang ? window.PolcheLang.ready : Promise.resolve()).then(init);
  });
  function init() {
    wz = W({ key: "polche_order_v2", steps: RESEARCH ? STEPS : STEPS.filter(function (s) { return s.id !== "about"; }), onFinish: submit });
    S = wz.S;
    if (!S.tests && window.PolcheBasket) S.tests = window.PolcheBasket.list().map(function (t) { return t.id; });   // tests added on the test menu
    var want = new URLSearchParams(location.search).get("test");
    if (want && byId[want.toUpperCase()] && (S.tests || []).indexOf(want.toUpperCase()) < 0) S.tests = (S.tests || []).concat(want.toUpperCase());
    wz.save();
    document.addEventListener("click", function (ev) {
      var t = ev.target.closest && ev.target.closest("[data-test], [data-filter], [data-act]"); if (!t) return;
      if (t.hasAttribute("data-test")) {
        var id = t.getAttribute("data-test"), list = picked(), i = list.indexOf(id);
        if (i >= 0) list.splice(i, 1); else list.push(id);
        S.tests = list; S.sample_type = S.sample_type_touched ? S.sample_type : ""; wz.save(); searchTests(); drawBasket(); wz.err("");
      } else if (t.hasAttribute("data-filter")) {
        S.filter = S.filter === t.getAttribute("data-filter") ? "" : t.getAttribute("data-filter"); wz.save();
        $$("[data-filter]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-filter") === S.filter)); }); searchTests();
      } else if (t.getAttribute("data-act") === "locate") locate(t);
      else if (t.getAttribute("data-act") === "add-form") $("#f-form").click();
      else if (t.getAttribute("data-act") === "remove-form") { S.forms.splice(Number(t.getAttribute("data-i")), 1); wz.save(); drawForms(); }
      else if (t.getAttribute("data-act") === "new") { wz.reset(["phone_local", "email", "updates_channel", "preferred_language", "who", "session", "session_exp"]); wz.draw(); }
    });
    document.addEventListener("click", function (ev) { var t = ev.target.closest && ev.target.closest('[data-pick="sample_type"]'); if (t) { S.sample_type_touched = true; wz.save(); } }, true);
    $("#wz-step").addEventListener("change", function (ev) { if (ev.target.id === "f-area") S.locality = ev.target.value; });
    if (S.done && S.result) showResult(); else wz.start();
  }
})();
