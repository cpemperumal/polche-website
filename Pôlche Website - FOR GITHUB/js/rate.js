/* rate.html: the satisfaction questions sent once after a report or a completed course.
   The link is rate.html#k=<24-character token>[&l=ta]. The page shows nothing about the person.
   Database functions: feedback_form, feedback_submit, feedback_opt_out (see supabase_schema.sql). */
(function () {
  "use strict";
  var P = window.PolchePublic;
  var $ = function (s) { return document.querySelector(s); };

  /* Wording. Tamil is a DRAFT, switched off in the first version (English only): it is used only when
     js/config.js switches Tamil on, after a native speaker has checked it. */
  var TXT = {
    en: {
      sat: ["Very dissatisfied", "Dissatisfied", "Neither", "Satisfied", "Very satisfied"],
      q1_course: "How satisfied are you with your Pôlche Academia course?", q1_help_course: "About the teaching, the material and how we organised the course.",
      bad_link: "This link is not complete. Please open it again from your WhatsApp message or email.",
      not_found: "We could not find these questions. The link may be incomplete, or the questions may not be open yet.",
      answered: "Thank you, we already have your answers for this link.",
      expired: "These questions have closed. If there is something you would like us to know, please use the <a href=\"feedback.html\">suggestion box</a> or <a href=\"contact.html#grievance\">Grievances</a>.",
      error: "Something went wrong on our side. Please try again in a few minutes.",
      need_sat: "Please choose how satisfied you are (question 1).", need_rec: "Please choose a number from 0 to 10 (question 2).",
      send: "Send", sending: "Sending…", thanks_h: "Thank you", thanks: "Your answers help us improve. We read every comment.",
      unhappy: "We are sorry we let you down. If you would like a reply, please write to us through <a href=\"contact.html#grievance\">Grievances</a>; a named person will answer.",
      stopped: "Done. We will not send you these questions again.", preview: "This is an example or a preview, so nothing was saved."
    },
    ta: {
      eyebrow: "உங்கள் கருத்து", title: "எங்கள் சேவை எப்படி இருந்தது?", lead: "எங்கள் சேவை பற்றிய இரண்டு சிறிய கேள்விகள். ஒரு நிமிடத்திற்கும் குறைவாக ஆகும்.",
      loading: "கேள்விகள் திறக்கப்படுகின்றன…", q1: "Pôlche-இன் சேவையில் நீங்கள் எவ்வளவு திருப்தி அடைந்தீர்கள்?",
      q1_help: "உங்கள் பரிசோதனை முடிவுகள் பற்றி அல்ல, நாங்கள் உங்களை எப்படி கவனித்துக்கொண்டோம் என்பது பற்றி.",
      q2: "Pôlche-ஐ ஒரு நண்பருக்கு அல்லது உறவினருக்குப் பரிந்துரைக்க எவ்வளவு வாய்ப்பு உள்ளது?", not_likely: "0 = வாய்ப்பே இல்லை", very_likely: "10 = மிக அதிக வாய்ப்பு",
      q3: "நாங்கள் மேம்படுத்த வேண்டிய ஒரு விஷயம் என்ன?", optional: "(விருப்பம்)",
      comment_help: "மருத்துவ விவரங்களை இங்கே எழுத வேண்டாம். மருத்துவக் கேள்விகளுக்கு உங்கள் மருத்துவரிடம் பேசுங்கள்.",
      may_contact: "என் கருத்து பற்றி என்னைத் தொடர்பு கொள்ளலாம்.", send: "அனுப்பு", stop: "இனி இந்தக் கேள்விகளை அனுப்ப வேண்டாம்",
      sat: ["மிகவும் அதிருப்தி", "அதிருப்தி", "இரண்டும் இல்லை", "திருப்தி", "மிகவும் திருப்தி"],
      need_sat: "நீங்கள் எவ்வளவு திருப்தி என்பதைத் தேர்ந்தெடுக்கவும் (கேள்வி 1).", need_rec: "0 முதல் 10 வரை ஒரு எண்ணைத் தேர்ந்தெடுக்கவும் (கேள்வி 2).",
      sending: "அனுப்பப்படுகிறது…", thanks_h: "நன்றி", thanks: "உங்கள் பதில்கள் எங்களை மேம்படுத்த உதவும். ஒவ்வொரு கருத்தையும் நாங்கள் படிக்கிறோம்.",
      stopped: "சரி. இனி இந்தக் கேள்விகளை உங்களுக்கு அனுப்ப மாட்டோம்."
    }
  };
  var lang = "en", kind = "oncology", token = "";
  var DEMO = "DEMODEMODEMODEMODEMODEMO";   // example link from demo.html: shows the questions, saves nothing
  function t(k) { return (TXT[lang] && TXT[lang][k] != null) ? TXT[lang][k] : TXT.en[k]; }

  /* Tamil only when switched on in js/config.js (the first version is English only) */
  function taOn() { return !!(window.POLCHE && window.POLCHE.languages && window.POLCHE.languages.ta); }

  function readLink() {
    var h = location.hash.replace(/^#/, ""), q = {};
    h.split("&").forEach(function (p) { var kv = p.split("="); if (kv[0]) q[kv[0]] = decodeURIComponent(kv[1] || ""); });
    if (q.k) history.replaceState(null, "", location.pathname + location.search);   // keep the token out of the address bar and history
    return { token: String(q.k || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), lang: q.l === "ta" && taOn() ? "ta" : "en" };
  }

  function show(html, cls) { $("#rate-out").innerHTML = '<div class="notice ' + (cls || "") + '">' + html + "</div>"; }

  function scale(id, name, values, labels) {
    $(id).innerHTML = values.map(function (v, i) {
      var lab = labels ? labels[i] : String(v);
      return '<label class="rate-opt"><input type="radio" name="' + name + '" value="' + v + '"' + (labels ? ' aria-label="' + v + ": " + lab + '"' : "") + '>' +
        '<span><b>' + v + "</b>" + (labels ? "<small>" + lab + "</small>" : "") + "</span></label>";
    }).join("");
  }

  function translate() {
    document.documentElement.lang = lang === "ta" ? "ta-IN" : "en-IN";
    if (lang === "en") return;
    Array.prototype.forEach.call(document.querySelectorAll("[data-t]"), function (el) {
      var v = TXT.ta[el.getAttribute("data-t")]; if (v) el.textContent = v;
    });
  }

  function chosen(name) { var c = document.querySelector('input[name="' + name + '"]:checked'); return c ? Number(c.value) : null; }

  async function open() {
    var link = readLink(); token = link.token; lang = link.lang;
    translate();
    if (token.length !== 24) { show(t("bad_link"), "warn"); return; }
    var f;
    if (token === DEMO) f = { ok: true, kind: "oncology", preview: true };   // the example order on demo.html
    else try { f = await P.feedbackForm(token); } catch (e) { show(t("error"), "warn"); return; }
    if (f.preview) f = { ok: true, kind: "oncology", preview: true };
    if (f.missing) { show(t("error"), "warn"); return; }
    if (!f.ok) { show(t(f.reason === "answered" ? "answered" : f.reason === "expired" ? "expired" : "not_found"), f.reason === "answered" ? "ok" : "warn"); return; }
    kind = f.kind;
    if (kind === "academia") { lang = "en"; $("[data-t=q1]").textContent = t("q1_course"); $("#q1-help").textContent = t("q1_help_course"); }
    scale("#sat", "satisfaction", [1, 2, 3, 4, 5], t("sat"));
    scale("#rec", "recommend", [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    $("#rate-out").innerHTML = f.preview ? '<p class="notice small">' + t("preview") + "</p>" : "";
    $("#rate-form").hidden = false;
  }

  function fail(msg) { var e = $("#rate-err"); e.textContent = msg; e.hidden = false; }

  async function send(ev) {
    ev.preventDefault();
    var sat = chosen("satisfaction"), rec = chosen("recommend");
    $("#rate-err").hidden = true;
    if (sat == null) return fail(t("need_sat"));
    if (rec == null) return fail(t("need_rec"));
    var btn = $("#rate-form button[type=submit]"); btn.disabled = true; btn.textContent = t("sending");
    try {
      var r = token === DEMO ? { ok: true, preview: true } : await P.feedbackSubmit({ token: token, satisfaction: sat, recommend: rec, comment: $("#comment").value.trim(), may_contact: $("#may_contact").checked });
      if (!r.ok && !r.preview) { btn.disabled = false; btn.textContent = t("send"); return fail(t(r.reason === "answered" ? "answered" : "error")); }
      $("#rate-form").hidden = true;
      show("<b>" + t("thanks_h") + ".</b> " + t("thanks") + (sat <= 2 || rec <= 6 ? "<br><br>" + t("unhappy") : "") + (r.preview ? "<br><br><small>" + t("preview") + "</small>" : ""), "ok");
      $("#rate-out").focus();
    } catch (e) { btn.disabled = false; btn.textContent = t("send"); fail(t("error")); }
  }

  async function stop() {
    try { var r = token === DEMO ? { ok: true } : await P.feedbackOptOut(token); if (!r.ok && !r.preview) return fail(t("error")); }
    catch (e) { return fail(t("error")); }
    $("#rate-form").hidden = true; show(t("stopped"), "ok");
  }

  document.addEventListener("DOMContentLoaded", function () {
    $("#rate-out").setAttribute("tabindex", "-1");
    $("#rate-form").addEventListener("submit", send);
    $("#opt-out").addEventListener("click", stop);
    open();
  });
})();
