/* Track a test order (PT-) or an Academia application (AP-): journey, payment, cancel, certificate, pass.
   Test orders can be shown in other languages once switched on (js/lang.js); applications stay in English. */
(function () {
  "use strict";
  var U = window.PolcheUtil, E = window.PolcheEngine, O = window.PolcheOrders, C = window.POLCHE || {};
  var current = null;
  var esc = function (x) { return U.esc(x == null ? "" : String(x)); };
  var T = function (s, v) { return window.PolcheTr(s, v); };
  var N = function (s) { return s; };   // marks English text that is translated later

  var journey = window.PolcheJourney;   // shared with demo.html (js/polche-api.js)

  function payBox(amount, url, what, note, cur) {
    var due = what === "order" ? T("<b>{amount}</b> is due for this order.", { amount: E.money(amount, cur) }) : "<b>" + E.money(amount, cur) + "</b> is due for this " + what + (note ? ' <span class="small">(' + note + ")</span>" : "") + ".";
    return '<div class="pay-box"><div>' + due + '<br><span class="small muted">' + T("Pay securely by UPI, card or net banking.") + '</span></div>' +
      '<a class="btn gold" id="pay-btn" href="' + esc(url) + '"' + (/^#demo-pay/.test(url) ? '' : ' target="_blank" rel="noopener"') + '>' + T("Pay {amount}", { amount: E.money(amount, cur) }) + '</a></div>';
  }

  function orderFacts(v) {
    var lang = window.PolcheLangFor(v);
    return '<dl class="track-facts">' +
      '<div><dt>' + T("Patient") + '</dt><dd>' + esc(v.name) + ' · ' + esc(v.phone) + '</dd></div>' +
      '<div><dt>' + T("Tests") + '</dt><dd>' + esc(T(v.tests)) + '</dd></div>' +
      '<div><dt>' + T("Price") + '</dt><dd>' + (v.price != null ? E.rupees(v.price) + (v.paid ? " · " + T("paid") : v.status === "cancelled" && v.was_paid ? " · " + T("refund due") : "") : T("Confirmed by our front desk before collection")) + '</dd></div>' +
      (v.status === "cancelled" ? '' :
      (v.collection ? '<div><dt>' + T("Sample collection") + '</dt><dd>' + esc(v.collection) + '</dd></div>' : '') +
      '<div><dt>' + T("Expected report") + '</dt><dd>' + (v.expected_report ? E.fmtDay(v.expected_report, lang) + ", " + (v.updates === "email" ? T("sent by email") : T("sent by WhatsApp or email")) : T("We tell you when the order is confirmed")) + '</dd></div>') +
      '</dl>';
  }
  function appFacts(v) {
    return '<dl class="track-facts">' +
      '<div><dt>Applicant</dt><dd>' + esc(v.name) + ' · ' + esc(v.phone) + '</dd></div>' +
      '<div><dt>Course</dt><dd>' + esc(v.course) + (v.batch ? ' · ' + esc(v.batch) : '') + (v.site ? ' · ' + esc(v.site) : '') + '</dd></div>' +
      '<div><dt>Fee</dt><dd>' + (v.fee != null ? E.money(v.fee, v.currency) + (v.gst ? " + 18% GST = " + E.money(v.fee_total, v.currency) : "") + (v.paid ? " · paid" : "") : "Confirmed by Pôlche Academia") + '</dd></div>' +
      (v.receipt_url ? '<div><dt>Receipt</dt><dd><a href="' + esc(v.receipt_url) + '" id="receipt-link"' + (/^#demo-receipt/.test(v.receipt_url) ? '' : ' target="_blank" rel="noopener"') + '>View your receipt</a></dd></div>' : '') +
      (v.certificate_code ? '<div><dt>Certificate</dt><dd><a href="verify.html#c=' + encodeURIComponent(v.certificate_code) + '">' + esc(v.certificate_code) + '</a></dd></div>' : '') +
      '</dl>';
  }

  /* Cancelling an unpaid order: the patient confirms with the last 4 digits of the order's mobile number */
  function cancelBox(v) {
    if (v.kind === "application" || v.status === "cancelled") return "";
    if (v.can_cancel) {
      var reasons = [N("My doctor changed the test"), N("The price is too high"), N("I will test elsewhere"), N("Ordered by mistake"), N("Other")];   // stored in English
      return '<details class="card cancel-box"><summary>' + T("Cancel this order") + '</summary>' +
        '<form id="cancel-form" style="margin-top:12px"><p class="small">' + T("No payment has been taken for this order. Cancelling stops the payment reminders. You can order again at any time.") + '</p>' +
        '<label for="last4">' + T("Last 4 digits of the mobile number given with the order") + '</label>' +
        '<input id="last4" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="off" style="max-width:140px">' +
        '<label for="cancel-reason" style="margin-top:12px">' + T("Reason") + ' <span class="opt">' + T("(optional)") + '</span></label>' +
        '<select id="cancel-reason"><option value="">' + T("Choose…") + '</option>' + reasons.map(function (r) { return '<option value="' + esc(r) + '">' + esc(T(r)) + "</option>"; }).join("") + '</select>' +
        '<div class="actions"><button class="btn ghost" type="submit">' + T("Cancel this order") + '</button></div><p class="small" id="cancel-msg" role="status"></p></form></details>';
    }
    if (v.was_paid && v.status !== "reported") return '<p class="small muted">' + T(E.statusIndex(v.status) >= E.statusIndex("collected") ? "This order is paid. To cancel now that the sample has been collected, please message our front desk on WhatsApp; they will explain what can be refunded. See our <a href=\"refunds.html\">refunds policy</a>." : "This order is paid. To cancel, please message our front desk on WhatsApp; they will explain what can be refunded. See our <a href=\"refunds.html\">refunds policy</a>.") + '</p>';
    return "";
  }

  function render(v) {
    current = v;
    var box = U.$("#result");
    if (!v) {
      box.innerHTML = '<div class="track-empty"><h3>' + T("Nothing found") + '</h3><p>' + T("Check the Tracking ID: it starts with PT- (test order) or AP- (Academia) and has 16 letters and numbers after it. With a reference (PO- or PA-), use the mobile number you gave us.") + '</p></div>';
      return;
    }
    var isApp = v.kind === "application", what = isApp ? "application" : "order", pay = "", extra = "";
    if (!isApp && v.status === "confirmed" && !v.paid && v.pay_url) pay = payBox(v.price, v.pay_url, "order");
    if (isApp && ["applied", "new", "seat_offered"].indexOf(v.status) !== -1 && !v.paid && v.pay_url) pay = payBox(v.fee_total, v.pay_url, "application", v.gst ? "fee " + E.money(v.fee, v.currency) + " + 18% GST " + E.money(v.gst, v.currency) : "", v.currency);
    var hub = ((window.POLCHE || {}).learningHub || {})[v.course_code];
    if (isApp && v.paid && hub && /^https:\/\//.test(hub) && ["withdrawn", "completed", "certificate_issued"].indexOf(v.status) === -1)
      extra += '<div class="pay-box"><div><b>Your course is ready.</b><br><span class="small muted">Sign in to the Pôlche Academia Learning Hub with the email you used to apply.</span></div><a class="btn" target="_blank" rel="noopener" href="' + esc(hub) + '">Open the Learning Hub</a></div>';
    if (isApp && v.can_request_certificate) extra = '<div class="pay-box"><div><b>Course completed.</b><br><span class="small muted">Request your certificate, signed by Prof. Philip Beer and Prof. Malayappan Shridhar.</span></div><a class="btn" href="certificate.html#t=' + encodeURIComponent(v.tracking_id) + '">Request certificate</a></div>';
    var ended = v.status === "cancelled" || v.status === "withdrawn";
    var lang = window.PolcheLangFor(v), st = isApp ? { label: v.status_label, help: v.status_help } : E.statusInfo(v.status, lang);
    box.innerHTML =
      '<div class="track-head"><p class="small muted">' + (isApp ? "Pôlche Academia application " + esc(v.ref) : T("Order {ref}", { ref: esc(v.ref) }) + (v.channel === "whatsapp" ? " · " + T("made on WhatsApp") : "")) + '</p>' +
      '<h2>' + esc(st.label) + '</h2>' + (v.status === "cancelled" && v.cancelled_by ? '<p class="small muted">' + (v.cancelled_by === "patient" ? T("Cancelled by you.") : T("Cancelled by our front desk.")) + '</p>' : '') + '</div>' + pay + extra +
      '<div class="track-grid"><div>' + (ended ? '<p class="notice">' + esc(st.help) + (v.status === "cancelled" && v.was_paid ? " " + T("Your payment will be refunded to the original payment method within 5 to 7 working days.") : "") + '</p>' : journey(v)) + '</div>' + (isApp ? appFacts(v) : orderFacts(v)) + '</div>' +
      cancelBox(v) +
      '<details class="pass-wrap"><summary>' + (isApp ? "Show application pass" : T("Show order pass")) + '</summary>' + window.PolchePass(v) + '</details>' +
      demoPanel(v);
    var pb = U.$("#pay-btn");
    if (pb && /^#demo-pay/.test(pb.getAttribute("href"))) pb.addEventListener("click", function (e) { e.preventDefault(); window.PolcheDemoPay(v, refresh); });
    var rl = U.$("#receipt-link");
    if (rl && /^#demo-receipt/.test(rl.getAttribute("href"))) rl.addEventListener("click", function (e) { e.preventDefault(); window.PolcheDemoReceipt(v); });
    var cf = U.$("#cancel-form");
    if (cf) cf.addEventListener("submit", onCancel);
  }

  async function onCancel(e) {
    e.preventDefault();
    var msg = U.$("#cancel-msg"), l4 = U.$("#last4").value.replace(/\D/g, "");
    if (l4.length !== 4) { msg.textContent = T("Please enter the last 4 digits of the mobile number given with the order."); U.$("#last4").focus(); return; }
    var btn = e.target.querySelector("button"); btn.disabled = true; msg.textContent = T("Cancelling…");
    try {
      var r = await O.cancelOrder({ tracking_id: current.tracking_id, phone_last4: l4, by: "patient", channel: "website", reason: U.$("#cancel-reason").value || null });
      if (r.ok) { render(r.view || await O.track({ tracking_id: current.tracking_id })); U.$("#result").insertAdjacentHTML("afterbegin", '<p class="notice" role="status">' + T("Your order is cancelled. No payment was taken and reminders have stopped.") + '</p>'); return; }
      btn.disabled = false;
      msg.textContent = T({
        phone_mismatch: "Those digits do not match the mobile number on this order.",
        paid: "This order is already paid. Please message our front desk on WhatsApp to cancel and arrange a refund.",
        too_late: "The sample has already been collected, so this order cannot be cancelled here. Please message our front desk on WhatsApp.",
        already_cancelled: "This order is already cancelled.",
        not_found: "We could not find this order."
      }[r.reason] || r.message || "We could not cancel the order just now. Please message our front desk on WhatsApp.");
    } catch (err) { btn.disabled = false; msg.textContent = err.message; }
  }

  function demoPanel(v) {
    if (!O.isDemo || !C.preview) return "";
    var isApp = v.kind === "application";
    var list = isApp ? E.APP_STATUSES : E.STATUSES, idx = isApp ? E.appStatusIndex : E.statusIndex;
    var next = list[idx(v.status) + 1], ended = v.status === "cancelled" || v.status === "withdrawn";
    var btns = next && !ended ? '<button type="button" class="btn small ghost" data-advance="' + next.id + '">Mark as: ' + next.label + '</button>' : '<span class="small muted">Nothing more to do.</span>';
    if (!isApp && v.status === "confirmed") btns += ' <button type="button" class="btn small ghost" data-remind>Send payment reminder (24 hours on)</button>';
    if (!isApp && !ended && v.status !== "reported") btns += ' <button type="button" class="btn small ghost" data-staff-cancel>Cancel (front desk)</button>';
    return '<div class="demo-panel"><b>Front desk (demo only)</b><p class="small">On the live site, staff update ' + (isApp ? "applications" : "orders") + ' in the database and the ' + (isApp ? "applicant" : "patient") + ' gets a WhatsApp message at each step.' +
      (!isApp ? ' Unpaid confirmed orders get a payment reminder every 24 hours until they are paid or cancelled.' : '') + '</p><div class="actions" style="margin:0">' + btns + '</div></div>';
  }

  async function refresh() {
    if (!current) return;
    var hadFocus = document.activeElement && document.activeElement !== document.body && U.$("#result").contains(document.activeElement);
    render(await O.track({ tracking_id: current.tracking_id }));
    // keep keyboard users in place after the page redraws (for example after paying)
    if (hadFocus || document.activeElement === document.body) { var h = U.$(".track-head h2"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); } }
  }
  function flash(text) { var r = U.$("#result"); r.insertAdjacentHTML("afterbegin", '<p class="notice" role="status">' + esc(text) + '</p>'); }

  async function lookup(q) {
    var box = U.$("#result"); box.innerHTML = '<p class="muted">' + T("Looking it up…") + '</p>';
    try { render(await O.track(q)); } catch (err) { box.innerHTML = '<p class="notice warn">' + esc(T(err.message)) + " " + T("Please try again, or contact us.") + '</p>'; }
    box.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  document.addEventListener("DOMContentLoaded", function () { (window.PolcheLang ? window.PolcheLang.ready : Promise.resolve()).then(init); });
  function init() {
    var inp = U.$("#tid");
    // This page tracks one kind: "order" (test orders, PT-/PO-) or "application" (course applications, AP-/PA-)
    var KIND = U.$("#track-form").getAttribute("data-kind") || "order";
    var OTHER = KIND === "order"
      ? { page: "course-status.html", what: T("This ID belongs to a Pôlche Academia course application"), title: T("Track your course application") }
      : { page: "track.html", what: "This ID belongs to a molecular test order", title: "Track your molecular test order" };
    function wrongKind(id) {
      U.$("#result").innerHTML = '<div class="track-empty"><h3>' + OTHER.what + '</h3><p><a class="btn" href="' + OTHER.page + (id ? '#t=' + encodeURIComponent(id) : '') + '">' + OTHER.title + '</a></p></div>';
    }
    // A link like track.html#t=PT-... fills the box, then the ID is removed from the address bar
    function fromHash() {
      var h = location.hash.match(/t=([A-Za-z0-9-]+)/);
      if (!h) return false;
      try { inp.value = decodeURIComponent(h[1]); } catch (e) { inp.value = ""; } history.replaceState(null, "", location.pathname + location.search);
      return true;
    }
    function submitTrack() { var f = U.$("#track-form"); if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event("submit", { cancelable: true })); }
    var m = fromHash();
    window.addEventListener("hashchange", function () { if (fromHash()) submitTrack(); });

    U.$("#track-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var id = E.normalizeTrackingId(KIND === "application" && /^\s*[A-Za-z0-9]{4}[\s.-]*[A-Za-z0-9]{4}/.test(inp.value) && !/^\s*(PT|AP)/i.test(inp.value) ? "AP" + inp.value : inp.value);
      if (!id) { U.$("#result").innerHTML = '<p class="notice warn">' + (KIND === "order" ? T("That is not a complete Tracking ID. It starts with PT- and has 16 letters and numbers after it, for example PT-AB23-CD45-EF67-GH89.") : "That is not a complete Tracking ID. It starts with AP- and has 16 letters and numbers after it, for example AP-AB23-CD45-EF67-GH89.") + '</p>'; return; }
      if (E.kindOf(id) !== KIND) { inp.value = id; wrongKind(id); return; }
      inp.value = id; lookup({ tracking_id: id });
    });
    U.$("#paste").addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (t) { inp.value = t.trim(); inp.focus(); if (E.normalizeTrackingId(inp.value)) submitTrack(); }, function () { inp.focus(); });
      else inp.focus();
    });
    U.$("#ref-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var ref = E.findRef(U.$("#ref").value), ph = U.$("#refphone").value;
      if (!ref || !/^P[OA]-/.test(ref)) { U.$("#result").innerHTML = '<p class="notice warn">' + (KIND === "order" ? T("The reference starts with PO-, for example PO-261211-AB23C.") : "The reference starts with PA-, for example PA-261211-AB23C.") + '</p>'; return; }
      if ((ref.indexOf("PA-") === 0) !== (KIND === "application")) { wrongKind(""); return; }
      lookup({ ref: ref, phone: ph });
    });
    U.$("#result").addEventListener("click", function (e) {
      if (!current) return;
      var D = window.PolcheDemo, b = e.target.closest("[data-advance]");
      if (b) { if (current.kind === "application") D.advanceApp(current.tracking_id, b.getAttribute("data-advance")); else D.advance(current.tracking_id, b.getAttribute("data-advance")); refresh(); return; }
      if (e.target.closest("[data-remind]")) {
        var rv = D.remind(current.tracking_id);
        setTimeout(function () { flash(rv ? "Payment reminder sent. On the live service it goes out on WhatsApp every 24 hours until the order is paid or cancelled." : "No reminder sent: reminders are paused for this order, or it is no longer waiting for payment."); }, 50);
        return;
      }
      if (e.target.closest("[data-staff-cancel]")) { D.cancelOrder({ tracking_id: current.tracking_id, by: "staff" }).then(refresh); }
    });
    if (window.PolcheDemo) window.PolcheDemo.on(function () { if (current) refresh(); });
    if (m) submitTrack();
  }
})();
