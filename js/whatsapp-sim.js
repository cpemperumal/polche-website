/* Pôlche WhatsApp preview: a working simulation of the Pôlche WhatsApp Business chat.
   It runs the same conversation engine as the live WhatsApp connection. */
(function () {
  "use strict";
  var U = window.PolcheUtil, E = window.PolcheEngine, D = window.PolcheDemo;
  var session = {}, busy = false, el = {};

  var bot = E.createBot({ api: D, tests: window.POLCHE_TESTS, places: window.POLCHE_PLACES, courses: window.POLCHE_ACADEMIA, cfg: { siteUrl: "" } });

  function now() { return new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }); }
  function fmt(t) {
    return U.esc(t).replace(/\*([^*\n]+)\*/g, "<b>$1</b>").replace(/(^|\s)_([^_\n]+)_/g, "$1<i>$2</i>").replace(/\n/g, "<br>");
  }
  function scroll() { el.log.scrollTop = el.log.scrollHeight; }

  function bubble(dir, inner, extra) {
    var b = document.createElement("div");
    b.className = "wa-msg " + dir;
    b.innerHTML = '<div class="wa-bubble">' + inner + '<span class="wa-meta">' + now() + (dir === "out" ? ' <span class="wa-ticks" aria-label="Read">✓✓</span>' : "") + '</span></div>' + (extra || "");
    el.log.appendChild(b); scroll();
    return b;
  }

  function renderReply(r) {
    if (r.type === "text") return bubble("in", fmt(r.text));
    if (r.type === "buttons") {
      return bubble("in", fmt(r.text), '<div class="wa-btns">' + r.buttons.map(function (b) { return '<button type="button" data-id="' + U.esc(b.id) + '" data-title="' + U.esc(b.title) + '">' + U.esc(b.title) + '</button>'; }).join("") + '</div>');
    }
    if (r.type === "cta") {
      return bubble("in", fmt(r.text), '<div class="wa-btns"><button type="button" class="wa-link" data-url="' + U.esc(r.url) + '">↗ ' + U.esc(r.title) + '</button></div>');
    }
    if (r.type === "list") {
      var m = bubble("in", fmt(r.text), '<div class="wa-btns"><button type="button" class="wa-open-list">☰ ' + U.esc(r.button) + '</button></div>');
      m.querySelector(".wa-open-list").addEventListener("click", function () { openList(r); });
      return m;
    }
    if (r.type === "flow") {
      var f = bubble("in", fmt(r.text), '<div class="wa-btns"><button type="button" class="wa-open-flow">' + U.esc(r.cta) + '</button></div>');
      f.querySelector(".wa-open-flow").addEventListener("click", function () { openFlow(r); });
      return f;
    }
    if (r.type === "document") {
      return bubble("in", '<div class="wa-doc"><span class="wa-doc-icon">PDF</span><div><b>' + U.esc(r.filename) + '</b><span>Demo only: not a real report</span></div></div>' + (r.caption ? fmt(r.caption) : ""));
    }
  }

  async function deliver(replies) {
    for (var i = 0; i < replies.length; i++) {
      el.typing.hidden = false; scroll();
      await new Promise(function (res) { setTimeout(res, 450 + Math.min(500, (replies[i].text || "").length * 3)); });
      el.typing.hidden = true;
      renderReply(replies[i]);
    }
  }

  var queue = [];
  function send(msg, shown) {
    if (shown) bubble("out", shown);
    queue.push(msg);
    if (!busy) drain();
  }
  async function drain() {
    busy = true;
    while (queue.length) await process(queue.shift());
    busy = false;
  }
  async function process(msg) {
    if (msg && msg.notify) { await deliver(msg.notify); return; }
    session.phone = (el.phone.value || "+91 00000 00000");
    try {
      var res = await bot.handle(session, msg);
      session = res.session;
      await deliver(res.replies);
      if (session.mode === "human" && !res.replies.length) bubble("in", "<i>" + fmt(E.tr(session.lang, "human_waiting")) + "</i>");
    } catch (err) {
      bubble("in", "Sorry, something went wrong: " + U.esc(err.message));
    }
  }

  /* ---- list picker (bottom sheet) ---- */
  function openList(r) {
    var rows = [];
    r.sections.forEach(function (s) { s.rows.forEach(function (row) { rows.push(row); }); });
    sheet('<div class="wa-sheet-head"><b>' + U.esc(r.button) + '</b><button type="button" class="wa-x" aria-label="Close">×</button></div>' +
      '<div class="wa-rows">' + rows.map(function (row) { return '<button type="button" class="wa-row" data-id="' + U.esc(row.id) + '" data-title="' + U.esc(row.title) + '"><b>' + U.esc(row.title) + '</b>' + (row.description ? '<span>' + U.esc(row.description) + '</span>' : '') + '</button>'; }).join("") + '</div>',
      function (s) {
        s.addEventListener("click", function (e) {
          var b = e.target.closest(".wa-row"); if (!b) return;
          closeSheet(); send({ type: "interactive", id: b.getAttribute("data-id") }, U.esc(b.getAttribute("data-title")));
        });
      });
  }

  /* ---- WhatsApp Flow (form) ---- */
  function field(f, pre, lang) {
    var req = f.required ? " required" : "", id = "wf_" + f.name, v = pre[f.prefill] || "";
    var show = f.showIf ? ' data-showif=\'' + JSON.stringify(f.showIf) + '\' hidden' : "";
    if (f.type === "select") return '<div class="wf"' + show + '><label for="' + id + '">' + U.esc(f.label) + '</label><select id="' + id + '" name="' + f.name + '"' + req + '><option value="">' + U.esc(E.tr(lang, "f_choose")) + '</option>' + f.options.map(function (o) { return '<option value="' + o[0] + '">' + U.esc(o[1]) + '</option>'; }).join("") + '</select></div>';
    if (f.type === "radio") return '<fieldset class="wf"' + show + '><legend>' + U.esc(f.label) + '</legend>' + f.options.map(function (o, i) { return '<label class="check"><input type="radio" name="' + f.name + '" value="' + o[0] + '"' + (i === 0 ? req : "") + '> <span>' + U.esc(o[1]) + '</span></label>'; }).join("") + '</fieldset>';
    if (f.type === "note") return '<p class="wf small muted"' + show + '>' + U.esc(f.label) + '</p>';
    if (f.type === "checkbox") return '<div class="wf"' + show + '><label class="check"><input type="checkbox" name="' + f.name + '"' + req + '> <span>' + U.esc(f.label) + '</span></label></div>';
    return '<div class="wf"' + show + '><label for="' + id + '">' + U.esc(f.label) + (f.required ? "" : ' <span class="opt">' + U.esc(E.tr(lang, "f_optional")) + '</span>') + '</label><input id="' + id + '" name="' + f.name + '" type="' + (f.type === "number" ? "number" : f.type === "tel" ? "tel" : "text") + '"' + (f.pattern ? ' pattern="' + f.pattern + '" inputmode="numeric"' : "") + (f.min != null ? ' min="' + f.min + '" max="' + f.max + '"' : "") + ' value="' + U.esc(v) + '"' + req + '></div>';
  }
  function openFlow(r) {
    var pre = { phone: (el.phone.value || "+91 00000 00000") }, L = r.lang || "en", T = function (k, x) { return E.tr(L, k, x); };
    sheet('<div class="wa-sheet-head"><b>' + U.esc(T("f_title")) + '</b><button type="button" class="wa-x" aria-label="Close">×</button></div>' +
      '<form class="wa-flow" novalidate lang="' + L + '"><p class="small muted">' + T("f_secure", { consent: '<a href="consent.html" target="_blank">' + U.esc(T("f_consent")) + '</a>', privacy: '<a href="privacy.html" target="_blank">' + U.esc(T("f_privacy")) + '</a>' }) + '</p>' +
      r.fields.map(function (f) { return field(f, pre, L); }).join("") +
      '<div class="wf-err" role="alert" hidden></div><button class="btn gold" type="submit" style="width:100%">' + U.esc(T("f_send")) + '</button></form>', function (s) {
      var form = s.querySelector("form");
      function sync() {
        s.querySelectorAll("[data-showif]").forEach(function (box) {
          var cond = JSON.parse(box.getAttribute("data-showif")), ok = Object.keys(cond).every(function (k) {
            var c = form.querySelector('[name="' + k + '"]:checked') || form.querySelector('[name="' + k + '"]'); return c && cond[k].indexOf(c.value) >= 0;
          });
          box.hidden = !ok;
          if (!ok) box.querySelectorAll("input[type=checkbox]").forEach(function (c) { c.checked = false; });
        });
      }
      form.addEventListener("change", sync); sync();
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var err = form.querySelector(".wf-err"), data = {};
        r.fields.forEach(function (f) {
          if (f.type === "note") return;
          var box = form.querySelector('[name="' + f.name + '"]').closest(".wf");
          if (box.hidden) return;
          if (f.type === "checkbox") data[f.name] = form.querySelector('[name="' + f.name + '"]').checked;
          else if (f.type === "radio") { var c = form.querySelector('[name="' + f.name + '"]:checked'); data[f.name] = c ? c.value : ""; }
          else data[f.name] = form.querySelector('[name="' + f.name + '"]').value.trim();
        });
        var missing = E.validateOrderForm(data, L);
        if (missing.length) { err.hidden = false; err.textContent = T("f_add", { list: missing.join(", ") }); err.scrollIntoView({ block: "nearest" }); return; }
        el.log.querySelectorAll(".wa-open-flow").forEach(function (b) { b.disabled = true; });
        closeSheet();
        send({ type: "flow", flow: "order", data: data }, '<span class="wa-flowdone">' + U.esc(T("f_sent")) + '</span><br>' + U.esc(data.patient_name || ""));
      });
    });
  }

  var sheetOpener = null;
  function sheet(html, wire) {
    closeSheet(true);
    sheetOpener = document.activeElement;
    var s = document.createElement("div");
    s.className = "wa-sheet"; s.setAttribute("role", "dialog"); s.setAttribute("aria-modal", "true"); s.setAttribute("aria-labelledby", "wa-sheet-title");
    s.innerHTML = '<div class="wa-sheet-body">' + html.replace('<div class="wa-sheet-head"><b>', '<div class="wa-sheet-head"><b id="wa-sheet-title">') + '</div>';
    el.root.appendChild(s);
    s.querySelector(".wa-x").addEventListener("click", function () { closeSheet(); });
    s.addEventListener("click", function (e) { if (e.target === s) closeSheet(); });
    s.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); closeSheet(); return; }
      if (e.key !== "Tab") return;
      var f = Array.prototype.filter.call(s.querySelectorAll("button, input, select, a[href], textarea"), function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    wire(s);
    var f = s.querySelector("button.wa-row, input, select"); if (f) f.focus();
  }
  function closeSheet(silent) {
    var s = el.root && el.root.querySelector(".wa-sheet"); if (!s) return;
    s.remove();
    if (!silent) { if (sheetOpener && document.contains(sheetOpener)) sheetOpener.focus(); else el.input.focus(); }
  }

  /* ---- links in messages ---- */
  async function openUrl(url) {
    var r = url.match(/^#demo-receipt:(AP-[A-Z0-9-]+)/);
    if (r) { var rv = await D.track({ tracking_id: r[1] }); if (rv) window.PolcheDemoReceipt(rv); return; }
    var m = url.match(/^#demo-pay:((?:PT|AP)-[A-Z0-9-]+)/);
    if (m) {
      var v = await D.track({ tracking_id: m[1] });
      if (!v) return;
      if (v.paid) { bubble("in", fmt(E.tr(session.lang, "already_paid", { ref: v.ref }))); return; }
      if (document.querySelector(".pay-demo")) return;
      window.PolcheDemoPay(v);
      return;
    }
    window.open(url, "_blank", "noopener");
  }

  /* ---- front desk demo panel ---- */
  function drawFrontDesk() {
    var all = D.all(), apps = D.allApps(), box = U.$("#fd-orders");
    var html = "";
    if (!all.length && !apps.length) { box.innerHTML = '<p class="small muted">Nothing yet. Place an order in the chat, or add a sample Academia application below.</p>'; return; }
    html += all.slice(0, 6).map(function (v) {
      var next = E.STATUSES[E.statusIndex(v.status) + 1], ended = v.status === "cancelled";
      var b = next && !ended ? '<button type="button" class="btn small ghost" data-t="' + v.tracking_id + '" data-s="' + next.id + '">' + (next.id === "paid" ? "Mark as paid" : next.id === "confirmed" ? "Confirm price" : "Next: " + next.label) + '</button>' : '<span class="small">' + (ended ? "Cancelled" : "Complete") + '</span>';
      if (v.status === "confirmed") b += '<button type="button" class="btn small ghost" data-remind="' + v.tracking_id + '"' + (v.reminders_paused ? " disabled" : "") + '>Send 24-hour reminder</button>' +
        '<button type="button" class="btn small ghost" data-pause="' + v.tracking_id + '" data-on="' + (v.reminders_paused ? "0" : "1") + '">' + (v.reminders_paused ? "Resume reminders" : "Pause reminders") + '</button>';
      if (!ended && v.status !== "reported") b += '<button type="button" class="btn small ghost" data-cancel="' + v.tracking_id + '">Cancel</button>';
      return '<div class="fd-row"><div><b>' + U.esc(v.ref) + '</b><span class="small muted"> · ' + U.esc(v.name) + ' · ' + U.esc(v.status_label) + (v.reminder_count ? " · " + v.reminder_count + " reminder" + (v.reminder_count > 1 ? "s" : "") : "") + '</span></div><div class="fd-btns">' + b + '</div></div>';
    }).join("");
    if (apps.length) html += '<p class="small" style="margin:14px 0 0"><b>Academia applications</b></p>' + apps.slice(0, 4).map(function (v) {
      var next = E.APP_STATUSES[E.appStatusIndex(v.status) + 1], ended = v.status === "withdrawn";
      var label = next ? (next.id === "seat_offered" ? "Offer a seat" : next.id === "paid" ? "Mark fee paid" : next.id === "completed" ? "Mark completed (attended, passed)" : next.id === "certificate_issued" ? "Issue certificate" : "Next: " + next.label) : "";
      return '<div class="fd-row"><div><b>' + U.esc(v.ref) + '</b><span class="small muted"> · ' + U.esc(v.name) + ' · ' + U.esc(v.status_label) + '</span></div><div class="fd-btns">' +
        (next && !ended ? '<button type="button" class="btn small ghost" data-a="' + v.tracking_id + '" data-s="' + next.id + '">' + label + '</button>' : '<span class="small">' + (ended ? "Withdrawn" : "Complete") + '</span>') + '</div></div>';
    }).join("");
    box.innerHTML = html;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var root = U.$("#wa");
    root.innerHTML =
      '<div class="wa-top"><img src="images/mark-white.png" alt=""><div><b>Pôlche Oncology</b> <span class="wa-check" title="Business account">✓</span><span class="wa-sub">Business account · preview</span></div></div>' +
      '<div class="wa-log" aria-live="polite"><div class="wa-sys">Preview: this chat runs only in your browser. Reloading the page starts a new chat; orders stay until you clear the demo data.</div><div class="wa-typing" hidden><span></span><span></span><span></span></div></div>' +
      '<div class="wa-chips"><button type="button" data-say="Hi">Hi</button><button type="button" data-say="Track my order">Track my order</button><button type="button" data-say="625006">625006</button></div>' +
      '<form class="wa-compose"><button type="button" class="wa-attach" aria-label="Send a photo of the doctor’s request form" title="Send a photo of the doctor’s request form">📎</button><input type="text" placeholder="Message" aria-label="Message" autocomplete="off"><button type="submit" class="wa-send" aria-label="Send">➤</button></form>';
    el.root = root; el.log = root.querySelector(".wa-log"); el.typing = root.querySelector(".wa-typing");
    el.input = root.querySelector(".wa-compose input"); el.phone = U.$("#wa-phone");
    // keep typing indicator at the bottom
    var obs = new MutationObserver(function () { if (el.typing.nextSibling) el.log.appendChild(el.typing); }); obs.observe(el.log, { childList: true });

    root.querySelector(".wa-compose").addEventListener("submit", function (e) {
      e.preventDefault(); var t = el.input.value.trim(); if (!t) return;
      el.input.value = ""; send({ type: "text", text: t }, fmt(t));
    });
    root.querySelector(".wa-attach").addEventListener("click", function () {
      send({ type: "image" }, '<span class="wa-photo">📄 Photo: doctor’s request form</span>');
    });
    root.querySelector(".wa-chips").addEventListener("click", function (e) {
      var b = e.target.closest("[data-say]"); if (!b) return;
      var t = b.getAttribute("data-say");
      if (t === "Track my order") send({ type: "interactive", id: "m_track" }, "Track my order");
      else send({ type: "text", text: t }, fmt(t));
    });
    el.log.addEventListener("click", function (e) {
      var b = e.target.closest(".wa-btns button[data-id]");
      if (b) return send({ type: "interactive", id: b.getAttribute("data-id") }, U.esc(b.getAttribute("data-title")));
      var l = e.target.closest(".wa-link"); if (l) openUrl(l.getAttribute("data-url"));
    });

    U.$("#fd-orders").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b || b.disabled) return;
      if (b.hasAttribute("data-t")) D.advance(b.getAttribute("data-t"), b.getAttribute("data-s"));
      else if (b.hasAttribute("data-a")) D.advanceApp(b.getAttribute("data-a"), b.getAttribute("data-s"));
      else if (b.hasAttribute("data-remind")) D.remind(b.getAttribute("data-remind"));
      else if (b.hasAttribute("data-pause")) { D.pauseReminders(b.getAttribute("data-pause"), b.getAttribute("data-on") === "1"); return; }
      else if (b.hasAttribute("data-cancel")) D.cancelOrder({ tracking_id: b.getAttribute("data-cancel"), by: "staff" });
      else return;
      if (window.matchMedia("(max-width: 820px)").matches) el.root.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    U.$("#fd-sample-app").addEventListener("click", function () {
      D.createApplication({ ref: E.makeRef("PA"), tracking_id: E.makeTrackingId("AP"), channel: "website", courses: "AI1", course_title: "AI1 Basics of Machine Learning",
        full_name: "Priya Raman", email: "priya@example.com", phone: (el.phone.value || "+91 00000 00000"), whatsapp_updates: true, preferred_language: session.lang || "en" });
    });
    U.$("#fd-reset").addEventListener("click", function () { D.reset(); session = {}; el.log.querySelectorAll(".wa-msg").forEach(function (m) { m.remove(); }); });
    D.on(function (evt) {
      drawFrontDesk();
      var who = evt.order || evt.app;
      if (evt.type === "status" && who && who.whatsapp_updates !== false && E.samePhone(who.phone, (el.phone.value || "+91 00000 00000"))) {
        // patient's own cancellation is answered in the chat itself; the staff one is announced
        if (evt.status === "cancelled" && evt.by === "patient") return;
        var msgs = E.notification(evt.view, evt.status, { siteUrl: "", lang: session.lang || E.langOf(who.preferred_language) });
        if (msgs.length) setTimeout(function () { queue.push({ notify: msgs }); if (!busy) drain(); }, 300);
      }
    });
    drawFrontDesk();
  });
})();
