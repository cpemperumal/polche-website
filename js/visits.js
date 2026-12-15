/* Pôlche visit counter (front end).
   Sends one anonymous "page viewed" signal per page, with no cookies and no personal details.
   Turned on by POLCHE.visitUrl in js/config.js (the Cloudflare Worker address); does nothing while it is "".
   Respects the browser's "Do Not Track" setting.
   The public counter on the home page appears only once the thresholds in config.js are reached. */
(function () {
  "use strict";
  var C = window.POLCHE || {}, base = String(C.visitUrl || "").replace(/\/$/, "");
  window.PolcheVisit = function () {};
  if (!base) return;
  var dnt = navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.msDoNotTrack === "1";

  function send(event) {
    if (dnt) return;
    try {
      var ref = "";
      try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
      var body = JSON.stringify({ p: location.pathname, r: ref, e: event || "view" });
      var url = base + "/v";
      if (navigator.sendBeacon) navigator.sendBeacon(url, new Blob([body], { type: "text/plain" }));
      else fetch(url, { method: "POST", body: body, keepalive: true, headers: { "content-type": "text/plain" } }).catch(function () {});
    } catch (e) {}
  }
  window.PolcheVisit = send;
  send("view");

  // Public counter (home page): shown only above the thresholds
  var box = document.getElementById("reach"), R = C.reach || {};
  if (!box || R.show === false) return;
  fetch(base + "/reach").then(function (r) { return r.json(); }).then(function (s) {
    if (!s || s.states < (R.minStates || 10) || s.countries < (R.minCountries || 5)) return;
    var st = box.querySelector("[data-states]"), co = box.querySelector("[data-countries]");
    if (st) st.textContent = Number(s.states).toLocaleString("en-IN");
    if (co) co.textContent = Number(s.countries).toLocaleString("en-IN");
    box.hidden = false;
  }).catch(function () {});
})();
