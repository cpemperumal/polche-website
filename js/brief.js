/* Pôlche Partner Brief (brief.html)
   Reads three static files and builds the page. No server, no tracking, no personal data.
     data/ticker.json         headlines for the ticker and the regulatory brief
     data/conferences.json    meetings for the left panel, with .ics calendar files made in the browser
     data/announcements.json  Pôlche partnerships, milestones and what we are seeking
   Every link must go to an official source; the page only shows https links. */
(function () {
  "use strict";

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function safeUrl(u) { return /^https:\/\/[^\s"'<>]+$/i.test(String(u || "")) ? String(u) : ""; }
  function localUrl(u) { return /^[a-z0-9-]+\.html(#[a-z0-9-]+)?$/i.test(String(u || "")) ? String(u) : ""; }
  function linkFor(u) { return safeUrl(u) || localUrl(u); }
  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  /* Dates are "YYYY-MM-DD" or "YYYY-MM". They are read as calendar dates, never shifted by time zone. */
  function parts(d) { var m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(d || "")); return m ? { y: +m[1], m: +m[2], d: m[3] ? +m[3] : null } : null; }
  function fmtDate(d) { var p = parts(d); if (!p) return ""; return (p.d ? p.d + " " : "") + MON[p.m - 1] + " " + p.y; }
  function todayISO() { var t = new Date(); return t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2); }
  function fmtRange(a, b) {
    var s = parts(a), e = parts(b || a); if (!s || !e) return "";
    if (s.y === e.y && s.m === e.m) return (s.d === e.d ? s.d : s.d + "–" + e.d) + " " + MON[s.m - 1] + " " + s.y;
    if (s.y === e.y) return s.d + " " + MON[s.m - 1] + " – " + e.d + " " + MON[e.m - 1] + " " + s.y;
    return fmtDate(a) + " – " + fmtDate(b);
  }
  function getJSON(path) {
    return fetch(path, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(path + " " + r.status); return r.json(); });
  }
  var updated = [];
  function noteUpdated(d) { if (parts(d)) { updated.push(d); updated.sort(); var el = $("[data-updated]"); if (el) el.textContent = fmtDate(updated[updated.length - 1]); } }

  /* ================= 1. Ticker and regulatory brief ================= */
  var TRACK_NAME = { global: "Global oncology", india: "India" };

  function tickerItem(it) {
    var href = safeUrl(it.url); if (!href) return "";
    return '<li><a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' +
      '<span class="t-date">' + esc(fmtDate(it.date)) + '</span>' +
      '<span class="t-src">' + esc(it.source) + '</span>' +
      '<span class="t-title">' + esc(it.title) + '</span>' +
      '<span class="sr-only"> (official source, opens in a new tab)</span></a><span class="t-sep" aria-hidden="true"></span></li>';
  }

  function buildTicker(groups) {
    var track = $("[data-ticker-track]"), box = $("#ticker"); if (!track || !box) return;
    var one = ["global", "india"].map(function (k) {
      if (!groups[k].length) return "";
      return '<li><span class="t-track ' + k + '">' + esc(TRACK_NAME[k]) + '</span></li>' + groups[k].slice(0, 8).map(tickerItem).join("");
    }).join("");
    if (!one) { track.innerHTML = '<li class="ticker-empty">No headlines yet.</li>'; return; }
    if (reduceMotion) { track.innerHTML = one; return; }    // a still, scrollable row
    // Two copies make a seamless loop; the copy is hidden from screen readers and from the Tab key.
    track.innerHTML = one + one.replace(/<li>/g, '<li aria-hidden="true">').replace(/<a /g, '<a tabindex="-1" ');
    requestAnimationFrame(function () {
      var w = track.scrollWidth / 2;
      track.style.setProperty("--dur", Math.max(40, Math.round(w / 42)) + "s");   // about 42 px a second: calm, readable
      track.classList.add("is-running");
    });
    var btn = $("[data-ticker-pause]");
    if (btn) btn.addEventListener("click", function () {
      var p = box.classList.toggle("is-paused");
      btn.setAttribute("aria-pressed", String(p));
      $(".tp-text", btn).textContent = p ? "Play" : "Pause";
    });
  }

  function buildBriefLists(groups) {
    ["global", "india"].forEach(function (k) {
      var ol = $('[data-brief="' + k + '"]'); if (!ol) return;
      ol.innerHTML = groups[k].length ? groups[k].slice(0, 10).map(function (it) {
        var href = safeUrl(it.url); if (!href) return "";
        return '<li><a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="bl-meta"><span class="bl-src">' + esc(it.source) + '</span><span class="bl-date">' + esc(fmtDate(it.date)) + '</span></span>' +
          '<span class="bl-title">' + esc(it.title) + '</span><span class="bl-go" aria-hidden="true">↗</span>' +
          '<span class="sr-only"> (official source, opens in a new tab)</span></a></li>';
      }).join("") : '<li class="panel-empty">Nothing new yet.</li>';
    });
  }

  function loadTicker() {
    return getJSON("data/ticker.json").then(function (d) {
      var items = (d.items || []).filter(function (it) { return it && (it.track === "global" || it.track === "india") && safeUrl(it.url) && parts(it.date); });
      items.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
      var groups = { global: [], india: [] };
      items.forEach(function (it) { groups[it.track].push(it); });
      buildTicker(groups); buildBriefLists(groups); noteUpdated(d.updated);
    }).catch(function () {
      var t = $("[data-ticker-track]"); if (t) t.innerHTML = '<li class="ticker-empty">Headlines could not be loaded.</li>';
    });
  }

  /* ================= 2. Conferences and .ics calendar files ================= */
  var confs = [], region = "all";

  function addDays(iso, n) {   // calendar arithmetic in UTC so no time zone can move the date
    var p = parts(iso), t = new Date(Date.UTC(p.y, p.m - 1, p.d + n));
    return t.getUTCFullYear() + ("0" + (t.getUTCMonth() + 1)).slice(-2) + ("0" + t.getUTCDate()).slice(-2);
  }
  function icsText(s) { return String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
  function fold(line) {   // RFC 5545: lines of at most 75 octets, continued with a leading space
    var enc = new TextEncoder(), out = [], cur = "", limit = 75;
    Array.from(line).forEach(function (ch) {
      if (enc.encode(cur + ch).length > limit) { out.push(cur); cur = " " + ch; limit = 75; }
      else cur += ch;
    });
    out.push(cur); return out.join("\r\n");
  }
  function stamp() { return new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z"); }
  function vevent(c) {
    var where = [c.venue, c.city, c.country].filter(Boolean).join(", ");
    var desc = (c.organiser ? "Organiser: " + c.organiser + ". " : "") +
      (c.status === "verify" ? "Dates listed by third parties; confirm on the official site before booking. " : "") +
      "Official site: " + c.url + "\nAdded from the Pôlche Partner Brief.";
    return [
      "BEGIN:VEVENT",
      "UID:" + c.id + "@brief.polche",
      "DTSTAMP:" + stamp(),
      "DTSTART;VALUE=DATE:" + c.start.replace(/-/g, ""),
      "DTEND;VALUE=DATE:" + addDays(c.end || c.start, 1),   // all-day events end on the following day
      "SUMMARY:" + icsText(c.name),
      "LOCATION:" + icsText(where),
      "DESCRIPTION:" + icsText(desc),
      "URL:" + c.url,
      "TRANSP:TRANSPARENT",
      "END:VEVENT"
    ];
  }
  function calendar(list) {
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Polche Oncology//Partner Brief//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Oncology meetings (Pôlche Partner Brief)"];
    list.forEach(function (c) { lines = lines.concat(vevent(c)); });
    lines.push("END:VCALENDAR");
    return lines.map(fold).join("\r\n") + "\r\n";
  }
  function download(name, text) {
    var blob = new Blob([text], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name; a.rel = "noopener";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function datable(c) { return c.status !== "tba" && parts(c.start) && parts(c.start).d; }

  function confRow(c) {
    var s = parts(c.start), e = parts(c.end || c.start), dateBlock;
    if (datable(c)) {
      var sameMonth = s.m === e.m && s.y === e.y;
      dateBlock = '<span class="conf-mon">' + MON[s.m - 1] + (sameMonth ? "" : "–" + MON[e.m - 1]) + '</span>' +
        '<span class="conf-day' + (sameMonth ? "" : " small") + '">' + s.d + (s.d !== e.d || !sameMonth ? "–" + e.d : "") + '</span>';
    } else dateBlock = '<span class="conf-mon">' + (s ? MON[s.m - 1] : "TBA") + '</span><span class="conf-day small">' + (s ? s.y : "") + '</span>';
    var when = datable(c) ? fmtRange(c.start, c.end) : (c.when || "Dates to be announced");
    var badge = c.status === "verify" ? ' <span class="chip-verify">Confirm dates</span>' : c.status === "tba" ? ' <span class="chip-tba">Dates TBA</span>' : "";
    var site = safeUrl(c.url);
    return '<li class="conf" data-region="' + esc(c.region) + '">' +
      '<div class="conf-date" aria-hidden="true">' + dateBlock + '</div>' +
      '<div><p class="conf-name">' + esc(c.name) + '</p>' +
      '<p class="conf-when">' + esc(when) + badge + '</p>' +
      '<p class="conf-meta">' + esc([c.city, c.country].filter(Boolean).join(", ")) + ' · <span class="conf-region">' + esc(c.region) + '</span></p>' +
      '<div class="conf-actions">' +
      (datable(c) ? '<button type="button" class="cal-btn" data-ics="' + esc(c.id) + '">Add to calendar<span class="sr-only">: ' + esc(c.name) + ' (.ics file)</span></button>' : "") +
      (site ? '<a class="conf-site" href="' + esc(site) + '" target="_blank" rel="noopener noreferrer">Official site ↗<span class="sr-only"> for ' + esc(c.name) + ', opens in a new tab</span></a>' : "") +
      '</div></div></li>';
  }
  function shown() { return confs.filter(function (c) { return region === "all" || c.region === region; }); }
  function renderConfs() {
    var list = $("[data-conf-list]"); if (!list) return;
    var s = shown();
    list.innerHTML = s.length ? s.map(confRow).join("") : '<li class="panel-empty">No upcoming meetings listed for this region yet.</li>';
    var n = $("[data-conf-count]"); if (n) n.textContent = s.length ? "· " + s.length : "";
  }
  function loadConfs() {
    return getJSON("data/conferences.json").then(function (d) {
      var today = todayISO();
      confs = (d.items || []).filter(function (c) {
        return c && c.id && c.name && safeUrl(c.url) && ["India", "US", "Canada", "Europe"].indexOf(c.region) >= 0 &&
          (c.status === "tba" || ((c.end || c.start) >= today));       // past meetings drop off by themselves
      }).sort(function (a, b) {
        if ((a.status === "tba") !== (b.status === "tba")) return a.status === "tba" ? 1 : -1;
        return (a.start || "") < (b.start || "") ? -1 : 1;
      });
      renderConfs(); noteUpdated(d.updated);
    }).catch(function () { var l = $("[data-conf-list]"); if (l) l.innerHTML = '<li class="panel-empty">Meetings could not be loaded.</li>'; });
  }
  function setupConfs() {
    $$("[data-conf-filter] button").forEach(function (b) {
      b.addEventListener("click", function () {
        region = b.getAttribute("data-region");
        $$("[data-conf-filter] button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        renderConfs();
      });
    });
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-ics]"); if (!b) return;
      var c = confs.filter(function (x) { return x.id === b.getAttribute("data-ics"); })[0];
      if (c) download("polche-" + c.id + ".ics", calendar([c]));
    });
    var all = $("[data-cal-all]");
    if (all) all.addEventListener("click", function () {
      var list = shown().filter(datable);
      if (list.length) download("polche-oncology-meetings" + (region === "all" ? "" : "-" + region.toLowerCase()) + ".ics", calendar(list));
    });
  }

  /* ================= 3. Partnerships, milestones, what we are seeking ================= */
  var PILL = { sponsor: "Founding sponsor", signed: "Signed", partner: "Partner", discussion: "In discussion", open: "Open" };
  function loadAnnouncements() {
    return getJSON("data/announcements.json").then(function (d) {
      var items = (d.items || []).filter(function (x) { return x && x.published !== false; });
      var by = function (t) { return items.filter(function (x) { return x.type === t; }); };
      var seek = $('[data-ann="seeking"]');
      if (seek) seek.innerHTML = by("seeking").map(function (x) {
        return '<li><b>' + esc(x.title) + '</b>' + (x.body ? '<span>' + esc(x.body) + '</span>' : "") +
          ((x.tags || []).length ? '<div class="seek-tags">' + x.tags.map(function (t) { return '<i>' + esc(t) + '</i>'; }).join("") + '</div>' : "") + '</li>';
      }).join("");
      var mou = $('[data-ann="mou"]');
      var S = (window.POLCHE || {}).sponsor || {};
      if (S.show === true && S.name && safeUrl(S.url)) items.push({ type: "mou", status: "sponsor", title: S.name, link: S.url, linkText: "Visit the foundation",
        body: "An independent cancer charity in India. Pôlche Oncology is a founding sponsor; some of its founders are also founders of Pôlche." });
      if (mou) { var m = by("mou"); mou.innerHTML = m.length ? m.map(function (x) {
        var href = linkFor(x.link), ext = !!safeUrl(x.link);
        return '<li><div class="mou-top"><b>' + esc(x.title) + '</b>' + (PILL[x.status] ? '<span class="pill ' + esc(x.status) + '">' + PILL[x.status] + '</span>' : "") + '</div>' +
          (x.body ? '<p>' + esc(x.body) + '</p>' : "") +
          (href ? '<a href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : "") + '>' + esc(x.linkText || "Read more") + (ext ? " ↗" : " →") + '</a>' : "") + '</li>';
      }).join("") : '<li><p>Agreements will be listed here once signed.</p></li>'; }
      var ms = $('[data-ann="milestone"]');
      if (ms) ms.innerHTML = by("milestone").map(function (x) {
        var st = ["done", "now", "next"].indexOf(x.status) >= 0 ? x.status : "next";
        return '<li class="' + st + '"><span class="ms-dot" aria-hidden="true"></span><div>' +
          (x.when ? '<span class="ms-when">' + esc(x.when) + (st === "now" ? " · under way" : "") + '</span>' : "") +
          '<b>' + esc(x.title) + '</b>' + (x.body ? '<p>' + esc(x.body) + '</p>' : "") + '</div></li>';
      }).join("");
      noteUpdated(d.updated);
    }).catch(function () { var s = $('[data-ann="seeking"]'); if (s) s.innerHTML = '<li><span>Announcements could not be loaded.</span></li>'; });
  }

  function setupContact() {
    var C = window.POLCHE || {};
    var a = $("[data-partner-email]");
    if (a && C.email) a.href = "mailto:" + C.email + "?subject=" + encodeURIComponent("Partnership enquiry (Partner Brief)");
    else if (a) a.hidden = true;
    var p = $("[data-print]"); if (p) p.addEventListener("click", function () { window.print(); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    setupContact(); setupConfs();
    loadTicker(); loadConfs(); loadAnnouncements();
  });
})();
