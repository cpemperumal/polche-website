/* Pôlche step-by-step forms ("wizards"): one short question per screen with Back / Next / Skip,
   a progress bar, answers kept only in this browser tab, a review with "Change" links, and
   errors shown in plain words (in other languages too, once switched on: js/lang.js). Used by the Oncology order page (js/order-wizard.js).
   The page needs: #wz, #wz-step, #wz-err, #wz-count, #wz-fill, #wz-nav, #wz-back, #wz-skip, #wz-next.

   PolcheWizard({ key, steps, onFinish, onDraw })  →  { S, save, go, draw, err, next, start, setBusy, reset }
   Each step: { id, title, html(), after(), read(), check() → "" or a message, when() → bool,
                beforeNext() → Promise of "" or a message (network work, only when Next is pressed),
                skippable, skip(), auto (go on after a tile is chosen), next: "button text" } */
(function () {
  "use strict";
  var esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  /* Wording in the visitor's language (js/lang.js); English when that file is not on the page */
  var tr = function (s, v) { return window.PolcheLang ? window.PolcheLang.t(s, v) : String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? v[k] : m; }); };

  /* Tiles: big tap targets for a choice. items: [[code, label, help], …] */
  function tiles(name, items, selected, cls) {
    return '<div class="wz-tiles ' + (cls || "") + '" role="group">' + items.map(function (it) {
      return '<button type="button" class="wz-tile" data-pick="' + esc(name) + '" data-value="' + esc(it[0]) + '" aria-pressed="' + (selected === it[0]) + '"><b>' + esc(tr(it[1])) + "</b>" + (it[2] ? "<span>" + esc(tr(it[2])) + "</span>" : "") + "</button>";
    }).join("") + "</div>";
  }
  /* A <select> with "Choose…" first. items: [[code, label], …] or plain strings */
  function select(id, items, selected, placeholder) {
    return '<select id="' + id + '"><option value="">' + esc(tr(placeholder || "Choose…")) + "</option>" + items.map(function (it) {
      var v = Array.isArray(it) ? it[0] : it, l = Array.isArray(it) ? it[1] : it;
      return '<option value="' + esc(v) + '"' + (v === selected ? " selected" : "") + ">" + esc(tr(l)) + "</option>";
    }).join("") + "</select>";
  }

  window.PolcheWizard = function (o) {
    var S = (function () { try { return JSON.parse(sessionStorage.getItem(o.key) || "null") || {}; } catch (e) { return {}; } })();
    function save() { try { sessionStorage.setItem(o.key, JSON.stringify(S)); } catch (e) {} }
    function active() { return o.steps.filter(function (s) { return !s.when || s.when(); }); }
    var cur = 0, busy = false;

    function err(msg) { var e = $("#wz-err"); e.textContent = msg || ""; e.hidden = !msg; if (msg) e.scrollIntoView({ block: "nearest" }); }
    function draw(focus) {
      var a = active(); cur = Math.max(0, Math.min(cur, a.length - 1));
      var st = a[cur];
      $("#wz-step").innerHTML = '<h2 class="wz-title" tabindex="-1">' + esc(tr(st.title)) + "</h2>" + st.html();
      $("#wz-count").textContent = tr("Step {n} of {all}", { n: cur + 1, all: a.length });
      $("#wz-fill").style.width = Math.round(((cur + 1) / a.length) * 100) + "%";
      $("#wz-back").style.visibility = cur ? "visible" : "hidden";
      $("#wz-skip").hidden = !st.skippable;
      $("#wz-next").textContent = tr(st.next || "Next");
      $("#wz-nav").hidden = false;
      err("");
      if (st.after) st.after();
      if (o.onDraw) o.onDraw(st);
      if (focus !== false) { var h = $(".wz-title"); if (h) h.focus(); }
    }
    /* Next: read the screen, check it, then move on (a step's check may return a Promise) */
    function next() {
      if (busy) return;
      var st = active()[cur];
      if (st.read) st.read();
      save();
      var e = st.check ? st.check() : "";
      if (e) { err(e); return; }
      busy = true; $("#wz-next").disabled = true;
      Promise.resolve(st.beforeNext ? st.beforeNext() : "").then(function (e2) {
        busy = false; $("#wz-next").disabled = false;
        if (e2) { err(e2); return; }
        if (cur === active().length - 1) return o.onFinish();
        cur++; draw();
      });
    }
    function back() { var st = active()[cur]; if (st.read) st.read(); save(); cur--; draw(); }
    function skip() { var st = active()[cur]; if (st.skip) st.skip(); save(); cur++; draw(); }
    function go(id) { var a = active(); for (var i = 0; i < a.length; i++) if (a[i].id === id) { cur = i; draw(); return true; } return false; }
    /* Start at the first step that still needs an answer */
    function start() { var a = active(); for (var i = 0; i < a.length; i++) { if (a[i].check && a[i].check()) { cur = i; return draw(false); } } cur = a.length - 1; draw(false); }

    document.addEventListener("click", function (ev) {
      var t = ev.target.closest ? ev.target.closest("button, [data-goto]") : null; if (!t || !$("#wz") || !$("#wz").contains(t)) return;
      if (t.id === "wz-next") return next();
      if (t.id === "wz-back") return back();
      if (t.id === "wz-skip") return skip();
      if (t.hasAttribute("data-goto")) { ev.preventDefault(); return go(t.getAttribute("data-goto")); }
      if (t.hasAttribute("data-pick")) {
        var n = t.getAttribute("data-pick"), v = t.getAttribute("data-value");
        S[n] = v; save();
        Array.prototype.forEach.call(document.querySelectorAll('[data-pick="' + n + '"]'), function (b) { b.setAttribute("aria-pressed", String(b === t)); });
        err("");
        var st = active()[cur];
        if (st.picked) st.picked(n, v);
        if (st.auto) setTimeout(next, 180);
      }
    });
    document.addEventListener("keydown", function (ev) {   // Enter = Next (except in buttons, lists and long text)
      if (ev.key !== "Enter" || !$("#wz") || !$("#wz").contains(ev.target)) return;
      if (/^(BUTTON|TEXTAREA|SELECT|A)$/.test(ev.target.tagName) || ev.target.hasAttribute("data-no-enter")) return;
      ev.preventDefault(); next();
    });

    return { S: S, save: save, go: go, draw: draw, err: err, next: next, start: start, setBusy: function (b) { busy = b; $("#wz-next").disabled = b; },
      reset: function (keep) { Object.keys(S).forEach(function (k) { if (!keep || keep.indexOf(k) < 0) delete S[k]; }); save(); cur = 0; } };
  };
  window.PolcheWizard.tiles = tiles;
  window.PolcheWizard.select = select;
  window.PolcheWizard.esc = esc;
  window.PolcheWizard.tr = tr;
})();
