/* Pôlche: the few public database functions a page may call without logging in
   (published turnaround times, published satisfaction, the satisfaction form).
   Small on purpose so the home page stays fast; it does not need the order engine.
   Without a database (preview), every call answers { preview: true }. */
(function () {
  "use strict";
  var C = window.POLCHE || {};
  var connected = !!(C.supabaseUrl && C.supabaseKey);

  function rpc(fn, args) {
    if (!connected) return Promise.resolve({ preview: true });
    var key = C.supabaseKey, headers = { "Content-Type": "application/json", apikey: key };
    if (/^eyJ/.test(key)) headers.Authorization = "Bearer " + key;   // older "anon" keys are JWTs
    return fetch(C.supabaseUrl.replace(/\/$/, "") + "/rest/v1/rpc/" + fn, { method: "POST", headers: headers, body: JSON.stringify(args || {}) })
      .then(function (r) {
        if (r.status === 404) return { missing: true };              // function not installed yet (e.g. LIMS not set up)
        if (!r.ok) throw new Error("The service is unavailable just now (" + r.status + ").");
        return r.json();
      });
  }

  window.PolchePublic = {
    connected: connected,
    turnaround: function () { return rpc("public_turnaround"); },
    satisfaction: function () { return rpc("public_satisfaction"); },
    feedbackForm: function (token) { return rpc("feedback_form", { p_token: token }); },
    feedbackSubmit: function (a) {
      return rpc("feedback_submit", { p_token: a.token, p_satisfaction: a.satisfaction, p_recommend: a.recommend, p_comment: a.comment || null, p_may_contact: !!a.may_contact });
    },
    feedbackOptOut: function (token) { return rpc("feedback_opt_out", { p_token: token }); }
  };
})();
