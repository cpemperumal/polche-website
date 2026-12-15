/* Home page: "Where do I start?" and the published figures.
   Without JavaScript all three panels are simply shown one after another. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  /* ---------- Where do I start? ---------- */
  function setupStart() {
    var tiles = $$("[data-start]"), panels = $$(".start-panel");
    if (!tiles.length) return;
    function choose(id, focus) {
      tiles.forEach(function (t) { t.setAttribute("aria-expanded", String(t.getAttribute("data-start") === id)); });
      panels.forEach(function (p) { p.hidden = p.id !== id; });
      var p = document.getElementById(id);
      if (p && focus) { p.focus({ preventScroll: true }); p.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }
    }
    tiles.forEach(function (t) {
      t.setAttribute("role", "button");
      t.setAttribute("aria-controls", t.getAttribute("data-start"));
      t.setAttribute("aria-expanded", "false");
      t.addEventListener("click", function (e) { e.preventDefault(); choose(t.getAttribute("data-start"), true); history.replaceState(null, "", "#" + t.getAttribute("data-start")); });
      t.addEventListener("keydown", function (e) { if (e.key === " ") { e.preventDefault(); t.click(); } });   // a button also answers the space bar
    });
    var start = location.hash.slice(1);
    if (panels.some(function (p) { return p.id === start; })) choose(start, false);
    else panels.forEach(function (p) { p.hidden = true; });
  }

  /* ---------- published figures (only real data, only above the minimum) ---------- */
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function monthName(ym) { var p = String(ym).split("-"); return MONTHS[Number(p[1]) - 1] + " " + p[0]; }
  function num(n) { return Number(n).toLocaleString("en-IN", { maximumFractionDigits: 1 }); }

  function showTurnaround(d) {
    var box = $('[data-proof="turnaround"]');
    var m = d && d.months && d.months.filter(function (x) { return x.published !== false; })[0];
    if (!box || !m) return;   // keep the explanation that nothing is published yet
    box.innerHTML = '<p class="figure"><b>' + num(m.median_days) + ' days</b> <span>median, ' + esc(monthName(m.month)) + '</span></p>' +
      '<p>Half of the ' + esc(m.reports) + ' reports released in ' + esc(monthName(m.month)) + ' took ' + num(m.median_days) + ' days or less from sample collection; 9 in 10 took ' + num(m.p90_days) + ' days or less.' +
      (m.within_target_pct != null ? ' ' + esc(m.within_target_pct) + '% were released within the laboratory’s target time.' : '') + '</p>' +
      '<p class="small muted">Taken from our laboratory records, calendar days, complete months only.</p>';
  }

  function showSatisfaction(d) {
    var box = $('[data-proof="satisfaction"]'), k = d && d.kinds;
    if (!box || !k) return;
    var part = function (label, x) {
      if (!x || x.published === false || x.satisfied_pct == null) return "";
      return '<p class="figure"><b>' + esc(x.satisfied_pct) + '%</b> <span>of ' + label + ' satisfied</span></p>' +
        '<p class="small">' + esc(x.responses) + ' answers in the last 12 months · average ' + num(x.average) + ' out of 5 · recommend score ' + (x.nps > 0 ? "+" : "") + esc(x.nps) + '</p>';
    };
    var html = part("patients", k.oncology) + part("learners", k.academia);
    if (!html) return;
    box.innerHTML = html + '<p class="small muted">Every answer counts: nothing is removed. Recommend score = % who would recommend us (9–10 out of 10) minus % who would not (0–6).</p>';
  }

  document.addEventListener("DOMContentLoaded", function () {
    setupStart();
    var P = window.PolchePublic;
    if (!P || !P.connected) return;
    P.satisfaction().then(showSatisfaction, function () {});
    P.turnaround().then(showTurnaround, function () {});   // missing until the LIMS is installed: the explanation stays
  });
})();
