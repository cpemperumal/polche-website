/* demo.html: an example test order the visitor can step through.
   Uses the real engine (statuses, wording, WhatsApp messages), the real order pass and the real
   progress timeline, with a made-up order held only in this page. Nothing is saved or sent.
   No price is shown: real prices appear only when the front desk confirms an order. */
(function () {
  "use strict";
  var E = window.PolcheEngine, C = window.POLCHE || {};
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var DEMO_TOKEN = "DEMODEMODEMODEMODEMODEMO";   // rate.html shows the questions without saving anything for this token
  var site = location.href.replace(/[^\/]*([?#].*)?$/, "");

  /* What each step means for the person, in plain words (shown above the two columns) */
  var STEP_NOTE = {
    requested: "You send the order request with your doctor’s form and your consent choices. You get an order pass straight away.",
    confirmed: "Our front desk calls you, confirms the test, the price and how the sample will be collected, then sends a secure payment link.",
    paid: "You pay by UPI, card or net banking. A receipt follows.",
    collected: "You give the sample at a collection point, at home, or we fetch your biopsy block from the hospital.",
    at_lab: "The sample reaches the accredited laboratory, with every hand-over recorded.",
    in_testing: "The test is running. You see the expected report date.",
    reported: "A pathologist reviews and signs the report. It goes to you and your doctor.",
    feedback: "A few days later we ask two questions: how satisfied you were, and whether you would recommend us. Once only."
  };
  var STEPS = E.STATUSES.map(function (s) { return s.id; }).concat(["feedback"]);
  var step = 0;
  var start = Date.now() - 9 * 86400000;
  var order = { ref: "PO-261201-DEMO1", tracking_id: "PT-EXAM-PLE2-3456-7892", channel: "website", status: "requested", created_at: new Date(start).toISOString(),
    patient_name: "Example Patient", phone: "+91 90000 00000", preferred_language: "en", tests_text: "EGFR mutation (example)",
    collection_plan: "Walk in at the Madurai collection point (example)" };

  function viewAt(i) {
    var upto = Math.min(i, E.STATUSES.length - 1), events = [];
    for (var k = 0; k <= upto; k++) events.push({ status: E.STATUSES[k].id, at: new Date(start + k * 1.2 * 86400000).toISOString() });
    var o = Object.assign({}, order, { status: E.STATUSES[upto].id, expected_report_date: upto >= 5 ? new Date(start + 9 * 86400000).toISOString().slice(0, 10) : null });
    return E.publicView(o, events);
  }

  /* One chat bubble from an engine message (text, buttons, link button or document) */
  function bubble(m) {
    var body = esc(m.text || m.caption || "").replace(/\*([^*]+)\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
    var extra = "";
    if (m.type === "cta") extra = '<div class="wa-btns"><button type="button" disabled>' + esc(m.title) + "</button></div>";
    if (m.type === "buttons") extra = '<div class="wa-btns">' + m.buttons.map(function (b) { return '<button type="button" disabled>' + esc(b.title) + "</button>"; }).join("") + "</div>";
    if (m.type === "document") body = '<div class="wa-doc"><span class="wa-doc-icon">PDF</span><div>' + esc(m.filename) + "<span>Report (example: no real report)</span></div></div>" + body;
    return '<div class="wa-msg in"><div class="wa-bubble">' + body + "</div>" + extra + "</div>";
  }

  function messagesFor(id, v) {
    if (id === "feedback") return E.notification(Object.assign({}, v, { feedback_url: "rate.html#k=" + DEMO_TOKEN }), "feedback", { siteUrl: site });
    if (id === "requested") return [{ type: "text", text: E.tr("en", "order_received", { ref: v.ref, id: v.tracking_id }) }];
    var msgs = E.notification(v, id, { siteUrl: site });
    if (id === "confirmed") msgs.push({ type: "cta", text: "💳 Pay securely to book your sample collection. The amount is the price confirmed with you on the call.", title: "Pay now" });
    return msgs;
  }

  function render() {
    var id = STEPS[step], v = viewAt(step);
    $("#demo-step").innerHTML = "<b>Step " + (step + 1) + " of " + STEPS.length + ":</b> " + esc(STEP_NOTE[id]);
    $("#demo-track").innerHTML = '<div class="card"><div class="eyebrow" style="margin-bottom:6px">Order ' + esc(v.ref) + '</div><h3 style="margin-bottom:10px">' + esc(v.status_label) + "</h3>" + window.PolcheJourney(v) + "</div>";
    $("#demo-pass").innerHTML = window.PolchePass(v);
    var chat = "";
    for (var k = 0; k <= step; k++) {
      var when = k < E.STATUSES.length ? E.fmtDate(new Date(start + k * 1.2 * 86400000).toISOString()) : "3 days later";
      chat += '<div class="wa-sys">' + esc(when) + "</div>" + messagesFor(STEPS[k], viewAt(k)).map(bubble).join("");
    }
    if (id === "feedback") chat += '<p class="small" style="margin:8px 0 0"><a href="rate.html#k=' + DEMO_TOKEN + '">See the two questions</a></p>';
    var box = $("#demo-chat"); box.innerHTML = chat; box.scrollTop = box.scrollHeight;
    $("#demo-back").disabled = step === 0;
    $("#demo-next").disabled = step === STEPS.length - 1;
  }

  document.addEventListener("DOMContentLoaded", function () {
    $("#demo-next").addEventListener("click", function () { if (step < STEPS.length - 1) { step++; render(); } });
    $("#demo-back").addEventListener("click", function () { if (step > 0) { step--; render(); } });
    $("#demo-reset").addEventListener("click", function () { step = 0; render(); $("#demo-next").focus(); });
    render();
  });
})();
