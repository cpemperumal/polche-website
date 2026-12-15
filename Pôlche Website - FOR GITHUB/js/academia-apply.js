/* Pôlche Academia: step-by-step application (apply.html)
   One short question per screen. The email address is proved with a one-time code
   (behind a CAPTCHA) before any personal details are sent. Every answer is checked
   again by the database (academia_submit), which also works out the fee: the fee is
   never in the website files and is shown only at the last step, before payment. */
(function () {
  "use strict";
  var C = window.POLCHE || {}, A = window.POLCHE_ACADEMIA || {}, F = window.POLCHE_ACADEMIA_FORM || {}, E = window.PolcheEngine || {};
  var LIVE = !!(C.supabaseUrl && C.supabaseKey);
  var SB = (C.supabaseUrl || "").replace(/\/$/, "");
  var TERMS_VERSION = "2026-12-v5", CONSENT_VERSION = "2026-12-v4";
  var KEY = "polche_apply_v5";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  if (C.preview) { var m = document.createElement("meta"); m.name = "robots"; m.content = "noindex, nofollow"; document.head.appendChild(m); }

  /* ---------------- answers (kept only in this browser tab) ---------------- */
  var S = load();
  function load() { try { return JSON.parse(sessionStorage.getItem(KEY) || "null") || {}; } catch (e) { return {}; } }
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  if (!S.country_code) S.country_code = guessCountry();
  var want = new URLSearchParams(location.search).get("course");
  if (want && !S.course && courseList().some(function (c) { return c.code === want.toUpperCase(); })) S.course = want.toUpperCase();

  /* ---------------- reference lists ---------------- */
  function courseList() {
    var out = [];
    (A.programmes || []).forEach(function (p) {
      p.courses.forEach(function (c) { out.push({ code: c.code, title: c.code + " · " + c.title, sub: c.length + " · " + c.term, group: p.title }); });
      out.push({ code: p.code, title: "Full certification: all three courses", sub: "Three terms", group: p.title });
    });
    if (A.diploma) out.push({ code: A.diploma.code, title: A.diploma.title, sub: "All six courses and a capstone project", group: "Diploma" });
    return out;
  }
  function courseTitle(code) { var c = courseList().filter(function (x) { return x.code === code; })[0]; return c ? (c.code.length > 3 && c.title.indexOf("Full") === 0 ? c.group : c.title) : code; }
  var COUNTRIES = (F.countries || []).slice().sort(function (a, b) { return a[1].localeCompare(b[1]); });
  function country(code) { return (F.countries || []).filter(function (c) { return c[0] === code; })[0]; }
  function qualLabel(code) { var l = ""; (F.qualifications || []).forEach(function (g) { g[1].forEach(function (q) { if (q[0] === code) l = q[1]; }); }); return l; }
  function pair(list, code) { var x = (list || []).filter(function (p) { return p[0] === code; })[0]; return x ? x[1] : ""; }
  function category(code) { return (F.categories || []).filter(function (c) { return c.code === code; })[0]; }
  /* India unless the person taps "Use my location" and is elsewhere (browser language settings
     are not a reliable guide: many phones in India are set to US English) */
  function guessCountry() { return "IN"; }

  /* ---------------- checks (the database repeats every one of them) ---------------- */
  var BLOCKED = ["mailinator.com", "guerrillamail.com", "guerrillamail.net", "sharklasers.com", "10minutemail.com", "tempmail.com", "temp-mail.org", "yopmail.com", "trashmail.com", "getnada.com", "dispostable.com", "maildrop.cc", "fakeinbox.com", "throwawaymail.com", "mintemail.com", "mailnesia.com", "emailondeck.com", "tempail.com", "moakt.com", "example.com", "example.org", "example.net", "test.com"];
  var TYPOS = { "gmial.com": "gmail.com", "gamil.com": "gmail.com", "gmai.com": "gmail.com", "gmail.co": "gmail.com", "gmail.con": "gmail.com", "gnail.com": "gmail.com", "yaho.com": "yahoo.com", "yahoo.co": "yahoo.com", "yahooo.com": "yahoo.com", "hotmial.com": "hotmail.com", "hotmai.com": "hotmail.com", "outlok.com": "outlook.com", "outllok.com": "outlook.com", "rediffmial.com": "rediffmail.com" };
  var EMAIL_RE = /^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;
  function emailProblem(e) {
    if (!e) return "Please enter your email address.";
    if (e.length > 120 || !EMAIL_RE.test(e)) return "This does not look like a complete email address. Please check it.";
    var d = e.split("@")[1];
    if (BLOCKED.some(function (b) { return d === b || d.slice(-b.length - 1) === "." + b; })) return "Please use a personal or work email address that you check regularly (not a temporary one).";
    return "";
  }
  function emailTypo(e) { var d = (e.split("@")[1] || ""); return TYPOS[d] ? e.split("@")[0] + "@" + TYPOS[d] : ""; }
  var BAD = /[<>{}\[\]\\|^~`=$%*_@#0-9;:"]/;
  function nameProblem(n) { if (n.length < 2 || n.length > 120 || BAD.test(n) || !/\p{L}/u.test(n)) return "Please enter your full name using letters only."; return ""; }
  function textProblem(t, min, max, label) { if (t.length < min || t.length > max || /[<>{}\[\]\\|^~`=$%*@#;"]/.test(t)) return "Please enter " + label + "."; return ""; }
  function waNumber() {
    var digits = String(S.wa_local || "").replace(/\D/g, ""); if (!digits) return "";
    var dial = S.country_code === "OTHER" ? String(S.wa_dial || "").replace(/\D/g, "") : (country(S.country_code) || [])[2] || "";
    if (S.country_code !== "IN") digits = digits.replace(/^0+/, "");
    return "+" + dial + digits;
  }
  function waProblem() {
    var n = waNumber(); if (!n) return "";
    if (S.country_code === "IN" && !/^\+91[6-9]\d{9}$/.test(n)) return "Please enter the 10-digit mobile number, or skip this question.";
    if (!/^\+[1-9]\d{7,14}$/.test(n)) return "Please check the number and its country code, or skip this question.";
    return "";
  }
  function works() { return S.category === "clinician" || S.category === "industry" || (S.category === "other" && S.employment === "working"); }

  /* ---------------- sign-in with a one-time email code ---------------- */
  var auth = { token: S.token || "", email: S.verified_email || "", exp: S.token_exp || 0 };
  function signedIn() { return auth.token && auth.email && auth.email === (S.email || "").toLowerCase() && Date.now() < auth.exp - 60000; }
  function sbFetch(path, body, token) {
    return fetch(SB + path, { method: "POST", headers: { "Content-Type": "application/json", apikey: C.supabaseKey, Authorization: "Bearer " + (token || C.supabaseKey) }, body: JSON.stringify(body) })
      .then(function (r) { return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {} return { ok: r.ok, status: r.status, body: j }; }); });
  }
  function sendCode(captcha) {
    if (!LIVE) return Promise.resolve({ ok: true });
    var body = { email: S.email, create_user: true };
    if (captcha) body.gotrue_meta_security = { captcha_token: captcha };
    return sbFetch("/auth/v1/otp", body);
  }
  function checkCode(code) {
    if (!LIVE) return Promise.resolve(/^\d{6}$/.test(code) ? { ok: true, body: { access_token: "demo", expires_in: 3600 } } : { ok: false, body: { msg: "Enter the 6-digit code." } });
    return sbFetch("/auth/v1/verify", { type: "email", email: S.email, token: code });
  }

  /* ---------------- CAPTCHA (Cloudflare Turnstile) ---------------- */
  var captchaToken = "", captchaReady = false;
  function loadCaptcha(el) {
    if (!LIVE || !C.turnstileSiteKey) { captchaReady = true; return; }
    function draw() { try { window.turnstile.render(el, { sitekey: C.turnstileSiteKey, callback: function (t) { captchaToken = t; }, "expired-callback": function () { captchaToken = ""; } }); captchaReady = true; } catch (e) {} }
    if (window.turnstile) return draw();
    window.__polcheTurnstile = draw;
    var s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=__polcheTurnstile&render=explicit"; s.async = true; document.head.appendChild(s);
  }

  /* ---------------- the steps ---------------- */
  function tiles(name, items, selected, cls) {
    return '<div class="wz-tiles ' + (cls || "") + '" role="group">' + items.map(function (it) {
      return '<button type="button" class="wz-tile" data-pick="' + esc(name) + '" data-value="' + esc(it[0]) + '" aria-pressed="' + (selected === it[0]) + '"><b>' + esc(it[1]) + '</b>' + (it[2] ? '<span>' + esc(it[2]) + '</span>' : "") + "</button>";
    }).join("") + "</div>";
  }
  var STEPS = [
    { id: "course", title: "Which course would you like to join?",
      html: function () {
        var groups = {}, order = [];
        courseList().forEach(function (c) { if (!groups[c.group]) { groups[c.group] = []; order.push(c.group); } groups[c.group].push([c.code, c.title, c.sub]); });
        return order.map(function (g) { return '<h3 class="wz-group">' + esc(g) + "</h3>" + tiles("course", groups[g], S.course); }).join("") +
          '<p class="small muted">Not sure? See <a href="courses.html">what each course covers</a>.</p>';
      },
      check: function () { return S.course ? "" : "Please choose a course."; }, auto: true },
    { id: "category", title: "Which describes you best?",
      html: function () { return tiles("category", (F.categories || []).map(function (c) { return [c.code, c.title, c.help]; }), S.category, "wz-tiles-wide"); },
      check: function () { return S.category ? "" : "Please choose the one that fits you best."; }, auto: true },
    { id: "email", title: "Your email address",
      html: function () {
        var done = signedIn();
        return '<p class="muted">We send a 6-digit code to check it is yours. This keeps applications safe.</p>' +
          '<label for="f-email">Email</label><input type="email" id="f-email" autocomplete="email" inputmode="email" maxlength="120" value="' + esc(S.email || "") + '"' + (done ? " readonly" : "") + '>' +
          '<p class="small" id="typo" hidden></p>' +
          (done ? '<p class="notice ok">✓ Email confirmed. <button type="button" class="linkish" data-act="change-email">Use a different email</button></p>' :
          '<div id="captcha" class="wz-captcha"></div>' +
          '<div class="actions"><button type="button" class="btn" data-act="send-code">' + (S.code_sent ? "Send a new code" : "Send me a code") + '</button></div>' +
          '<div id="code-box"' + (S.code_sent ? "" : " hidden") + '><label for="f-code">The 6-digit code from the email</label><input id="f-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}">' +
          '<p class="small muted">Check your spam folder if it has not arrived within a minute.' + (LIVE ? "" : " <b>Preview:</b> any 6 digits work.") + '</p>' +
          '<div class="actions"><button type="button" class="btn gold" data-act="check-code">Confirm my email</button></div></div>');
      },
      after: function () { if (!signedIn()) loadCaptcha($("#captcha")); var i = $("#f-email"); if (i) i.addEventListener("input", showTypo); showTypo(); },
      check: function () { return signedIn() ? "" : "Please confirm your email address with the code we send."; } },
    { id: "name", title: "Your full name",
      html: function () { return '<p class="muted">As it should appear on your certificate.</p><label for="f-name">Full name</label><input id="f-name" autocomplete="name" maxlength="120" value="' + esc(S.full_name || "") + '">'; },
      read: function () { S.full_name = $("#f-name").value.replace(/\s+/g, " ").trim(); },
      check: function () { return nameProblem(S.full_name || ""); } },
    { id: "place", title: "Where are you based?",
      html: function () {
        return '<button type="button" class="btn small ghost" data-act="locate">📍 Use my location</button> <span class="small muted" id="loc-msg"></span>' +
          '<label for="f-country">Country</label><select id="f-country">' +
          '<option value="IN"' + (S.country_code === "IN" ? " selected" : "") + '>India</option><option disabled>──────────</option>' +
          COUNTRIES.filter(function (c) { return c[0] !== "IN"; }).map(function (c) { return '<option value="' + c[0] + '"' + (S.country_code === c[0] ? " selected" : "") + ">" + esc(c[1]) + "</option>"; }).join("") +
          '<option value="OTHER"' + (S.country_code === "OTHER" ? " selected" : "") + '>Other (type it in)</option></select>' +
          '<div id="country-other"' + (S.country_code === "OTHER" ? "" : " hidden") + '><label for="f-country-other">Your country</label><input id="f-country-other" maxlength="60" value="' + esc(S.country_other || "") + '"></div>' +
          '<label for="f-city">City or town</label><input id="f-city" autocomplete="address-level2" maxlength="80" value="' + esc(S.city || "") + '">' +
          '<p class="small muted">Learners outside India pay in US dollars.</p>';
      },
      after: function () { $("#f-country").addEventListener("change", function () { $("#country-other").hidden = this.value !== "OTHER"; }); },
      read: function () { S.country_code = $("#f-country").value; S.country_other = ($("#f-country-other").value || "").trim(); S.city = $("#f-city").value.replace(/\s+/g, " ").trim(); },
      check: function () { if (S.country_code === "OTHER" && textProblem(S.country_other || "", 2, 60, "the name of your country")) return "Please type the name of your country."; return textProblem(S.city || "", 2, 80, "your city or town"); } },
    { id: "whatsapp", title: "Your WhatsApp number", skippable: true,
      html: function () {
        var c = country(S.country_code), dial = c ? c[2] : "";
        return '<p class="muted">Optional. If you give it, we send your seat, payment, joining details and certificate on WhatsApp as well as by email.</p>' +
          '<label for="f-wa">WhatsApp number</label><div class="wz-phone">' +
          (S.country_code === "OTHER" ? '<input id="f-dial" aria-label="Country code" placeholder="+code" maxlength="5" value="' + esc(S.wa_dial || "") + '">' : '<span class="wz-dial">+' + esc(dial) + "</span>") +
          '<input id="f-wa" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="16" value="' + esc(S.wa_local || "") + '" placeholder="' + (S.country_code === "IN" ? "98765 43210" : "") + '"></div>';
      },
      read: function () { S.wa_local = $("#f-wa").value.trim(); var d = $("#f-dial"); if (d) S.wa_dial = d.value.trim(); S.updates = waNumber() ? "whatsapp" : "email"; },
      skip: function () { S.wa_local = ""; S.updates = "email"; },
      check: function () { return waProblem(); } },
    { id: "qualification", title: "Your highest completed qualification",
      html: function () {
        return '<label for="f-q">Qualification</label><select id="f-q"><option value="">Choose…</option>' +
          (F.qualifications || []).map(function (g) { return '<optgroup label="' + esc(g[0]) + '">' + g[1].map(function (q) { return '<option value="' + q[0] + '"' + (S.qualification === q[0] ? " selected" : "") + ">" + esc(q[1]) + "</option>"; }).join("") + "</optgroup>"; }).join("") + "</select>" +
          '<div id="q-other"' + (S.qualification === "other" ? "" : " hidden") + '><label for="f-q-other">Your qualification</label><input id="f-q-other" maxlength="120" value="' + esc(S.qualification_other || "") + '"></div>' +
          '<label for="f-inst">University or institution that awarded it</label><input id="f-inst" maxlength="160" autocomplete="organization" value="' + esc(S.qualification_institution || "") + '">';
      },
      after: function () { $("#f-q").addEventListener("change", function () { $("#q-other").hidden = this.value !== "other"; }); },
      read: function () { S.qualification = $("#f-q").value; S.qualification_other = $("#f-q-other").value.trim(); S.qualification_institution = $("#f-inst").value.replace(/\s+/g, " ").trim(); },
      check: function () {
        if (!S.qualification) return "Please choose your highest completed qualification.";
        if (S.qualification === "other" && textProblem(S.qualification_other || "", 2, 120, "your qualification")) return "Please type your qualification.";
        return textProblem(S.qualification_institution || "", 2, 160, "the university or institution that awarded it");
      } },
    { id: "working", title: "Are you working at present?", when: function () { return S.category === "other"; },
      html: function () { return tiles("employment", [["working", "Yes"], ["not_working", "No"]], S.employment); },
      check: function () { return S.employment ? "" : "Please choose yes or no."; }, auto: true },
    { id: "experience", title: "Years of work experience", when: works,
      html: function () { return '<p class="muted">In your current field, counted from your qualification.</p>' + tiles("experience", F.experience || [], S.experience, "wz-tiles-3"); },
      check: function () { return S.experience ? "" : "Please choose your years of experience."; }, auto: true },
    { id: "extras", title: "Two last questions", skippable: true,
      html: function () {
        return '<label for="f-heard">How did you hear about Pôlche Academia? <span class="opt">(optional)</span></label><select id="f-heard"><option value="">Choose…</option>' +
          (F.howHeard || []).map(function (h) { return '<option value="' + h[0] + '"' + (S.how_heard === h[0] ? " selected" : "") + ">" + esc(h[1]) + "</option>"; }).join("") + "</select>" +
          '<div id="heard-other"' + (S.how_heard === "other" ? "" : " hidden") + '><label for="f-heard-other">Where?</label><input id="f-heard-other" maxlength="100" value="' + esc(S.how_heard_other || "") + '"></div>' +
          '<label style="margin-top:16px">Would you like to apply for a Pôlche Academia Scholarship?</label>' +
          tiles("scholarship", [["no", "No"], ["yes", "Yes, please consider me"]], S.scholarship || "no") +
          '<p class="small muted">' + esc(A.scholarshipNote || "") + "</p>";
      },
      after: function () { $("#f-heard").addEventListener("change", function () { $("#heard-other").hidden = this.value !== "other"; }); },
      read: function () { S.how_heard = $("#f-heard").value; S.how_heard_other = $("#f-heard-other").value.trim(); S.scholarship = S.scholarship || "no"; },
      skip: function () { S.how_heard = ""; S.scholarship = "no"; },
      check: function () { return ""; } },
    { id: "agree", title: "Before you send",
      html: function () {
        var c = function (n, req, text) { return '<label class="check"><input type="checkbox" id="c-' + n + '"' + (S[n] ? " checked" : "") + '> <span>' + (req ? "<b>Required.</b> " : "<b>Optional.</b> ") + text + "</span></label>"; };
        return c("adult_confirmed", true, "I am 18 or over.") +
          '<div class="consent-box">' + c("consent_processing", true, 'Pôlche Oncology Private Limited (Pôlche Academia) may use these details to assess my application, enrol me, take payment, issue certificates and keep the records the law requires. (<a href="privacy.html" target="_blank">Privacy notice</a>)') + "</div>" +
          '<div class="consent-box">' + c("terms_accepted", true, 'I accept the <a href="terms.html#academia-conduct" target="_blank">learner conduct, attendance and fee terms</a>. In short: respectful behaviour, at least 75% attendance for a certificate, and true information about myself. If I am disqualified for breaking them, after a warning and a chance to reply, the course fee is not refunded and I may be barred from other Pôlche Academia courses.') + "</div>" +
          '<div class="consent-box"><b>Recordings.</b> Live sessions are recorded so that learners can watch them later. Your voice, image, name and chat messages may appear if you take part. You can keep your camera off and use a display name of your choice.</div>' +
          '<div class="consent-box">' + c("consent_media", false, "Pôlche may use my photograph, video and audio clips from sessions, my name and any testimonial I give, in its marketing and publications. I can withdraw this at any time for future use.") + "</div>" +
          '<div class="consent-box">' + c("consent_marketing", false, "Send me news about future courses. I can unsubscribe at any time.") + "</div>";
      },
      read: function () { ["adult_confirmed", "consent_processing", "terms_accepted", "consent_media", "consent_marketing"].forEach(function (n) { S[n] = $("#c-" + n).checked; }); },
      check: function () {
        if (!S.adult_confirmed) return "Please confirm you are 18 or over. If you are younger, please write to us so a parent or guardian can apply with you.";
        if (!S.consent_processing) return "Please agree to the use of your details for this application.";
        if (!S.terms_accepted) return "Please accept the learner conduct, attendance and fee terms.";
        return "";
      } },
    { id: "review", title: "Check your answers", next: "Send my application",
      html: function () {
        var row = function (label, value, step) { return "<tr><th>" + esc(label) + "</th><td>" + esc(value || "–") + '</td><td><button type="button" class="linkish" data-goto="' + step + '">Change</button></td></tr>'; };
        var c = country(S.country_code), cat = category(S.category) || {};
        return '<table class="wz-review"><tbody>' +
          row("Course", courseTitle(S.course), "course") + row("You are", cat.title, "category") + row("Email", S.email, "email") +
          row("Name", S.full_name, "name") + row("Place", (S.city || "") + ", " + (S.country_code === "OTHER" ? S.country_other : (c ? c[1] : "")), "place") +
          row("WhatsApp", waNumber() || "Not given", "whatsapp") +
          row("Qualification", (S.qualification === "other" ? S.qualification_other : qualLabel(S.qualification)) + ", " + (S.qualification_institution || ""), "qualification") +
          (works() ? row("Experience", pair(F.experience, S.experience), "experience") : "") +
          row("Scholarship", S.scholarship === "yes" ? "Yes, please consider me" : "No", "extras") +
          "</tbody></table><p class=\"small muted\">After you send this, you will see your fee and can pay securely.</p>";
      },
      check: function () { return ""; } }
  ];

  /* ---------------- moving between steps ---------------- */
  function active() { return STEPS.filter(function (s) { return !s.when || s.when(); }); }
  var cur = 0;
  function startIndex() {
    var a = active();
    for (var i = 0; i < a.length; i++) { if (a[i].check && a[i].check()) return i; }
    return a.length - 1;
  }
  function err(msg) { var e = $("#wz-err"); e.textContent = msg || ""; e.hidden = !msg; }
  function draw(focus) {
    var a = active(); if (cur >= a.length) cur = a.length - 1; if (cur < 0) cur = 0;
    var st = a[cur];
    $("#wz-step").innerHTML = '<h2 class="wz-title" tabindex="-1">' + esc(st.title) + "</h2>" + st.html();
    $("#wz-count").textContent = "Step " + (cur + 1) + " of " + a.length;
    $("#wz-fill").style.width = Math.round(((cur + 1) / a.length) * 100) + "%";
    $("#wz-back").style.visibility = cur ? "visible" : "hidden";
    $("#wz-skip").hidden = !st.skippable;
    $("#wz-next").textContent = st.next || "Next";
    $("#wz-next").hidden = st.id === "email" && !signedIn();   // the email step has its own buttons
    err("");
    if (st.after) st.after();
    if (focus !== false) { var h = $(".wz-title"); if (h) h.focus(); }
  }
  function next() {
    var st = active()[cur];
    if (st.read) st.read();
    var e = st.check ? st.check() : "";
    save();
    if (e) { err(e); return; }
    if (st.id === "review") return send();
    cur++; draw();
  }
  function back() { var st = active()[cur]; if (st.read) st.read(); save(); cur--; draw(); }
  function skip() { var st = active()[cur]; if (st.skip) st.skip(); save(); cur++; draw(); }
  function go(id) { var a = active(); for (var i = 0; i < a.length; i++) if (a[i].id === id) { cur = i; draw(); return; } }

  function showTypo() {
    var i = $("#f-email"), t = $("#typo"); if (!i || !t) return;
    var s = emailTypo(i.value.trim().toLowerCase());
    t.hidden = !s; if (s) t.innerHTML = 'Did you mean <button type="button" class="linkish" data-fix-email="' + esc(s) + '">' + esc(s) + "</button>?";
  }

  /* ---------------- clicks ---------------- */
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest ? ev.target.closest("button, [data-goto]") : null; if (!t || !$("#wz").contains(t)) return;
    if (t.id === "wz-next") return next();
    if (t.id === "wz-back") return back();
    if (t.id === "wz-skip") return skip();
    if (t.hasAttribute("data-goto")) return go(t.getAttribute("data-goto"));
    if (t.hasAttribute("data-fix-email")) { $("#f-email").value = t.getAttribute("data-fix-email"); showTypo(); return; }
    if (t.hasAttribute("data-pick")) {
      var n = t.getAttribute("data-pick"), v = t.getAttribute("data-value");
      S[n] = v; save();
      $$('[data-pick="' + n + '"]').forEach(function (b) { b.setAttribute("aria-pressed", String(b === t)); });
      var st = active()[cur];
      if (st.auto) setTimeout(next, 180);
      return;
    }
    var act = t.getAttribute("data-act");
    if (act === "send-code") return onSendCode(t);
    if (act === "check-code") return onCheckCode(t);
    if (act === "change-email") { auth = { token: "", email: "", exp: 0 }; S.token = S.verified_email = ""; S.token_exp = 0; S.code_sent = false; save(); draw(); return; }
    if (act === "locate") return locate(t);
    if (act === "pay") return pay(t);
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter" || !$("#wz") || !$("#wz").contains(ev.target)) return;
    if (ev.target.tagName === "BUTTON" || ev.target.tagName === "TEXTAREA" || ev.target.tagName === "SELECT") return;
    ev.preventDefault();
    if (ev.target.id === "f-code") return onCheckCode($('[data-act="check-code"]'));
    if (ev.target.id === "f-email" && !signedIn()) return onSendCode($('[data-act="send-code"]'));
    next();
  });

  var lastSend = 0;
  function onSendCode(btn) {
    var e = $("#f-email").value.trim().toLowerCase(); S.email = e; save();
    var p = emailProblem(e); if (p) return err(p);
    if (LIVE && C.turnstileSiteKey && !captchaToken) return err("Please complete the check above (it shows you are a person), then press the button again.");
    if (Date.now() - lastSend < 30000) return err("Please wait half a minute before asking for another code.");
    btn.disabled = true; err("");
    sendCode(captchaToken).then(function (r) {
      btn.disabled = false;
      if (!r.ok) {
        captchaToken = ""; try { window.turnstile && window.turnstile.reset(); } catch (x) {}
        return err(r.status === 429 ? "Too many codes have been asked for. Please wait a few minutes and try again." : "We could not send the code. Please check the address and try again.");
      }
      lastSend = Date.now(); S.code_sent = true; save();
      $("#code-box").hidden = false; btn.textContent = "Send a new code"; $("#f-code").focus();
    }, function () { btn.disabled = false; err("No connection. Please check your internet and try again."); });
  }
  function onCheckCode(btn) {
    var code = ($("#f-code").value || "").replace(/\D/g, "");
    if (code.length !== 6) return err("Please enter the 6-digit code from the email.");
    btn.disabled = true;
    checkCode(code).then(function (r) {
      btn.disabled = false;
      if (!r.ok || !r.body || !r.body.access_token) return err("That code is not right or has expired. Please check it, or ask for a new code.");
      auth = { token: r.body.access_token, email: S.email, exp: Date.now() + (r.body.expires_in || 3600) * 1000 };
      S.token = auth.token; S.verified_email = auth.email; S.token_exp = auth.exp; save();
      next();
    }, function () { btn.disabled = false; err("No connection. Please check your internet and try again."); });
  }

  /* ---------------- location: only when the person asks ---------------- */
  function locate(btn) {
    var msg = $("#loc-msg");
    if (!navigator.geolocation) { msg.textContent = "Your browser cannot share its location. Please choose below."; return; }
    btn.disabled = true; msg.textContent = "Finding your city…";
    navigator.geolocation.getCurrentPosition(function (pos) {
      var u = "https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=" + pos.coords.latitude.toFixed(3) + "&longitude=" + pos.coords.longitude.toFixed(3) + "&localityLanguage=en";
      fetch(u).then(function (r) { return r.json(); }).then(function (j) {
        btn.disabled = false;
        var cc = String(j.countryCode || "").toUpperCase(), city = j.city || j.locality || "";
        if (cc && country(cc)) { $("#f-country").value = cc; $("#country-other").hidden = true; }
        if (city) $("#f-city").value = city;
        msg.textContent = city || cc ? "Filled in. Please check it." : "We could not find your city. Please type it.";
      }, function () { btn.disabled = false; msg.textContent = "We could not find your city. Please type it."; });
    }, function () { btn.disabled = false; msg.textContent = "Location not shared. Please choose below."; }, { timeout: 10000, maximumAge: 600000 });
  }

  /* ---------------- sending the application ---------------- */
  function payload() {
    var at = (window.PolcheAttribution && window.PolcheAttribution()) || {};
    return { course: S.course, category: S.category, full_name: S.full_name, country_code: S.country_code, country_other: S.country_other || "",
      city: S.city, whatsapp: waNumber(), updates_channel: S.updates || "email", qualification: S.qualification, qualification_other: S.qualification_other || "",
      qualification_institution: S.qualification_institution, employment: S.employment || "", experience: works() ? S.experience : "",
      how_heard: S.how_heard || "", how_heard_other: S.how_heard_other || "", scholarship_request: S.scholarship === "yes",
      adult_confirmed: !!S.adult_confirmed, consent_processing: !!S.consent_processing, consent_media: !!S.consent_media, consent_marketing: !!S.consent_marketing,
      terms_accepted: !!S.terms_accepted, terms_version: TERMS_VERSION, consent_version: CONSENT_VERSION,
      user_agent: navigator.userAgent.slice(0, 250), utm_source: at.utm_source || null, utm_medium: at.utm_medium || null, utm_campaign: at.utm_campaign || null,
      landing_page: at.landing_page || null, referrer_host: at.referrer_host || null };
  }
  var STEP_OF = { email: "email", course: "course", category: "category", full_name: "name", country: "place", city: "place", whatsapp: "whatsapp",
    qualification: "qualification", qualification_institution: "qualification", employment: "working", experience: "experience", how_heard: "extras",
    adult_confirmed: "agree", consent_processing: "agree", terms_accepted: "agree" };
  function send() {
    if (!signedIn()) { go("email"); err("Your email confirmation has expired. Please confirm it again."); return; }
    var btn = $("#wz-next"); btn.disabled = true; btn.textContent = "Sending…";
    var p = payload();
    var job = LIVE ? sbFetch("/rest/v1/rpc/academia_submit", { p: p }, auth.token).then(function (r) {
      if (r.ok) return r.body;
      var b = r.body || {}; var e = new Error(b.message || "Could not send your application."); e.field = b.details; e.status = r.status; throw e;
    }) : demoSubmit(p);
    job.then(function (res) {
      btn.disabled = false; btn.textContent = "Send my application";
      S.result = res; S.done = true; save();
      if (window.PolcheVisit) window.PolcheVisit("apply");
      showResult();
    }, function (e) {
      btn.disabled = false; btn.textContent = "Send my application";
      if (e.status === 401 || e.field === "email") { auth = { token: "", email: "", exp: 0 }; S.token = ""; save(); }
      if (e.field && STEP_OF[e.field]) { go(STEP_OF[e.field]); }
      err(e.message || "Could not send your application. Please try again.");
    });
  }

  /* Preview only (website not yet connected): an EXAMPLE fee, not a real one */
  function demoSubmit(p) {
    var base = 10000, factor = { clinician: 1, student: 0.9, industry: 1.25, other: 1 }[p.category] || 1;
    var india = p.country_code === "IN", fee = india ? Math.round(base * factor / 10) * 10 : Math.ceil(base * factor * 2 / 95 / 5) * 5;
    var gst = india ? Math.round(fee * 0.18 * 100) / 100 : 0;
    var ref = E.makeRef ? E.makeRef("PA") : "PA-000000-DEMO0", tid = E.makeTrackingId ? E.makeTrackingId("AP") : "";
    var row = { ref: ref, tracking_id: tid, courses: p.course, course_title: courseTitle(p.course), full_name: p.full_name, email: S.email, phone: p.whatsapp || null,
      fee_confirmed: fee, fee_currency: india ? "INR" : "USD", fee_gst: gst, fee_total: fee + gst, whatsapp_updates: p.updates_channel === "whatsapp", channel: "website", status: "applied" };
    var made = window.PolcheDemo ? window.PolcheDemo.createApplication(row) : Promise.resolve(row);
    return Promise.resolve(made).then(function (r) {
      return { existing: false, ref: r.ref || ref, tracking_id: r.tracking_id || tid, course_title: row.course_title, currency: row.fee_currency, fee: fee, gst: gst, total: fee + gst, category: p.category, demo: true };
    });
  }

  function money(n, cur) { return E.money ? E.money(n, cur) : (cur === "USD" ? "US$" : "₹") + Number(n).toLocaleString(cur === "USD" ? "en-US" : "en-IN"); }
  function showResult() {
    var r = S.result || {}, cat = category(r.category || S.category) || {};
    $("#wz-count").textContent = "Application sent"; $("#wz-fill").style.width = "100%";
    $("#wz-nav").hidden = true; err("");
    var feeRows = '<tr><th>Course</th><td>' + esc(r.course_title || courseTitle(S.course)) + "</td></tr>" +
      "<tr><th>Fee category</th><td>" + esc(cat.title || "") + "</td></tr>" +
      "<tr><th>Fee</th><td>" + money(r.fee, r.currency) + "</td></tr>" +
      (Number(r.gst) ? "<tr><th>GST (18%)</th><td>" + money(r.gst, r.currency) + "</td></tr>" : "") +
      '<tr class="wz-total"><th>Total to pay</th><td>' + money(r.total, r.currency) + "</td></tr>";
    var view = E.publicApplicationView ? E.publicApplicationView({ ref: r.ref, tracking_id: r.tracking_id, full_name: S.full_name, status: "applied", created_at: new Date().toISOString(), course_title: r.course_title }, []) : null;
    var paid = r.payment_status === "paid";
    $("#wz-step").innerHTML =
      '<h2 class="wz-title" tabindex="-1">' + (r.existing ? "You have already applied for this course" : "Thank you. Your application is in.") + "</h2>" +
      "<p>Reference <b>" + esc(r.ref) + "</b>. We have saved it against <b>" + esc(S.email) + "</b>.</p>" +
      (r.demo ? '<p class="notice warn"><b>Preview:</b> the website is not yet connected, so this is an <b>example fee</b> worked out from ₹10,000, not a real one.</p>' : "") +
      '<h3 class="wz-group">Your fee</h3><table class="wz-review wz-fee"><tbody>' + feeRows + "</tbody></table>" +
      (r.category === "student" ? '<p class="small muted">Please keep your student or trainee identity card ready: we may ask for it before the course starts.</p>' : "") +
      (r.category === "other" ? '<p class="small muted">Pôlche Academia will check the fee category with you before the course starts.</p>' : "") +
      (paid ? '<p class="notice ok">✓ Paid. Thank you.</p>' :
        '<div class="actions"><button type="button" class="btn gold" data-act="pay">Pay ' + money(r.total, r.currency) + ' securely</button><a class="btn ghost" href="course-status.html#t=' + encodeURIComponent(r.tracking_id) + '">Pay later</a></div>' +
        '<p class="small muted">Razorpay: UPI, cards and net banking' + (r.currency === "USD" ? "; international cards in US dollars" : "") + '. Paying confirms your place, subject to seats; if the class is full we refund you in full or move you to the next term. See <a href="refunds.html#courses">refunds</a>.</p>') +
      '<div id="pay-msg" role="status"></div>' +
      (view && window.PolchePass ? '<h3 class="wz-group">Your application pass</h3>' + window.PolchePass(view) : "") +
      '<p class="small"><a href="course-status.html#t=' + encodeURIComponent(r.tracking_id) + '">Track this application</a> · <button type="button" class="linkish" data-act="new">Start a new application</button></p>';
    var h = $(".wz-title"); if (h) h.focus();
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest && ev.target.closest('[data-act="new"]'); if (!t) return;
    var keep = { email: S.email, token: S.token, verified_email: S.verified_email, token_exp: S.token_exp, country_code: S.country_code };
    S = keep; save(); $("#wz-nav").hidden = false; cur = 0; draw();
  });

  function pay(btn) {
    var r = S.result || {}, msg = $("#pay-msg");
    if (r.demo || !LIVE) {
      if (window.PolcheDemoPay) window.PolcheDemoPay({ kind: "application", ref: r.ref, tracking_id: r.tracking_id, fee: r.fee, fee_total: r.total, currency: r.currency }, function () { r.payment_status = "paid"; S.result = r; save(); showResult(); });
      return;
    }
    if (!signedIn()) { msg.innerHTML = '<p class="notice warn">For your safety, payment links are only made for a confirmed email. Please <a href="course-status.html#t=' + encodeURIComponent(r.tracking_id) + '">pay from your tracking page</a> or the link in your email.</p>'; return; }
    btn.disabled = true; msg.textContent = "Preparing your secure payment page…";
    fetch(SB + "/functions/v1/academia-pay", { method: "POST", headers: { "Content-Type": "application/json", apikey: C.supabaseKey, Authorization: "Bearer " + auth.token }, body: JSON.stringify({ ref: r.ref }) })
      .then(function (x) { return x.json().then(function (j) { return { ok: x.ok, j: j }; }); })
      .then(function (o) {
        btn.disabled = false;
        if (o.ok && o.j.pay_url && /^https:\/\/(rzp\.io|razorpay\.com|[a-z0-9.-]+\.razorpay\.com)\//.test(o.j.pay_url)) { location.href = o.j.pay_url; return; }
        msg.innerHTML = '<p class="notice warn">' + esc((o.j && o.j.message) || "Could not open the payment page. Please try again.") + "</p>";
      }, function () { btn.disabled = false; msg.innerHTML = '<p class="notice warn">No connection. Please try again.</p>'; });
  }

  /* ---------------- start ---------------- */
  document.addEventListener("DOMContentLoaded", function () {
    if (!$("#wz")) return;
    if (S.done && S.result) { showResult(); return; }
    cur = startIndex(); if (cur > 0 && !S.course) cur = 0;
    draw(false);
  });
})();
