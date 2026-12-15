/* Collection points: list of South Indian places and PIN code finder */
(function () {
  "use strict";
  var U = window.PolcheUtil, S = window.POLCHE_PLACES || [];
  function norm(s) { return String(s || "").toLowerCase().replace(/&/g, " and ").replace(/\(.*?\)/g, " ").replace(/[^a-z]/g, ""); }
  var STATE_ALIAS = { pondicherry: "puducherry" };
  function nstate(s) { var n = norm(s); return STATE_ALIAS[n] || n; }

  // Flat list with state attached
  var ALL = [];
  S.forEach(function (st) { st.places.forEach(function (p) { p.state = st.state; p.points = p.points || []; ALL.push(p); }); });

  function matchPlace(district, state) {
    var d = norm(district); if (!d) return null;
    var inState = ALL.filter(function (p) { return !state || nstate(p.state) === nstate(state); });
    var pool = inState.length ? inState : ALL;
    return pool.find(function (p) {
      var names = [p.name].concat(p.also || []).map(norm);
      return names.some(function (n) { return n && (n === d || d.indexOf(n) === 0 || n.indexOf(d) === 0); });
    }) || null;
  }
  function stateKnown(state) { return S.some(function (s) { return nstate(s.state) === nstate(state); }); }

  function pointsHtml(p) {
    return p.points.map(function (x) {
      return '<div class="card" style="margin-top:12px"><h3>' + U.esc(x.name) + '</h3><p>' + U.esc(x.address) + '</p>' +
        (x.hours ? '<p class="small muted">Open: ' + U.esc(x.hours) + '</p>' : '') +
        (x.mapLink ? '<a class="btn small ghost" target="_blank" rel="noopener" href="' + U.esc(x.mapLink) + '">Directions</a>' : '') + '</div>';
    }).join("");
  }

  function show(place, pin, district, state, lookupFailed) {
    var box = U.$("#pin-result"), f = U.$("#enquiry-form");
    if (window.PolcheDemand) window.PolcheDemand("pin_search", pin, { district: district || (place ? place.name : null), state: state || (place ? place.state : null),
      matched: !!(place && place.status === "yes") });
    U.$("[name=pincode]", f).value = pin;
    U.$("[name=district_found]", f).value = district || (place ? place.name : "");
    U.$("[name=state_found]", f).value = state || (place ? place.state : "");
    var html;
    if (place && place.status === "yes" && place.points.length) {
      U.$("[name=matched_status]", f).value = "active";
      html = '<div class="notice ok"><b>Yes, we collect samples in ' + U.esc(place.name) + '.</b> Bring your doctor’s request form, a photo ID and any previous reports.</div>' + pointsHtml(place) +
        '<p style="margin-top:18px">Prefer a call from our front desk, or home collection? Leave your details below.</p>';
    } else if (lookupFailed) {
      U.$("[name=matched_status]", f).value = "not_listed";
      html = '<div class="notice warn"><b>We could not check this PIN code automatically just now.</b> Leave your details and our front desk will tell you the nearest collection point.</div>';
    } else {
      U.$("[name=matched_status]", f).value = place ? "planned" : "not_listed";
      var where = U.esc(district || (place && place.name) || "your area") + (state ? ", " + U.esc(state) : "");
      html = '<div class="notice warn"><b>We are not collecting in ' + where + ' yet.</b> ' +
        (!place && state && !stateKnown(state) ? 'This is outside South India, but our' : 'Our') +
        ' front desk can still help: we can arrange sample pick-up or guide you to the nearest point. Leave your details and we will contact you.</div>';
    }
    box.innerHTML = html; box.hidden = false; f.hidden = false; U.$("#done").hidden = true;
  }

  function lookup(pin) {
    var btn = U.$("#pin-btn"); btn.disabled = true; btn.textContent = "Checking…";
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 7000);
    fetch("https://api.postalpincode.in/pincode/" + pin, ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var po = j && j[0] && j[0].PostOffice && j[0].PostOffice[0];
        if (!po) throw new Error("not found");
        show(matchPlace(po.District, po.State) || matchPlace(po.Block || po.Name, po.State), pin, po.District, po.State, false);
      })
      .catch(function () { show(null, pin, "", "", true); })
      .then(function () { clearTimeout(timer); btn.disabled = false; btn.textContent = "Find"; });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var active = ALL.filter(function (p) { return p.status === "yes"; });
    U.$("#active-list").textContent = active.length ? active.map(function (p) { return p.name; }).join(", ") : "None yet";
    U.$("#place-list").innerHTML = S.map(function (st) {
      var list = st.places.slice().sort(function (a, b) { return (a.status === "yes" ? 0 : 1) - (b.status === "yes" ? 0 : 1) || a.name.localeCompare(b.name); });
      var n = list.filter(function (p) { return p.status === "yes"; }).length;
      return '<details class="state-block"' + (n ? ' open' : '') + '><summary><span class="state-name">' + U.esc(st.state) + '</span> <span class="small muted">' + U.esc(st.type) + ' · ' +
        (n ? n + ' collecting now' : 'not collecting yet') + '</span></summary><ul class="place-list">' +
        list.map(function (p) {
          var yes = p.status === "yes";
          return '<li><span>' + U.esc(p.name) + '</span><span class="status ' + (yes ? 'yes' : 'no') + '">' + (yes ? 'Collecting now' : 'Not yet') + '</span></li>';
        }).join("") + '</ul></details>';
    }).join("");

    U.$("#pin-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var pin = U.$("#pin").value.replace(/\D/g, "");
      if (!/^[1-9]\d{5}$/.test(pin)) { U.$("#pin-result").hidden = false; U.$("#pin-result").innerHTML = '<p class="notice warn">Please enter a valid 6-digit PIN code.</p>'; return; }
      lookup(pin);
    });

    window.PolcheForm(U.$("#enquiry-form"), {
      validate: function (f) { return U.$("[name=consent_contact]", f).checked ? "" : "Please tick the box so that we may contact you about sample collection."; }
    });
  });
})();
