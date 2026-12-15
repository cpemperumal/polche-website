/* Suggestion box (feedback.html) and partner enquiries (partner.html) */
(function () {
  "use strict";
  var U = window.PolcheUtil;
  var isDemo = function () { return !!(window.PolcheOrders && window.PolcheOrders.isDemo); };

  function setupFeedback() {
    var f = U.$("#feedback-form"); if (!f) return;
    var about = U.$("[name=about]", f), pick = U.$("#course-pick"), sel = U.$("#course_code"), anon = U.$("[name=anonymous]", f), who = U.$("#fb-who");
    var A = window.POLCHE_ACADEMIA, opts = [["", "Choose…"]];
    if (A) {
      A.programmes.forEach(function (p) { p.courses.forEach(function (c) { opts.push([c.code, c.code + " · " + c.title]); }); });
      opts.push([A.diploma.code, A.diploma.title], [A.shortCourse.code, A.shortCourse.title]);
    }
    sel.innerHTML = opts.map(function (o) { return '<option value="' + U.esc(o[0]) + '">' + U.esc(o[1]) + '</option>'; }).join("");
    function sync() {
      pick.hidden = about.value !== "course"; if (pick.hidden) sel.value = "";
      who.hidden = anon.checked;
    }
    about.addEventListener("change", sync); anon.addEventListener("change", sync); sync();
    var msg = U.$("#fb_message"), count = U.$("#fb-count");
    msg.addEventListener("input", function () { count.textContent = msg.value.length.toLocaleString("en-IN"); });
    window.PolcheForm(f, {
      validate: function () {
        if (!about.value) return "Please choose what your suggestion is about.";
        if (!msg.value.trim()) return "Please write your suggestion.";
        if (U.$("[name=may_contact]", f).checked && !U.$("#fb_email").value.trim()) return "Please add your email so we can reply, or untick “You may email me”.";
        return "";
      },
      enrich: function (d) {
        if (d.anonymous) { d.name = null; d.email = null; d.may_contact = false; d.user_agent = null; } // nothing that could identify the sender
        if (d.about !== "course") d.course_code = null;
      },
      after: function (d) { if (isDemo()) window.PolcheDemo.saveSuggestion(d); }
    });
  }

  function setupPartner() {
    var f = U.$("#partner-form"); if (!f) return;
    window.PolcheForm(f, {
      validate: function () {
        if (!U.$("[name=consent]", f).checked) return "Please agree to the use of these details so we can reply to your enquiry.";
        if (!U.$$("[data-interest]", f).some(function (c) { return c.checked; })) return "Please tick at least one area of interest.";
        return "";
      },
      enrich: function (d) {
        d.interests = U.$$("[data-interest]", f).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute("data-interest"); });
      },
      after: function (d) { if (isDemo()) window.PolcheDemo.savePartner(d); }
    });
  }

  document.addEventListener("DOMContentLoaded", function () { setupFeedback(); setupPartner(); });
})();
