(function () {
  "use strict";
  var ACCOUNT = "samiul20207@gmail.com";
  var CV_URL = "https://samiul501.github.io/MyPortfolio/Samiul_Islam_SQA_Engineer_CV.pdf";
  var DATA = window.JOBS_DATA || { jobs: [], status: [], updated: null };
  var COMPANIES = window.COMPANIES || [];
  var PORTALS = window.PORTALS || [];
  var STAGES = ["Applied", "Assessment", "Interview", "Offer", "Rejected"];
  var FOLLOW_DAYS = 7;
  var GIST_DESC = "sqa-jobs-bd tracker";
  var DEFAULT_SUBJECT = "Application for SQA Engineer – Samiul Islam (ERP/POS Testing, API & Automation)";

  // ---------- helpers ----------
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function todayIso() { return iso(new Date()); }
  function toIso(s) {
    if (!s) return todayIso();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    var d = new Date(s);
    return isNaN(d) ? todayIso() : iso(d);
  }
  function show(isoDate) {
    if (!isoDate) return "";
    var d = new Date(isoDate + "T00:00:00");
    return isNaN(d) ? isoDate : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }
  function daysSince(isoDate) {
    var d = new Date(isoDate + "T00:00:00"), now = new Date(); now.setHours(0, 0, 0, 0);
    return Math.round((now - d) / 86400000);
  }
  function parseDate(s) { if (!s) return null; var d = new Date(s); return isNaN(d) ? null : d; }
  function expText(j) {
    if (j.exp_min == null) return "Experience not stated";
    return j.exp_max != null ? j.exp_min + "–" + j.exp_max + " yrs" : j.exp_min + "+ yrs";
  }
  function jobKey(j) { return j.url || j.id; }
  function roleFromSubject(s) { return s ? s.replace(/^Application for /, "").replace(/ – .*$/, "") : "SQA Engineer"; }

  // ---------- emails ----------
  function body(company) {
    return "Dear Hiring Team,\n\n" +
      "I am Samiul Islam, a Junior SQA Engineer at AKIJ iBOS Limited, Dhaka. I am actively looking for my next SQA role, and I would be glad to join the QA team at " + company + ".\n\n" +
      "Since February 2026 I have been testing live business products end to end:\n\n" +
      "• ERP and POS: End-to-end testing of a retail POS (Windows desktop and web) and an ERP across Purchase, Sales, Inventory, Production and Accounts. I verify every value against the database, including multi-level approval workflows.\n" +
      "• API and performance: API testing with Postman/Newman and performance testing with JMeter.\n" +
      "• Automation: I built a POS Automation Framework (Python, Pytest, pywinauto, Playwright) that checks the cashier app, the database and the web reports after every sale. It has caught real defects, such as wrong VAT on purchases and sessions that never closed on the server.\n" +
      "• Process: Test plans, test cases and bug reports in Jira, following Agile Scrum.\n\n" +
      "My updated CV is attached. You can also see it and my work here:\n" +
      "CV (PDF): " + CV_URL + "\n" +
      "Portfolio: https://samiul501.github.io/MyPortfolio/\n" +
      "LinkedIn: https://www.linkedin.com/in/samiul-islam-2b9020342\n" +
      "GitHub: https://github.com/samiul501\n\n" +
      "I learn quickly and take ownership of product quality. If my profile fits this or another SQA opening, I would be grateful for the chance to talk with you.\n\n" +
      "Thank you for your time and consideration.\n\n" +
      "Best regards,\nSamiul Islam\nSQA Engineer\n+880 1750-519617 | " + ACCOUNT;
  }
  function followBody(it) {
    return "Dear Hiring Team,\n\n" +
      "I hope you are well. I am following up on my application for the " + (it.role || "SQA Engineer") + " position, which I sent on " + show(it.date) + ".\n\n" +
      "I am still very interested in joining the QA team at " + it.company + ". I would be glad to share anything else you need, or to complete a test task or an interview at your convenience.\n\n" +
      "For quick reference:\n" +
      "CV (PDF): " + CV_URL + "\n" +
      "Portfolio: https://samiul501.github.io/MyPortfolio/\n\n" +
      "Thank you for your time.\n\n" +
      "Best regards,\nSamiul Islam\n+880 1750-519617 | " + ACCOUNT;
  }
  function compose(to, subject, text) {
    var p = new URLSearchParams({ authuser: ACCOUNT, view: "cm", fs: "1", to: to, su: subject, body: text });
    return "https://mail.google.com/mail/?" + p.toString().replace(/\+/g, "%20");
  }
  function gmailUrl(to, subject, company) { return compose(to, subject, body(company)); }
  function sentSearchUrl(to) { return "https://mail.google.com/mail/?authuser=" + encodeURIComponent(ACCOUNT) + "#search/" + encodeURIComponent("in:sent to:" + to); }
  function subjectFor(title) { return "Application for " + (title || "SQA Engineer").replace(/^career[-\s]*/i, "").trim() + " – Samiul Islam"; }

  // ---------- tracker store ----------
  // items[key] = {company, role, email, url, stage, date, followup, notes:[{d,t}], updated, deleted}
  var TR = { items: {} };
  try { TR = JSON.parse(localStorage.getItem("tracker") || '{"items":{}}'); if (!TR.items) TR.items = {}; } catch (e) { TR = { items: {} }; }
  var GH = { token: localStorage.getItem("ghToken") || "", gist: localStorage.getItem("ghGist") || "" };
  var sync = { state: GH.token ? "loading" : "local", msg: "" };

  if (TR.items.undefined) { delete TR.items.undefined; localStorage.setItem("tracker", JSON.stringify(TR)); }
  function live(k) { var it = TR.items[k]; return it && !it.deleted ? it : null; }
  function saveLocal() { localStorage.setItem("tracker", JSON.stringify(TR)); }
  function touch(k) { TR.items[k].updated = Date.now(); saveLocal(); schedulePush(); renderAll(); }

  function add(k, meta, extra) {
    if (live(k)) return live(k);
    var it = { company: meta.company || "", role: meta.role || "", email: meta.email || "", url: meta.url || "",
      stage: "Applied", date: todayIso(), followup: null, notes: [], updated: Date.now() };
    for (var p in (extra || {})) it[p] = extra[p];
    TR.items[k] = it;
    saveLocal(); schedulePush(); renderAll();
    return it;
  }
  function remove(k) { if (TR.items[k]) { TR.items[k] = { deleted: true, updated: Date.now() }; saveLocal(); schedulePush(); renderAll(); } }

  function statusLabel(k) {
    var it = live(k);
    if (!it) return null;
    return it.stage === "Applied" ? "Applied " + show(it.date) : it.stage;
  }

  // Bring older marks (per-browser "applied:" keys, applied.js, companies.js) into the tracker once.
  function migrate() {
    function put(k, meta, date) {
      if (TR.items[k]) return;
      TR.items[k] = { company: meta.company, role: meta.role, email: meta.email || "", url: meta.url || "",
        stage: "Applied", date: toIso(date), followup: null, notes: [], updated: 0 };
    }
    COMPANIES.forEach(function (c) {
      var d = localStorage.getItem("applied:" + c.email);
      if (c.applied || d) put(c.email, { company: c.company, role: roleFromSubject(c.subject), email: c.email }, d || "2026-12-21");
    });
    PORTALS.forEach(function (p) {
      var k = "portal:" + p.company, d = localStorage.getItem("applied:" + k);
      if (d) put(k, { company: p.company, role: "Portal application", url: p.url }, d);
    });
    var saved = window.APPLIED || {};
    (DATA.jobs || []).forEach(function (j) {
      var d = localStorage.getItem("applied:" + j.id) || saved[j.url];
      if (d) put(jobKey(j), { company: j.company, role: j.title, email: j.email, url: j.url }, d);
    });
    saveLocal();
  }

  // ---------- GitHub gist sync (secret gist, so it works on every browser and phone) ----------
  function gh(path, opt) {
    opt = opt || {};
    opt.cache = "no-store";
    opt.headers = { Authorization: "Bearer " + GH.token, Accept: "application/vnd.github+json" };
    if (opt.body) opt.headers["Content-Type"] = "application/json";
    return fetch("https://api.github.com" + path, opt).then(function (r) {
      if (!r.ok) throw new Error(r.status === 401 ? "token not accepted" : "GitHub error " + r.status);
      return r.json();
    });
  }
  function findGist() {
    if (GH.gist) return Promise.resolve(GH.gist);
    return gh("/gists?per_page=100").then(function (list) {
      var g = list.filter(function (x) { return x.description === GIST_DESC; })[0];
      if (g) return g.id;
      return gh("/gists", { method: "POST", body: JSON.stringify({ description: GIST_DESC, public: false,
        files: { "tracker.json": { content: JSON.stringify({ items: {} }) } } }) }).then(function (n) { return n.id; });
    }).then(function (id) { GH.gist = id; localStorage.setItem("ghGist", id); return id; });
  }
  function merge(remote) {
    var r = (remote && remote.items) || {};
    Object.keys(r).forEach(function (k) {
      var a = TR.items[k], b = r[k];
      if (!a || (b.updated || 0) > (a.updated || 0)) TR.items[k] = b;
    });
    saveLocal();
  }
  function pull() {
    return findGist().then(function (id) { return gh("/gists/" + id); }).then(function (g) {
      var f = g.files && g.files["tracker.json"];
      merge(JSON.parse((f && f.content) || '{"items":{}}'));
    });
  }
  var pushTimer = null, pushing = false, again = false;
  function schedulePush() {
    if (!GH.token) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(push, 700);
  }
  function push() {
    if (pushing) { again = true; return; }
    pushing = true; setSync("saving");
    pull().then(function () {
      return gh("/gists/" + GH.gist, { method: "PATCH", body: JSON.stringify({ files: { "tracker.json": { content: JSON.stringify(TR, null, 1) } } }) });
    }).then(function () { setSync("synced"); }, function (e) { setSync("error", e.message); })
      .then(function () { pushing = false; if (again) { again = false; push(); } });
  }
  function setSync(state, msg) { sync.state = state; sync.msg = msg || ""; renderSync(); }
  function connect() {
    if (!GH.token) { setSync("local"); return; }
    setSync("loading");
    pull().then(function () { setSync("synced"); renderAll(); schedulePush(); }, function (e) { setSync("error", e.message); });
  }

  // ---------- jobs ----------
  function manualJobs() { try { return JSON.parse(localStorage.getItem("manualJobs") || "[]"); } catch (e) { return []; } }
  function saveManual(list) { localStorage.setItem("manualJobs", JSON.stringify(list)); }
  function allJobs() { return manualJobs().concat(DATA.jobs || []); }
  var JOBS = {};
  function jobMeta(j) { return { company: j.company, role: j.title, email: j.email, url: j.url }; }

  // ---------- "Not interested" (hidden jobs, kept in this browser) ----------
  var HID = {};
  try { HID = JSON.parse(localStorage.getItem("hiddenJobs") || "{}") || {}; } catch (e) { HID = {}; }
  function saveHid() { localStorage.setItem("hiddenJobs", JSON.stringify(HID)); }
  var toastTimer;
  function toast(html) {
    var el = $("#toast");
    el.innerHTML = html; el.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.hidden = true; }, 6000);
  }
  // re-render, then slide the remaining cards from their old spots into the gap (FLIP)
  function reflow(render) {
    var before = {};
    document.querySelectorAll("#jobList .card").forEach(function (c) { before[c.dataset.k] = c.getBoundingClientRect(); });
    render();
    document.querySelectorAll("#jobList .card").forEach(function (c) {
      var a = before[c.dataset.k]; if (!a) { c.classList.add("appear"); return; }
      var b = c.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (!dx && !dy) return;
      c.style.transition = "none"; c.style.transform = "translate(" + dx + "px," + dy + "px)";
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        c.style.transition = "transform .45s cubic-bezier(.2,.8,.2,1)"; c.style.transform = "";
        setTimeout(function () { c.style.transition = ""; }, 500);
      }); });
    });
  }
  function hideJob(k, cardEl) {
    var j = JOBS[k];
    if (cardEl) {
      var r = cardEl.getBoundingClientRect();
      ["💨", "👋", "✨"].forEach(function (em, i) {
        var e = document.createElement("span");
        e.className = "puff"; e.textContent = em;
        e.style.left = (r.left + r.width * (0.3 + i * 0.2)) + "px";
        e.style.top = (r.top + r.height / 2) + "px";
        e.style.animationDelay = (i * 60) + "ms";
        document.body.appendChild(e);
        setTimeout(function () { e.remove(); }, 1100);
      });
      cardEl.classList.add("vanish");
    }
    setTimeout(function () {
      HID[k] = todayIso(); saveHid(); reflow(renderJobs);
      toast("🙈 Hidden: <b>" + esc(j ? j.title : "job") + "</b> " + '<button class="linkish" data-unhide="' + esc(k) + '">Undo</button>');
    }, cardEl ? 420 : 0);
  }

  function renderJobs() {
    var q = $("#q").value.trim().toLowerCase();
    var fitOnly = $("#fitOnly").checked, hideApplied = $("#hideApplied").checked, showHidden = $("#showHidden").checked;
    var nHidden = 0;
    var now = new Date(); now.setHours(0, 0, 0, 0);
    JOBS = {};
    var list = allJobs().filter(function (j) {
      JOBS[jobKey(j)] = j;
      var dl = parseDate(j.deadline);
      if (dl && dl < now) return false;
      if (fitOnly && j.level === "senior") return false;
      if (hideApplied && live(jobKey(j))) return false;
      if (HID[jobKey(j)]) { nHidden++; if (!showHidden) return false; }
      return !q || (j.title + " " + j.company).toLowerCase().indexOf(q) >= 0;
    });
    if ($("#sortBy").value === "match") {
      list.sort(function (a, b) {
        var x = matchInfo(a.desc, a.exp_min), y = matchInfo(b.desc, b.exp_min);
        return ((y && y.pct) || -1) - ((x && x.pct) || -1);
      });
    }
    $("#cJobs").textContent = list.length;
    $("#hiddenWrap").hidden = !nHidden && !showHidden;
    $("#nHidden").textContent = nHidden;
    $("#empty").hidden = list.length > 0;
    $("#jobList").innerHTML = list.map(card).join("");
  }

  // NEW = a job this browser had not seen before; it stays marked for 24 hours after you first see it.
  // On the very first visit nothing is marked, so only jobs that arrive later get the badge.
  var SEEN_KEY = "seenJobs", NEW_HOURS = 24, SEEN = null;
  function isNewForMe(k) {
    if (!SEEN) {
      var raw = localStorage.getItem(SEEN_KEY), first = raw === null;
      try { SEEN = JSON.parse(raw || "{}") || {}; } catch (e) { SEEN = {}; }
      (DATA.jobs || []).forEach(function (j) { var key = jobKey(j); if (!(key in SEEN)) SEEN[key] = first ? 0 : Date.now(); });
      localStorage.setItem(SEEN_KEY, JSON.stringify(SEEN));
    }
    var t = SEEN[k];
    return !!t && Date.now() - t < NEW_HOURS * 3600 * 1000;
  }

  function card(j) {
    var k = jobKey(j), label = statusLabel(k);
    var isNew = !label && !j.manual && isNewForMe(k);
    var mi = matchInfo(j.desc, j.exp_min);
    var badge = mi && mi.pct != null ? '<span class="tag mtag ' + matchClass(mi.pct) + '" title="Skills in this post that are on your CV">CV match ' + mi.pct + "%</span>" : "";
    var lvl = j.level === "fit" ? '<span class="tag fit">Junior-friendly</span>' : j.level === "senior" ? '<span class="tag senior">Senior</span>' : "";
    var actions = "";
    if (j.email) actions += '<a class="btn" target="_blank" rel="noopener" data-apply="' + esc(k) + '" href="' + esc(gmailUrl(j.email, subjectFor(j.title), j.company)) + '">Apply by Email</a>';
    if (j.url) actions += '<a class="btn ' + (j.email ? "ghost" : "") + '" target="_blank" rel="noopener" ' + (j.email ? "data-view" : "data-apply") + '="' + esc(k) + '" href="' + esc(j.url) + '">' + (j.email ? "View post" : "Apply on site") + "</a>";
    actions += label
      ? '<span class="ok">&#10004; ' + esc(label) + '</span> <button class="linkish" data-undo="' + esc(k) + '">undo</button>'
      : '<button class="linkish" data-mark="' + esc(k) + '">mark applied</button>';
    actions += ' <button class="btn ghost small" data-cl="' + esc(k) + '">Cover letter</button>';
    if (j.desc) actions += ' <button class="btn ghost small" data-tcv="' + esc(k) + '" title="Emails you a CV arranged for this job">Tailored CV</button>';
    if (j.manual) actions += ' <button class="linkish" data-del="' + esc(j.id) + '">delete</button>';
    actions += HID[k]
      ? ' <button class="btn ghost small nope" data-unhide="' + esc(k) + '">↩ Show again</button>'
      : ' <button class="btn ghost small nope" data-nope="' + esc(k) + '" title="Hide this job">🙈 Not interested</button>';
    return '<article class="card' + (label ? " applied" : "") + '" data-k="' + esc(k) + '">' + (isNew ? '<span class="new">NEW</span>' : "") +
      "<h3>" + esc(j.title) + '</h3><div class="company">' + esc(j.company) + "</div>" +
      '<div class="meta">' + badge + '<span class="tag">' + esc(expText(j)) + "</span>" + lvl +
      (j.deadline ? '<span class="tag dl">Deadline: ' + esc(j.deadline) + "</span>" : "") +
      (j.location ? '<span class="tag">' + esc(j.location) + "</span>" : "") +
      '<span class="tag">via ' + esc(j.source) + "</span></div>" +
      (j.email ? '<div class="muted" style="font-size:12px">' + esc(j.email) + "</div>" : "") +
      '<div class="actions">' + actions + "</div></article>";
  }

  // ---------- HR emails ----------
  function hrMeta(c) { return { company: c.company, role: roleFromSubject(c.subject), email: c.email }; }
  function renderHr() {
    var pending = 0;
    $("#hrRows").innerHTML = COMPANIES.map(function (c) {
      var label = statusLabel(c.email);
      if (!label && !c.bounced) pending++;
      var st = c.bounced ? '<span class="bad">&#10008; Bounced</span>'
        : label ? '<span class="ok">&#10004; ' + esc(label) + '</span> <button class="linkish" data-undo="' + esc(c.email) + '">undo</button>'
        : "Not yet";
      var btn = c.bounced ? "" : '<a class="btn small" target="_blank" rel="noopener" data-hr="' + esc(c.email) + '" href="' +
        esc(gmailUrl(c.email, c.subject || DEFAULT_SUBJECT, c.company)) + '">Apply by Email</a>';
      return '<tr class="' + (c.bounced ? "bounce" : label ? "done" : "") + '"><td><b>' + esc(c.company) + "</b><br><small>" +
        esc(c.verified ? "Verified" : "Unverified") + " · " + esc(c.source) + "</small></td><td>" + esc(c.email) + "</td><td>" + st + "</td><td>" + btn + "</td></tr>";
    }).join("");
    $("#cHr").textContent = pending;
  }

  // ---------- portals ----------
  function portalMeta(p) { return { company: p.company, role: "Portal application", url: p.url }; }
  function renderPortals() {
    $("#cPortals").textContent = PORTALS.length;
    $("#portalRows").innerHTML = PORTALS.map(function (p) {
      var k = "portal:" + p.company, label = statusLabel(k);
      var open = /open now/i.test(p.note);
      return '<tr class="' + (label ? "done" : "") + '"><td><b>' + esc(p.company) + "</b>" + (open ? ' <span class="new" style="position:static">OPEN</span>' : "") +
        "</td><td>" + esc(p.type) + "</td><td>" + esc(p.note) + "</td><td>" +
        '<a class="btn small" target="_blank" rel="noopener" data-portal="' + esc(k) + '" href="' + esc(p.url) + '">Open portal</a> ' +
        (label ? '<span class="ok">&#10004; ' + esc(label) + '</span> <button class="linkish" data-undo="' + esc(k) + '">undo</button>'
           : '<button class="linkish" data-pmark="' + esc(k) + '">mark applied</button>') + "</td></tr>";
    }).join("");
  }

  // ---------- tracker ----------
  function isDue(it) { return it.stage === "Applied" && !!it.email && !it.followup && daysSince(it.date) >= FOLLOW_DAYS; }
  function trackerList() {
    return Object.keys(TR.items).filter(function (k) { return k !== "undefined" && live(k); }).map(function (k) { var it = TR.items[k]; it._k = k; return it; });
  }
  function renderSync() {
    var el = $("#syncState"); if (!el) return;
    var map = {
      local: '<span class="bad">&#9679;</span> Saved in this browser only. Connect GitHub below to see the same tracker on every browser and phone.',
      loading: "Loading tracker from GitHub…",
      saving: "Saving…",
      synced: '<span class="ok">&#10004; Synced with GitHub</span> – the same on every browser and phone.',
      error: '<span class="bad">Sync problem: ' + esc(sync.msg) + "</span>. Your changes are kept in this browser and are saved when the connection works."
    };
    el.innerHTML = map[sync.state];
    $("#ghConnected").hidden = !GH.token;
    $("#ghSetup").hidden = !!GH.token;
  }
  function renderTracker() {
    var list = trackerList();
    var due = list.filter(isDue);
    var f = $("#stageFilter").value;
    var counts = {};
    STAGES.forEach(function (s) { counts[s] = 0; });
    list.forEach(function (it) { counts[it.stage] = (counts[it.stage] || 0) + 1; });
    $("#stageSummary").innerHTML = STAGES.map(function (s) { return '<span class="stage st-' + s.toLowerCase() + '">' + s + ": " + counts[s] + "</span>"; }).join("");
    $("#cTrack").textContent = list.length;
    $("#cDue").hidden = !due.length; $("#cDue").textContent = due.length + " due";

    $("#dueBox").hidden = !due.length;
    $("#dueRows").innerHTML = due.sort(function (a, b) { return a.date < b.date ? -1 : 1; }).map(function (it) {
      var subj = "Follow-up: Application for " + (it.role || "SQA Engineer") + " – Samiul Islam";
      return "<li><b>" + esc(it.company) + "</b> – applied " + esc(show(it.date)) + " (" + daysSince(it.date) + " days, no reply yet) " +
        '<a class="btn small" target="_blank" rel="noopener" data-follow="' + esc(it._k) + '" href="' + esc(compose(it.email, subj, followBody(it))) + '">Follow-up email</a> ' +
        '<a class="linkish" target="_blank" rel="noopener" href="' + esc(sentSearchUrl(it.email)) + '">find original in Gmail</a> ' +
        '<button class="linkish" data-followed="' + esc(it._k) + '">already followed up</button></li>';
    }).join("");

    var rows = list.filter(function (it) { return !f || it.stage === f; })
      .sort(function (a, b) { return (isDue(b) - isDue(a)) || (a.date < b.date ? 1 : a.date > b.date ? -1 : 0); });
    $("#trackEmpty").hidden = rows.length > 0;
    $("#trackRows").innerHTML = rows.map(function (it) {
      var k = esc(it._k);
      var notes = (it.notes || []).slice().reverse().map(function (n) { return "<li><small>" + esc(show(n.d)) + "</small> " + esc(n.t) + "</li>"; }).join("");
      var info = it.followup ? '<div class="muted small">Followed up ' + esc(show(it.followup)) + "</div>" : isDue(it) ? '<div class="due-tag">Follow-up due</div>' : "";
      return '<tr class="' + (it.stage === "Rejected" ? "bounce" : it.stage === "Offer" ? "done" : "") + '">' +
        "<td><b>" + esc(it.company) + "</b><br><small>" + esc(it.role) + "</small>" +
        (it.url ? '<br><a class="linkish" target="_blank" rel="noopener" href="' + esc(it.url) + '">post</a>' : "") +
        (it.email ? "<br><small>" + esc(it.email) + "</small>" : "") + "</td>" +
        '<td><select data-stage="' + k + '">' + STAGES.map(function (s) { return "<option" + (s === it.stage ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select>" + info + "</td>" +
        '<td><input type="date" data-date="' + k + '" value="' + esc(it.date) + '"><div class="muted small">' + daysSince(it.date) + " days ago</div></td>" +
        '<td><ul class="notes">' + notes + '</ul><form class="noteForm" data-note="' + k + '"><input placeholder="Add a note, e.g. assessment submitted" maxlength="300"><button class="btn small">Add</button></form></td>' +
        '<td><button class="linkish" data-undo="' + k + '">remove</button></td></tr>';
    }).join("");
  }

  // ---------- cover letter ----------
  // Every line below is backed by the CV. "have" = evidence to show; "gap" = honest line for skills not on the CV.
  var SKILLS = [
    { id: "playwright", label: "Playwright", re: /playwright/i, have: "Playwright: I automate our POS web back office with Playwright, and I built an AI-QA Automation Framework in JavaScript with Playwright and the Page Object Model." },
    { id: "selenium", label: "Selenium", re: /selenium|webdriver/i, have: "Selenium: I used Selenium for UI testing in my EchoGPT QA project and in my SQA training at Ostad and People N Tech." },
    { id: "api", label: "API testing", re: /\bapi\b|\bapis\b|postman|rest(ful)?\b|newman|swagger|openapi/i, have: "API testing: I test REST APIs with Postman and Newman at work, and I built AutonomaPI, an agent that reads an OpenAPI document, then plans and runs API tests." },
    { id: "perf", label: "Performance", re: /performance|load test|stress test|jmeter|\bk6\b|gatling|locust/i, have: "Performance testing: I use Apache JMeter at work and k6 in my projects." },
    { id: "sql", label: "SQL / database", re: /\bsql\b|database|mysql|postgres|oracle|query|queries/i, have: "Database testing: I verify every POS and ERP value against SQL Server with SQL queries, so I catch defects the screen alone would hide." },
    { id: "python", label: "Python", re: /python|pytest/i, have: "Python: my POS Automation Framework is written in Python with Pytest and pywinauto, with Allure reports." },
    { id: "js", label: "JavaScript / TypeScript", re: /javascript|typescript|\bjs\b|\bts\b|node\.?js/i, have: "JavaScript and TypeScript: my AI-QA Automation Framework is written in JavaScript." },
    { id: "ci", label: "CI/CD & Git", re: /ci\s*\/\s*cd|\bci\b|continuous integration|pipeline|github actions|jenkins|gitlab|\bgit\b/i, have: "CI/CD: I keep my test code in Git and run my automation suites in GitHub Actions." },
    { id: "process", label: "Jira / Agile", re: /jira|agile|scrum|sprint|test plan|bug report|defect/i, have: "Process: I write test plans, test cases and bug reports and track defects in Jira, following Agile Scrum." },
    { id: "manual", label: "Manual testing", re: /manual|test case|regression|functional|uat|smoke|sanity|exploratory/i, have: "Manual testing: I design and run functional, integration, regression and UAT test cases end to end." },
    { id: "domain", label: "ERP / POS / business apps", re: /\berp\b|\bpos\b|accounting|inventory|finance|fintech|retail|e-?commerce|banking|payment/i, have: "Business domain: I test an ERP (Purchase, Sales, Inventory, Production, Accounts), a retail POS and an e-commerce storefront, including multi-level approval workflows." },
    { id: "ai", label: "AI tools", re: /\bai\b|artificial intelligence|llm|chatgpt|copilot|claude|machine learning/i, have: "AI-assisted testing: I use Claude Code daily, and in my AI-QA framework AI agents turn a requirement into test cases, tests and a report, with a person reviewing anything risky." },
    { id: "security", label: "Security", re: /security|owasp|penetration|vulnerab/i, have: "Security testing: my AutonomaPI agent probes APIs for security weaknesses, and I include security cases in my test design." },
    { id: "mobile", label: "Mobile (Android)", re: /mobile|android/i, have: "Mobile testing: I built AI Android Automation Studio, which records taps on a real Android phone, generates Mobilewright test scripts in TypeScript and runs them live with step-by-step results." },
    { id: "appium", label: "Appium", re: /appium/i, gap: "Appium",
      tip: "আপনার AI Android Automation Studio-র একটা flow (login বা form) Appium দিয়ে লিখে আলাদা repo বানান। Android testing আগে থেকেই করেছেন, তাই দ্রুত হবে।" },
    { id: "ios", label: "iOS testing", re: /\bios\b|xcuitest/i, gap: "iOS testing",
      tip: "iOS-এর জন্য Mac আর iPhone লাগে; সুযোগ পেলে XCUITest বা Appium-এ একটা ছোট iOS flow test করে দেখুন।" },
    { id: "cypress", label: "Cypress", re: /cypress/i, gap: "Cypress",
      tip: "AI-QA Framework-এর ৫–১০টা test Cypress-এ লিখে আলাদা repo বানান। Playwright জানেন, তাই ১–২ দিনেই হবে।" },
    { id: "java", label: "Java", re: /\bjava\b(?!script)|testng|junit/i, gap: "Java-based test frameworks",
      tip: "Selenium + Java + TestNG দিয়ে একটা ছোট Page Object Model framework বানান। Selenium আগে থেকেই জানেন।" },
    { id: "csharp", label: "C# / .NET", re: /c#|\.net\b|nunit|specflow/i, gap: "C# and .NET test tools",
      tip: "C# + NUnit দিয়ে Selenium বা Playwright for .NET-এ কয়েকটা test লিখে GitHub-এ রাখুন।" },
    { id: "bdd", label: "BDD / Cucumber", re: /\bbdd\b|cucumber|gherkin/i, gap: "BDD tools such as Cucumber",
      tip: "Gherkin (Given/When/Then) শিখে Playwright + Cucumber বা pytest-bdd দিয়ে ছোট উদাহরণ বানান।" },
    { id: "istqb", label: "ISTQB", re: /istqb|ctfl/i, gap: "", inLetter: false,
      tip: "ISTQB Foundation Level (CTFL) পরীক্ষা দিন। বাংলাদেশ থেকে কোথায় দেওয়া যায়, istqb.org-এর exam provider তালিকায় দেখে নিন।" },
    { id: "docker", label: "Docker", re: /docker|container/i, gap: "Docker",
      tip: "আপনার কোনো automation suite Docker-এ চালানোর একটা Dockerfile যোগ করুন।" },
    { id: "cloud", label: "Cloud (AWS/Azure)", re: /\baws\b|azure|gcp/i, gap: "cloud platforms",
      tip: "AWS free tier-এ একটা ছোট app deploy করে তার API test করে দেখুন। কাজটা সত্যি করার পরই CV-তে লিখবেন।" },
    { id: "linux", label: "Linux", re: /linux|unix|shell script|bash/i, gap: "Linux",
      tip: "Linux-এর মৌলিক command (ls, grep, tail, log দেখা) অনুশীলন করুন। Server log দেখে bug খোঁজা interview-এ কাজে লাগে।" },
    { id: "tms", label: "TestRail / Zephyr", re: /testrail|zephyr|xray|qtest|testlink/i, gap: "test management tools such as TestRail",
      tip: "TestRail বা Zephyr-এর free trial খুলে কয়েকটা test case আর test run বানিয়ে দেখুন।" },
    { id: "access", label: "Accessibility", re: /accessibility|wcag|a11y/i, gap: "accessibility testing",
      tip: "axe DevTools বা Lighthouse দিয়ে একটা site-এর accessibility audit করে ছোট report বানান।" }
,
    { id: "wordpress", label: "WordPress", re: /wordpress|woocommerce/i, gap: "WordPress plugin testing",
      tip: "LocalWP দিয়ে কম্পিউটারে একটা WordPress site চালিয়ে কয়েকটা plugin-এর test case লিখুন; Health Check আর Query Monitor plugin ব্যবহার করে দেখুন।" },
    { id: "php", label: "PHP", re: /\bphp\b/i, gap: "PHP",
      tip: "PHP-র মৌলিক syntax পড়ে নিন; WordPress বা Laravel-এর code আর error log বুঝতে কাজে লাগবে।" }
  ];
  var CV_START = new Date("2025-09-01");   // first QA internship
  var DEFAULT_SKILLS = ["manual", "domain", "api", "playwright", "process"];
  var CL = { key: null, off: {} };

  function detectSkills(text) {
    var found = [];
    SKILLS.forEach(function (s) { var m = (text || "").search(s.re); if (m >= 0) found.push({ s: s, at: m }); });
    found.sort(function (a, b) { return a.at - b.at; });
    return found.map(function (f) { return f.s; });
  }
  function myYears() { return Math.round((Date.now() - CV_START) / (365.25 * 86400000) * 10) / 10; }
  function expFromText(text) {
    var m = /(\d{1,2})\s*\+?\s*(?:-|–|to)?\s*(\d{1,2})?\s*\+?\s*years?/i.exec(text || "");
    return m ? +m[1] : null;
  }
  // {pct, have:[skills], gaps:[skills], need, mine} or null when there is no description
  function matchInfo(desc, expMin) {
    if (!desc || desc.length < 40) return null;
    var found = detectSkills(desc);
    var have = found.filter(function (s) { return s.have; }), gaps = found.filter(function (s) { return s.tip; });
    var total = have.length + gaps.length;
    var need = expMin != null ? expMin : expFromText(desc);
    return { pct: total ? Math.round(100 * have.length / total) : null, have: have, gaps: gaps, need: need, mine: myYears() };
  }
  function matchClass(p) { return p == null ? "" : p >= 75 ? "m-high" : p >= 50 ? "m-mid" : "m-low"; }
  function renderReport() {
    var info = matchInfo($("#clDesc").value, null);
    var el = $("#clReport");
    if (!info) { el.innerHTML = '<p class="muted small">Job description দিলে এখানে CV-র সাথে মিলের হিসাব আর পরামর্শ দেখাবে।</p>'; return; }
    var h = '<div class="mscore ' + matchClass(info.pct) + '"><b>' + (info.pct == null ? "–" : info.pct + "%") + "</b> CV match</div>" +
      '<p class="small">Job-এ চাওয়া skill-এর মধ্যে আপনার CV-তে আছে <b>' + info.have.length + "</b>টা, নেই <b>" + info.gaps.length + "</b>টা।</p>";
    if (info.need != null) {
      h += info.need > info.mine
        ? '<p class="small warn">অভিজ্ঞতা চাওয়া <b>' + info.need + "+ বছর</b>, আপনার internship মিলিয়ে প্রায় <b>" + info.mine + " বছর</b>। তবু আবেদন করুন; cover letter-এ বছরের সংখ্যা না লিখে কাজের প্রমাণ দেখান।</p>"
        : '<p class="small ok">অভিজ্ঞতা চাওয়া ' + info.need + "+ বছর: আপনার প্রায় " + info.mine + " বছর, মিলে যায় ✓</p>";
    }
    if (/b\.?sc|bachelor|cse|computer science/i.test($("#clDesc").value)) h += '<p class="small ok">Degree চাওয়া আছে: আপনার BSc in CSE মিলে যায় ✓</p>';
    h += '<h4>✅ CV-তে আছে</h4><p class="small">' + (info.have.map(function (s) { return esc(s.label); }).join(", ") || "—") + "</p>";
    if (info.gaps.length) {
      h += "<h4>💡 যোগ করলে এই job-এর জন্য আরও ভালো হবে</h4><ul class=\"tips\">" + info.gaps.map(function (s) {
        return "<li><b>" + esc(s.label) + "</b><br>" + esc(s.tip) + "</li>";
      }).join("") + '</ul><p class="muted small">কাজটা সত্যি করার পরই CV-তে লিখবেন, আগে না।</p>';
    }
    el.innerHTML = h;
  }
  function letter(title, company, picked) {
    var have = picked.filter(function (s) { return s.have; });
    var gaps = picked.filter(function (s) { return s.gap && s.inLetter !== false; });
    var matched = have.length > 0;
    if (!matched) have = DEFAULT_SKILLS.map(function (id) { return SKILLS.filter(function (s) { return s.id === id; })[0]; });
    have = have.slice(0, 5);
    var role = (title || "SQA Engineer").replace(/^career[-\s]*/i, "").trim();
    var t = "Dear Hiring Team,\n\n" +
      "I am applying for the " + role + " role" + (company ? " at " + company : "") + ". I am a Junior SQA Engineer at AKIJ iBOS Limited, Dhaka, where since February 2026 I have tested live ERP, POS, e-commerce and job-portal products end to end. Before this, I completed internships in automation testing (a1qa) and in manual and API testing (Zensoft Lab).\n\n" +
      (matched ? "Your requirements match work I have already done:\n" : "What I can bring to your team:\n") +
      have.map(function (s) { return "• " + s.have; }).join("\n") + "\n\n" +
      "My POS Automation Framework (Python, Pytest, pywinauto, Playwright) has caught real defects in production code, such as wrong VAT on purchases and sessions that never closed on the server.\n\n";
    if (gaps.length) {
      var g = gaps.slice(0, 2).map(function (s) { return s.gap; }).join(" and ");
      t += "I have not yet worked with " + g + " professionally, but I learn new tools quickly and would ramp up fast.\n\n";
    }
    t += "I would welcome the chance to discuss how I can help your team ship reliable software.\n\n" +
      "CV (PDF): " + CV_URL + "\n" +
      "Portfolio: https://samiul501.github.io/MyPortfolio/\n" +
      "GitHub: https://github.com/samiul501\n\n" +
      "Thank you for your consideration.\n\n" +
      "Best regards,\nSamiul Islam\n+880 1750-519617 | " + ACCOUNT;
    return t;
  }
  function renderLetter() {
    var desc = $("#clDesc").value, found = detectSkills(desc);
    $("#clChips").innerHTML = found.length ? found.map(function (s) {
      return '<label class="chip ' + (s.have ? "have" : "gap") + '"><input type="checkbox" data-chip="' + s.id + '"' + (CL.off[s.id] ? "" : " checked") + "> " + esc(s.label) + (s.have ? "" : " (not on CV)") + "</label>";
    }).join("") : '<span class="muted small">No job description yet: the letter uses your strongest general points. Paste the description for a tailored letter.</span>';
    var picked = found.filter(function (s) { return !CL.off[s.id]; });
    $("#clOut").value = letter($("#clTitle").value, $("#clCompany").value, picked);
    renderReport();
  }
  function openLetter(k) {
    var j = JOBS[k] || {};
    CL = { key: k, off: {} };
    $("#clTitle").value = j.title || "";
    $("#clCompany").value = j.company || "";
    $("#clDesc").value = j.desc || "";
    document.querySelector('.tab[data-tab="letter"]').click();
    renderLetter();
    window.scrollTo(0, 0);
  }

  // ---------- tailored CV (runs in the private cv-tailor repo, result arrives by email) ----------
  var CV_REPO = "samiul501/cv-tailor";
  function cvToken() { return localStorage.getItem("cvToken") || ""; }
  function requestCv(company, title, desc, url, btn) {
    if (!cvToken()) {
      document.querySelector('.tab[data-tab="letter"]').click();
      $("#cvSetup").open = true; $("#cvSetup").scrollIntoView();
      $("#cvMsg").innerHTML = '<span class="bad">Tailored CV-র জন্য আগে নিচে token দিয়ে একবার connect করুন।</span>';
      return;
    }
    if (!desc || desc.length < 40) { $("#cvMsg").innerHTML = '<span class="bad">Job description লাগবে।</span>'; return; }
    var old = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
    fetch("https://api.github.com/repos/" + CV_REPO + "/actions/workflows/tailor.yml/dispatches", {
      method: "POST",
      headers: { Authorization: "Bearer " + cvToken(), Accept: "application/vnd.github+json", "Content-Type": "application/json" },
      body: JSON.stringify({ ref: "main", inputs: { company: company || "Company", title: title || "SQA Engineer", desc: desc.slice(0, 6000), url: url || "" } })
    }).then(function (r) {
      if (r.status !== 204) throw new Error(r.status === 401 || r.status === 403 || r.status === 404 ? "token not accepted (" + r.status + ")" : "GitHub error " + r.status);
      if (btn) btn.textContent = "Requested ✓";
      $("#cvMsg").innerHTML = '<span class="ok">✔ চাওয়া হয়েছে। ৩–৪ মিনিটের মধ্যে CV-র PDF, cover letter আর পরামর্শ Gmail-এ আসবে।</span>';
    }).catch(function (e) {
      if (btn) { btn.textContent = old; btn.disabled = false; }
      $("#cvMsg").innerHTML = '<span class="bad">হয়নি: ' + esc(e.message) + "</span>";
      alert("Tailored CV request failed: " + e.message);
    });
  }

  // ---------- sources ----------
  function renderSources() {
    $("#srcRows").innerHTML = (DATA.status || []).map(function (s) {
      return "<tr><td>" + esc(s.source) + "</td><td>" + (s.ok ? '<span class="ok">OK</span>' : '<span class="bad">Failed</span> <small>' + esc(s.error || "") + "</small>") + "</td><td>" + s.count + "</td></tr>";
    }).join("");
    $("#updated").textContent = DATA.updated ? "Updated " + new Date(DATA.updated).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "No data yet";
  }

  function renderAll() { renderJobs(); renderHr(); renderPortals(); renderTracker(); renderSync(); }

  // ---------- events ----------
  function metaFor(k) {
    if (JOBS[k]) return jobMeta(JOBS[k]);
    var c = COMPANIES.filter(function (x) { return x.email === k; })[0];
    if (c) return hrMeta(c);
    var p = PORTALS.filter(function (x) { return "portal:" + x.company === k; })[0];
    if (p) return portalMeta(p);
    return { company: k };
  }
  document.addEventListener("click", function (e) {
    var t = e.target, id;
    if (t.classList.contains("tab")) {
      document.querySelectorAll(".tab").forEach(function (b) { b.classList.toggle("active", b === t); });
      document.querySelectorAll(".panel").forEach(function (p) { p.classList.toggle("active", p.id === t.dataset.tab); });
      return;
    }
    if ((id = t.dataset.apply || t.dataset.mark || t.dataset.hr || t.dataset.portal || t.dataset.pmark)) {
      var key = id; // id is reused by the checks below, so keep this one for the delayed call
      setTimeout(function () { add(key, metaFor(key)); }, 50);
    }
    if ((id = t.dataset.cl)) { openLetter(id); return; }
    if ((id = t.dataset.tcv) && JOBS[id]) { var jj = JOBS[id]; requestCv(jj.company, jj.title, jj.desc, jj.url, t); return; }
    if (t.id === "cvSend") { requestCv($("#clCompany").value, $("#clTitle").value, $("#clDesc").value, "", t); return; }
    if (t.id === "cvSave") { var v = $("#cvTok").value.trim(); if (v) { localStorage.setItem("cvToken", v); $("#cvTok").value = ""; renderCvSetup(); } return; }
    if (t.id === "cvForget") { localStorage.removeItem("cvToken"); renderCvSetup(); return; }
    if (t.id === "clCopy") {
      var out = $("#clOut");
      (navigator.clipboard ? navigator.clipboard.writeText(out.value) : Promise.reject()).catch(function () { out.select(); document.execCommand("copy"); });
      t.textContent = "Copied ✓"; setTimeout(function () { t.textContent = "Copy letter"; }, 1500);
      return;
    }
    if ((id = t.dataset.undo)) remove(id);
    if ((id = t.dataset.nope)) { hideJob(id, t.closest(".card")); return; }
    if ((id = t.dataset.unhide)) { delete HID[id]; saveHid(); $("#toast").hidden = true; reflow(renderJobs); return; }
    if ((id = t.dataset.del)) { saveManual(manualJobs().filter(function (j) { return j.id !== id; })); renderJobs(); }
    if ((id = t.dataset.follow || t.dataset.followed) && live(id)) {
      var it = live(id);
      it.followup = todayIso();
      it.notes = (it.notes || []).concat([{ d: todayIso(), t: "Follow-up sent" }]);
      var fk = id;
      setTimeout(function () { touch(fk); }, 50);
    }
  });
  document.addEventListener("change", function (e) {
    var t = e.target, id, it;
    if ((id = t.dataset.stage) && (it = live(id))) {
      it.stage = t.value;
      it.notes = (it.notes || []).concat([{ d: todayIso(), t: "Stage changed to " + t.value }]);
      touch(id);
    }
    if ((id = t.dataset.date) && (it = live(id)) && t.value) { it.date = t.value; touch(id); }
  });
  document.addEventListener("submit", function (e) {
    var f = e.target, id, it;
    if ((id = f.dataset.note)) {
      e.preventDefault();
      var v = f.querySelector("input").value.trim();
      if (v && (it = live(id))) { it.notes = (it.notes || []).concat([{ d: todayIso(), t: v }]); touch(id); }
    }
  });
  ["#q", "#fitOnly", "#hideApplied", "#showHidden", "#sortBy"].forEach(function (s) { $(s).addEventListener("input", renderJobs); });
  ["#clTitle", "#clCompany", "#clDesc"].forEach(function (s) { $(s).addEventListener("input", renderLetter); });
  $("#clChips").addEventListener("change", function (e) { var id = e.target.dataset.chip; if (id) { CL.off[id] = !e.target.checked; renderLetter(); } });
  $("#stageFilter").addEventListener("change", renderTracker);

  $("#addForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = new FormData(e.target), exp = String(f.get("exp") || "").match(/(\d+)\D*(\d+)?/);
    var lo = exp ? +exp[1] : null;
    var j = {
      id: "m" + Date.now(), manual: true, source: f.get("source"), title: f.get("title"), company: f.get("company"),
      url: f.get("url") || null, email: f.get("email") || null, deadline: f.get("deadline") || null,
      exp_min: lo, exp_max: exp && exp[2] ? +exp[2] : null, level: lo == null ? "unknown" : lo <= 2 ? "fit" : "senior",
      first_seen: new Date().toISOString()
    };
    var list = manualJobs(); list.unshift(j); saveManual(list);
    e.target.reset();
    document.querySelector('.tab[data-tab="jobs"]').click();
    renderJobs();
  });

  $("#appForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = new FormData(e.target);
    var note = String(f.get("note") || "").trim();
    add("app:" + Date.now(), { company: f.get("company"), role: f.get("role"), email: f.get("email"), url: f.get("url") },
      { stage: f.get("stage"), date: f.get("date") || todayIso(), notes: note ? [{ d: todayIso(), t: note }] : [] });
    e.target.reset();
  });

  $("#ghForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = $("#ghToken").value.trim();
    if (!v) return;
    GH.token = v; GH.gist = "";
    localStorage.setItem("ghToken", v); localStorage.removeItem("ghGist");
    $("#ghToken").value = "";
    connect();
  });
  $("#ghDisconnect").addEventListener("click", function () {
    GH.token = ""; GH.gist = "";
    localStorage.removeItem("ghToken"); localStorage.removeItem("ghGist");
    setSync("local");
  });

  migrate();
  function renderCvSetup() {
    $("#cvConnected").hidden = !cvToken(); $("#cvNotConnected").hidden = !!cvToken();
  }
  renderSources(); renderAll(); renderLetter(); renderCvSetup();
  connect();
})();

// click ripple on buttons and tabs
document.addEventListener("pointerdown", function (e) {
  var b = e.target.closest && e.target.closest(".btn, .tab");
  if (!b || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height);
  var s = document.createElement("span");
  s.className = "ripple";
  s.style.width = s.style.height = d + "px";
  s.style.left = (e.clientX - r.left - d / 2) + "px";
  s.style.top = (e.clientY - r.top - d / 2) + "px";
  b.appendChild(s);
  setTimeout(function () { s.remove(); }, 600);
});
