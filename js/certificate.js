/* Pôlche Academia certificates: request (certificate.html) and verify / print (verify.html) */
(function () {
  "use strict";
  var U = window.PolcheUtil, E = window.PolcheEngine, O = window.PolcheOrders;
  var esc = function (x) { return U.esc(x == null ? "" : String(x)); };
  function say(el, html, warn) { el.innerHTML = '<p class="notice' + (warn ? " warn" : "") + '" style="margin-top:16px">' + html + '</p>'; }
  function safeDecode(x) { try { return decodeURIComponent(x); } catch (e) { return ""; } }
  function longDate(iso) {
    if (!iso) return "";
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso), d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(iso);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  }

  /* ---- request ---- */
  function setupRequest() {
    var f = U.$("#cert-form"); if (!f) return;
    var tid = U.$("#c_tid"), out = U.$("#cert-msg");
    var h = location.hash.match(/t=([^&]+)/);
    if (h) { tid.value = safeDecode(h[1]); history.replaceState(null, "", location.pathname); U.$("#c_email").focus(); }
    f.addEventListener("submit", async function (e) {
      e.preventDefault();
      var id = E.normalizeTrackingId(tid.value), email = U.$("#c_email").value.trim(), name = U.$("#c_name").value.trim();
      if (!id || E.kindOf(id) !== "application") return say(out, "Please enter your application Tracking ID. It starts with AP- and has 16 letters and numbers after it.", true);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say(out, "Please enter the email you applied with.", true);
      if (name.length < 2) return say(out, "Please write your name as it should appear on the certificate.", true);
      var btn = f.querySelector("button[type=submit]"); btn.disabled = true; out.innerHTML = '<p class="muted" style="margin-top:16px">Checking…</p>';
      try {
        var r = await O.requestCertificate({ tracking_id: id, email: email, name_on_certificate: name, note: U.$("#c_note").value.trim() || null });
        btn.disabled = false;
        if (r.ok) {
          f.querySelectorAll("input, textarea, button").forEach(function (x) { x.disabled = true; });
          return say(out, "<b>Request received.</b> Pôlche Academia will check your record and email your certificate, signed by Prof. Philip Beer and Prof. Malayappan Shridhar, usually within 5 working days." +
            (O.isDemo ? " <br><span class=\"small\">Preview: open your application on the <a href=\"course-status.html\">Track your course application</a> page and use the front desk panel to issue it.</span>" : ""));
        }
        if (r.reason === "already_issued") return say(out, "Your certificate has already been issued" + (r.code ? ': <a href="verify.html#c=' + encodeURIComponent(r.code) + '">' + esc(r.code) + "</a>" : "") + ". If you need another copy, please write to info@polche.com.");
        if (r.reason === "not_eligible") return say(out, "Your course is not yet recorded as completed, so we cannot issue a certificate yet. Certificates need both attendance and a passed assessment. If you think this is wrong, please write to info@polche.com.", true);
        if (r.reason === "not_found") return say(out, "We could not find an application with that Tracking ID and email. Please check both, or write to info@polche.com.", true);
        say(out, esc(r.message || "We could not send the request just now. Please try again, or write to info@polche.com."), true);
      } catch (err) { btn.disabled = false; say(out, esc(err.message), true); }
    });
  }

  /* ---- verify and print ---- */
  function certificateHtml(c) {
    var url = (window.POLCHE && window.POLCHE.siteUrl || (location.origin + location.pathname.replace(/[^\/]*$/, ""))) + "verify.html#c=" + c.code, qr = "";
    try { var q = window.qrcode(0, "M"); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 3, margin: 0, scalable: true }); } catch (e) {}
    var sig = String(c.signatories || "").split(";").map(function (x) { return x.trim(); }).filter(Boolean);
    if (sig.length < 2) sig = ["Prof. Philip Beer, Director, Pôlche Academia", "Prof. Malayappan Shridhar, Inaugural Chair, Pôlche Academia"];
    var sigHtml = sig.map(function (s) { var i = s.indexOf(","); return '<div class="cert-sig"><div class="cert-sig-line"></div><b>' + esc(i > 0 ? s.slice(0, i) : s) + '</b><span>' + esc(i > 0 ? s.slice(i + 1).trim() : "") + '</span></div>'; }).join("");
    return '<div class="cert" id="certificate"><div class="cert-inner">' +
      '<div class="cert-head"><img src="images/mark-navy.png" alt=""><div><div class="cert-brand">PÔLCHE ACADEMIA</div><div class="cert-sub">Education division of Pôlche Oncology Private Limited</div></div></div>' +
      '<p class="cert-kind">Certificate of Course Completion</p>' +
      '<p class="cert-small">This is to certify that</p><p class="cert-name">' + esc(c.name) + '</p>' +
      '<p class="cert-small">has successfully completed</p><p class="cert-course">' + esc(c.course) + '</p>' +
      '<p class="cert-small">' + (c.site ? esc(c.site) + " · " : "") + 'completed on ' + esc(longDate(c.completion_date)) + '</p>' +
      '<div class="cert-foot">' + sigHtml + '<div class="cert-qr"><div class="cert-qr-img" role="img" aria-label="QR code that opens this certificate on the Pôlche verify page">' + qr + '</div><span>' + esc(c.code) + '</span><span>Issued ' + esc(longDate(c.issued_at)) + '</span></div></div>' +
      '</div></div>';
  }
  function setupVerify() {
    var f = U.$("#verify-form"); if (!f) return;
    var inp = U.$("#v_code"), out = U.$("#verify-out");
    async function check() {
      var code = E.normalizeCertificateCode(inp.value);
      if (!code) return say(out, "Please enter the full certificate number. It starts with PC- and has 12 letters and numbers after it.", true);
      inp.value = code; out.innerHTML = '<p class="muted" style="margin-top:16px">Checking…</p>';
      try {
        var c = await O.verifyCertificate(code);
        if (!c) return say(out, "<b>No certificate found</b> with number " + esc(code) + ". Please check the number. If you think a certificate is not genuine, write to info@polche.com.", true);
        var valid = c.status === "valid";
        out.innerHTML = '<div class="card verify-card ' + (valid ? "ok" : "bad") + '" style="margin-top:18px"><p class="verify-status">' + (valid ? "✓ Genuine and valid" : "✗ This certificate has been revoked") + '</p>' +
          '<dl class="track-facts"><div><dt>Issued to</dt><dd>' + esc(c.name) + '</dd></div><div><dt>Course</dt><dd>' + esc(c.course) + (c.site ? " · " + esc(c.site) : "") + '</dd></div>' +
          '<div><dt>Completed</dt><dd>' + esc(longDate(c.completion_date)) + '</dd></div><div><dt>Issued</dt><dd>' + esc(longDate(c.issued_at)) + '</dd></div>' +
          '<div><dt>Certificate number</dt><dd>' + esc(c.code) + '</dd></div><div><dt>Signed by</dt><dd>' + esc(String(c.signatories || "").replace(/;\s*/g, " and ")) + '</dd></div></dl>' +
          (valid ? '<div class="actions"><button type="button" class="btn small" id="print-cert">Print or save the certificate</button></div>' : '') + '</div>' +
          (valid ? '<div class="cert-wrap">' + certificateHtml(c) + '</div>' : '');
        var pb = U.$("#print-cert"); if (pb) pb.addEventListener("click", function () { document.body.classList.add("printing-cert"); window.print(); setTimeout(function () { document.body.classList.remove("printing-cert"); }, 500); });
      } catch (err) { say(out, esc(err.message), true); }
    }
    f.addEventListener("submit", function (e) { e.preventDefault(); check(); });
    function fromHash() {
      var h = location.hash.match(/c=([^&]+)/);
      if (!h) return;
      inp.value = safeDecode(h[1]); history.replaceState(null, "", location.pathname); check();
    }
    window.addEventListener("hashchange", fromHash); fromHash();
  }

  document.addEventListener("DOMContentLoaded", function () { setupRequest(); setupVerify(); });
})();
