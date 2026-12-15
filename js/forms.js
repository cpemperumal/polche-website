/* Simple enquiry forms (doctors, contact) */
document.addEventListener("DOMContentLoaded", function () {
  "use strict";
  var U = window.PolcheUtil;
  var t = new URLSearchParams(location.search).get("type"), sel = U.$("select[name=enquiry_type]");
  if (t && sel && sel.querySelector('option[value="' + t + '"]')) sel.value = t;
  U.$$("form[data-table]").forEach(function (f) { window.PolcheForm(f); });
});
