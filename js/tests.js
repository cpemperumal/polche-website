/* Test menu: search, filter by category, add to order */
(function () {
  "use strict";
  var U = window.PolcheUtil, B = window.PolcheBasket, ALL = window.POLCHE_TESTS || [];
  var state = { q: "", cat: "All" };

  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  ALL.forEach(function (t) { t._hay = norm([t.name, t.genes, t.cancer, t.sample, t.purpose, t.cat, t.method].join(" ")); });

  /* Record each search once per visit, after typing stops (anonymous; see privacy notice) */
  var logged = {}, logTimer = null;
  function logSearch(q, n) {
    clearTimeout(logTimer);
    var term = norm(q).trim(); if (term.length < 3 || logged[term] || !window.PolcheDemand) return;
    logTimer = setTimeout(function () { logged[term] = 1; window.PolcheDemand(n ? "test_search" : "test_search_no_result", term, { matched: n > 0 }); }, 1500);
  }
  function render() {
    var list = U.$("#tests"), words = norm(state.q).split(/\s+/).filter(Boolean);
    var rows = ALL.filter(function (t) {
      if (state.cat !== "All" && t.cat !== state.cat) return false;
      return words.every(function (w) { return t._hay.indexOf(w) !== -1; });
    });
    U.$("#count").textContent = rows.length + (rows.length === 1 ? " test" : " tests");
    logSearch(state.q, rows.length);
    if (!rows.length) { list.innerHTML = '<p class="notice">No tests match. Try a gene (for example <b>EGFR</b>), a cancer (for example <b>breast</b>) or a sample (for example <b>blood</b>). Or <a href="contact.html">ask us</a>: we can source many tests not listed here.</p>'; return; }
    list.innerHTML = rows.map(function (t) {
      var on = B.has(t.id);
      return '<article class="test">' +
        '<div><span class="tag">' + U.esc(t.cat) + '</span>' +
        '<h3>' + (window.POLCHE_TEST_PAGES && POLCHE_TEST_PAGES[t.id] ? '<a href="' + POLCHE_TEST_PAGES[t.id] + '">' + U.esc(t.name) + '</a>' : U.esc(t.name)) + '</h3>' +
        '<div class="meta">' +
          (t.genes && t.genes !== "—" ? '<span>Markers: ' + U.esc(t.genes) + '</span> · ' : '') +
          '<span>Sample: ' + U.esc(t.sample) + '</span> · <span>Used in: ' + U.esc(t.cancer) + '</span>' +
          '<br>' + U.esc(t.purpose) +
        '</div></div>' +
        '<div class="price"><small>See the price when you order</small>' +
          '<button class="btn small ' + (on ? 'gold' : 'ghost') + '" data-add="' + t.id + '" aria-pressed="' + on + '" style="margin-top:10px">' + (on ? '✓ Added' : 'Add to order') + '</button>' +
        '</div></article>';
    }).join("");
  }

  document.addEventListener("DOMContentLoaded", function () {
    var cats = ["All"]; ALL.forEach(function (t) { if (cats.indexOf(t.cat) < 0) cats.push(t.cat); });
    U.$("#chips").innerHTML = cats.map(function (c) {
      var n = c === "All" ? ALL.length : ALL.filter(function (t) { return t.cat === c; }).length;
      return '<button class="chip" data-cat="' + U.esc(c) + '" aria-pressed="' + (c === "All") + '">' + U.esc(c) + ' <span class="muted">' + n + '</span></button>';
    }).join("");
    U.$("#chips").addEventListener("click", function (e) {
      var b = e.target.closest("[data-cat]"); if (!b) return;
      state.cat = b.getAttribute("data-cat");
      U.$$(".chip").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      render();
    });
    var q = U.$("#q"), qs = new URLSearchParams(location.search).get("q");
    if (qs) { q.value = qs; state.q = qs; }
    q.addEventListener("input", function () { state.q = q.value; render(); });
    U.$("#tests").addEventListener("click", function (e) {
      var b = e.target.closest("[data-add]"); if (!b) return;
      var t = ALL.find(function (x) { return x.id === b.getAttribute("data-add"); });
      var on = B.toggle(t);
      if (on && window.PolcheDemand) window.PolcheDemand("basket_add", t.id + " " + t.name);
      b.className = "btn small " + (on ? "gold" : "ghost"); b.textContent = on ? "✓ Added" : "Add to order"; b.setAttribute("aria-pressed", on);
    });
    render();
  });
})();
