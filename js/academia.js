/* Pôlche Academia: courses table, terms and faculty (the application form is js/academia-apply.js) */
(function () {
  "use strict";
  var U = window.PolcheUtil, A = window.POLCHE_ACADEMIA;
  function applyBtn(code) { return '<a class="btn small ghost" href="apply.html?course=' + code + '">Apply</a>'; }

  /* Courses page: names, length and term only. Fees are shown at the end of an application. */
  function renderCourses() {
    var el = U.$("#courses"); if (!el) return;
    var html = "";
    A.programmes.forEach(function (p) {
      html += '<section class="card" style="margin-bottom:26px;padding:30px"><div class="eyebrow">Certification</div>' +
        '<h2 style="font-size:1.9rem">' + U.esc(p.title) + '</h2><p class="muted">' + U.esc(p.note) + '</p>' +
        '<table><thead><tr><th>Course</th><th>Length and term</th><th></th></tr></thead><tbody>' +
        p.courses.map(function (c) {
          return '<tr><td><b>' + c.code + ' · ' + U.esc(c.title) + '</b><br><span class="small">' + U.esc(c.summary) + '</span><br><span class="small muted">' + U.esc(c.entry) + '</span></td>' +
            '<td class="small">' + U.esc(c.length) + '<br>' + U.esc(c.term) + '</td><td>' + applyBtn(c.code) + '</td></tr>';
        }).join("") +
        '<tr><td><b>All three courses: the full certification</b></td><td class="small">Three terms</td><td>' + applyBtn(p.code) + '</td></tr>' +
        '</tbody></table></section>';
    });
    var d = A.diploma, s = A.shortCourse;
    html += '<div class="grid g2">' +
      '<div class="card"><div class="eyebrow">Diploma</div><h3>' + U.esc(d.title) + '</h3><p>' + U.esc(d.note) + '</p><div class="actions" style="margin-top:8px">' + applyBtn(d.code) + '</div></div>' +
      '<div class="card"><div class="eyebrow">For students and colleges</div><h3>' + U.esc(s.title) + '</h3><p>' + U.esc(s.note) + '</p>' +
        sitesHtml(s) + '<div class="actions" style="margin-top:8px"><a class="btn small ghost" href="contact.html?type=college">Enquire about a site or seat</a></div></div>' +
      '</div>';
    el.innerHTML = html;
    U.$$("[data-feenote]").forEach(function (x) { x.textContent = A.feeNote; });
    U.$$("[data-seats]").forEach(function (x) { x.textContent = A.seatNote; });
  }

  function sitesHtml(s) {
    return '<h4 style="margin:14px 0 8px;color:var(--navy)">Workshop sites</h4><ul class="site-list">' + (s.sites || []).map(function (x) {
      return '<li><b>' + U.esc(x.city) + ', ' + U.esc(x.state) + '</b><br><span class="small">Workshop Administrator: ' + U.esc(x.admin) + ', ' + U.esc(x.org) + '</span></li>';
    }).join("") + '</ul><p class="small muted">' + U.esc(s.sitesNote || "") + '</p>';
  }

  function initials(n) {
    return n.replace(/^(Prof\.|Dr\.?)\s+/, "").split(/\s+/).filter(function (w) { return /^[A-Z]/.test(w); }).map(function (w) { return w[0]; }).slice(0, 2).join("");
  }
  function renderFaculty() {
    var F = window.POLCHE_FACULTY || [], el = U.$("#faculty"); if (!el) return;
    var groups = [["leadership", "Leadership"], ["founders", "Founders"], ["faculty", "Clinical faculty and subject matter experts"]];
    el.innerHTML = groups.map(function (g) {
      var people = F.filter(function (p) { return p.group === g[0] && !p.featured; });
      if (!people.length) return "";
      return '<h3 class="fac-group">' + g[1] + '</h3><div class="grid g2x">' + people.map(function (p) {
        var pic = p.photo ? '<img class="fac-pic" src="images/' + U.esc(p.photo) + '" alt="' + U.esc(p.name) + '">' : '<div class="fac-pic fac-initials" aria-hidden="true">' + U.esc(initials(p.name)) + '</div>';
        return '<article class="card fac">' + pic + '<div><h4>' + U.esc(p.name) + '</h4><div class="fac-title">' + U.esc(p.title) + '</div>' +
          (p.creds ? '<div class="fac-creds">' + U.esc(p.creds) + '</div>' : '') + '<p>' + U.esc(p.bio) + '</p></div></article>';
      }).join("") + '</div>';
    }).join("");
    var d = F.filter(function (p) { return p.featured; })[0], db = U.$("[data-director-bio]");
    if (d && db) db.textContent = d.bio;
  }

  function renderTerms() {
    var el = U.$("#terms"); if (!el) return;
    el.innerHTML = '<table><thead><tr><th>Term</th><th>Molecular track (Saturdays)</th><th>AI track (weekday evening)</th></tr></thead><tbody>' +
      A.terms.map(function (t) { return '<tr><td><b>' + U.esc(t[0]) + '</b></td><td>' + U.esc(t[1]) + '</td><td>' + U.esc(t[2]) + '</td></tr>'; }).join("") + '</tbody></table>';
  }

  document.addEventListener("DOMContentLoaded", function () {
    U.$$("[data-open]").forEach(function (x) { x.textContent = A.applicationsOpen; });
    U.$$("[data-first]").forEach(function (x) { x.textContent = A.firstCourses; });
    U.$$("[data-seats]").forEach(function (x) { x.textContent = A.seatNote; });
    U.$$("[data-scholarship]").forEach(function (x) { x.textContent = A.scholarshipNote; });
    U.$$("[data-sites]").forEach(function (x) { x.innerHTML = sitesHtml(A.shortCourse); });
    renderCourses(); renderTerms(); renderFaculty();
  });
})();
