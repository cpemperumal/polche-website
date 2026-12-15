/* biomarkers.html: guideline-referenced biomarkers by cancer type → matching Pôlche tests.
   Data: data/biomarkers.js (recommendations and sources) and data/tests.js (test names and samples).
   No prices are shown. Until the pathologist's review date is filled in, the guide shows a DRAFT banner (also on the live site). */
(function () {
  "use strict";
  var C = window.POLCHE || {}, B = window.POLCHE_BIOMARKERS, TESTS = window.POLCHE_TESTS || [];
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var byId = {}; TESTS.forEach(function (t) { byId[t.id] = t; });
  var srcOrder = Object.keys((B && B.sources) || {});
  var reviewed = !!(B && B.meta && B.meta.reviewedOn);

  function day(iso) { if (!iso) return ""; var p = iso.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }); }
  function srcNo(id) { return srcOrder.indexOf(id) + 1; }

  function testsHtml(ids) {
    return '<ul class="bm-tests">' + ids.map(function (id) {
      var t = byId[id]; if (!t) return "";
      var tat = B.turnaround && B.turnaround[id];
      return '<li><b>' + esc(t.name) + '</b> <span class="tag">' + esc(id) + '</span><br><span class="small muted">Sample: ' + esc(t.sample) +
        ' · Method: ' + esc(t.method) + ' · Turnaround: ' + (tat ? esc(tat) + " working days" : "confirmed when you order") + '</span></li>';
    }).join("") + "</ul>";
  }

  function markerHtml(m) {
    var flag = !reviewed && (m.verify || m.src.some(function (s) { return B.sources[s] && B.sources[s].verify; }));
    return '<article class="bm-marker">' +
      '<h3>' + esc(m.name) + (flag ? ' <span class="bm-flag">check against full guideline</span>' : '') + '</h3>' +
      '<p>' + esc(m.why) + '</p>' +
      '<p class="small bm-cite">Source: ' + m.src.map(function (s) {
        var x = B.sources[s]; return '<a href="#src-' + esc(s) + '">[' + srcNo(s) + ']</a> <span class="muted">checked ' + esc(day(x.checked)) + '</span>';
      }).join(" · ") + '</p>' +
      '<div class="bm-match"><div class="small bm-label">Pôlche tests</div>' + testsHtml(m.tests) + '</div></article>';
  }

  function render(id) {
    var c = B.cancers.filter(function (x) { return x.id === id; })[0] || B.cancers[0];
    $("#bm-cancer").value = c.id;
    $("#bm-out").innerHTML = '<h2 class="bm-title">' + esc(c.name) + '</h2>' + (c.note ? '<p class="bm-note">' + esc(c.note) + '</p>' : '') +
      c.markers.map(markerHtml).join("") +
      '<div class="actions"><a class="btn" href="order.html">Order a test for a patient</a><a class="btn ghost" href="doctors.html#partner-form">Discuss a case with our team</a></div>';
    if (location.hash !== "#c=" + c.id) history.replaceState(null, "", "#c=" + c.id);
  }

  function sourcesHtml() {
    return srcOrder.map(function (k) {
      var s = B.sources[k];
      return '<li id="src-' + esc(k) + '">' + esc(s.cite) + ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.url.replace(/^https?:\/\//, "")) + '</a>' +
        ' <span class="muted">· checked ' + esc(day(s.checked)) + '</span>' + (s.verify && !reviewed ? ' <span class="bm-flag">to verify</span>' : '') + '</li>';
    }).join("");
  }

  document.addEventListener("DOMContentLoaded", function () {
    var status = $("#bm-status");
    if (!B || !B.cancers) { status.innerHTML = '<p class="notice warn">The guide could not be loaded. Please try again later.</p>'; return; }
    /* Shown on the live site too (user, 13 Dec 2026): pathologists review it online. Until the
       review date is filled in, it carries a clear DRAFT banner and lines still to verify are flagged. */
    if (!reviewed) status.innerHTML = '<div class="notice warn"><b>DRAFT, not yet reviewed by Pôlche’s pathologist.</b> Being reviewed by pathologists. Not for clinical decisions: always follow the current guideline and the treating team. Comments are welcome at <a href="mailto:info@polche.com?subject=Biomarker%20guide">info@polche.com</a>.</div>';
    var groups = { solid: "Solid tumours", blood: "Blood cancers" };
    $("#bm-cancer").innerHTML = Object.keys(groups).map(function (g) {
      return '<optgroup label="' + groups[g] + '">' + B.cancers.filter(function (c) { return c.group === g; }).map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.name) + "</option>"; }).join("") + "</optgroup>";
    }).join("");
    $("#bm-src").innerHTML = sourcesHtml();
    var m = B.meta;
    $("#bm-meta").textContent = "Guide version " + m.version + (reviewed ? " · reviewed by " + m.reviewedBy + " on " + day(m.reviewedOn) + (m.nextReviewDue ? " · next review due " + day(m.nextReviewDue) : "") : " · awaiting pathologist review") +
      ". Guidelines change: always check the current version of the full guideline. Tell us about an error: info@polche.com.";
    $("#bm-app").hidden = false;
    $("#bm-cancer").addEventListener("change", function () { render(this.value); });
    var h = location.hash.match(/c=([a-z]+)/);
    render(h ? h[1] : "lung");
  });
})();
