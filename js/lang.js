/* Languages of the patient pages: order (order.html), tracking (track.html) and the patient
   part of the home page. The FIRST VERSION IS ENGLISH ONLY: with js/config.js saying
   languages: { en: "English" } this file does nothing visible.
   Later, to add a language (for example Tamil, code "ta"):
   - put its wording in data/lang-ta.js (window.POLCHE_WORDING.ta = { "English text": "…" });
   - add it to js/config.js: languages: { en: "English", ta: "<the word Tamil in Tamil script>" }.
   Then a button in the page header switches language, ?lang=ta in a link opens the page in it,
   and the choice is remembered in the browser. Missing lines stay in English.
   Steps and checks: backend/languages/README.md.
   In code:  PolcheLang.t("English text")  or  PolcheLang.t("Step {n} of {all}", { n: 2, all: 9 })
   In HTML:  plain text is matched as it is; for text with links or bold, add data-i18n to the
             element and use its inner HTML (spaces tidied) as the key. Parts marked
             data-no-i18n are never translated. Pôlche Academia stays in English only. */
(function () {
  "use strict";
  var KEY = "polche_lang";
  var NAMES = (window.POLCHE && window.POLCHE.languages) || { en: "English" };   // languages switched on
  var on = function (l) { return l !== "en" && Object.prototype.hasOwnProperty.call(NAMES, l); };
  function store(l) { try { localStorage.setItem(KEY, l); } catch (e) {} }
  function pick() {
    var q = null; try { q = new URLSearchParams(location.search).get("lang"); } catch (e) {}
    if (q === "en" || on(q)) { store(q); return q; }
    var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
    return on(saved) ? saved : "en";
  }
  var lang = pick(), WORDS = {};
  var tidy = function (s) { return String(s).replace(/\s+/g, " ").trim(); };

  /* The wording file is downloaded only when another language is chosen. Pages start drawing
     when PolcheLang.ready resolves; meanwhile the page is hidden for at most 3 seconds. */
  var ready = lang === "en" ? Promise.resolve() : new Promise(function (done) {
    var root = document.documentElement; root.classList.add("lang-wait");
    var finish = function () { WORDS = (window.POLCHE_WORDING || {})[lang] || {}; root.classList.remove("lang-wait"); done(); };
    var sc = document.createElement("script"); sc.src = "data/lang-" + lang + ".js"; sc.async = false;
    sc.onload = finish; sc.onerror = finish;   // if it cannot load, the page simply stays in English
    setTimeout(finish, 3000);
    document.head.appendChild(sc);
  });

  function t(en, vars) {
    var s = lang !== "en" && WORDS[en] != null ? WORDS[en] : en;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? String(vars[k]) : m; });
    return s;
  }

  /* Translate what is already on the page (the parts drawn by scripts use t()) */
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|CODE)$/;
  function translatePage(root) {
    if (lang === "en") return;
    root = root || document.body;
    Array.prototype.forEach.call(root.querySelectorAll("[data-i18n]"), function (el) {
      var k = tidy(el.innerHTML); if (WORDS[k] != null) el.innerHTML = WORDS[k];
    });
    var walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      for (var p = n.parentNode; p && p !== root.parentNode; p = p.parentNode) {
        if (p.nodeType === 1 && (SKIP.test(p.tagName) || p.hasAttribute("data-no-i18n"))) return NodeFilter.FILTER_REJECT;
      }
      return WORDS[tidy(n.nodeValue)] != null ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    } });
    var nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach(function (n) { var m = /^(\s*)[\s\S]*?(\s*)$/.exec(n.nodeValue); n.nodeValue = m[1] + WORDS[tidy(n.nodeValue)] + m[2]; });
    Array.prototype.forEach.call(root.querySelectorAll("[placeholder],[aria-label],[title]"), function (el) {
      ["placeholder", "aria-label", "title"].forEach(function (a) { var v = el.getAttribute(a); if (v && WORDS[tidy(v)] != null) el.setAttribute(a, WORDS[tidy(v)]); });
    });
    if (WORDS[document.title] != null) document.title = WORDS[document.title];
  }

  function set(l) {
    store(l);
    var q = new URLSearchParams(location.search); q.delete("lang");
    var s = q.toString(), url = location.pathname + (s ? "?" + s : "");
    if (url === location.pathname + location.search) location.reload();   // same address: replace() would only jump to the #part
    else location.replace(url + location.hash);
  }

  /* One button in the page header for each other language switched on (none when English only) */
  function addSwitches() {
    var host = document.querySelector(".header-inner"); if (!host || host.querySelector(".lang-switch")) return;
    Object.keys(NAMES).filter(function (l) { return l !== lang; }).forEach(function (l) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "lang-switch"; b.lang = l; b.setAttribute("data-no-i18n", "");
      b.textContent = NAMES[l]; b.setAttribute("aria-label", NAMES[l] + (l === "en" ? "" : " (" + l + ")"));
      b.addEventListener("click", function () { set(l); });
      host.appendChild(b);
    });
  }

  if (lang !== "en") document.documentElement.lang = lang + "-IN";
  document.addEventListener("DOMContentLoaded", function () { ready.then(function () { addSwitches(); translatePage(); }); });
  window.PolcheLang = { lang: lang, ta: lang === "ta", languages: Object.keys(NAMES), t: t, set: set, translatePage: translatePage, ready: ready };
})();
