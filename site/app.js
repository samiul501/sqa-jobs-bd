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

  function renderJobs() {
    var q = $("#q").value.trim().toLowerCase();
    var fitOnly = $("#fitOnly").checked, hideApplied = $("#hideApplied").checked;
    var now = new Date(); now.setHours(0, 0, 0, 0);
    JOBS = {};
    var list = allJobs().filter(function (j) {
      JOBS[jobKey(j)] = j;
      var dl = parseDate(j.deadline);
      if (dl && dl < now) return false;
      if (fitOnly && j.level === "senior") return false;
      if (hideApplied && live(jobKey(j))) return false;
      return !q || (j.title + " " + j.company).toLowerCase().indexOf(q) >= 0;
    });
    $("#cJobs").textContent = list.length;
    $("#empty").hidden = list.length > 0;
    $("#jobList").innerHTML = list.map(card).join("");
  }

  function card(j) {
    var k = jobKey(j), label = statusLabel(k);
    var isNew = j.first_seen && (Date.now() - new Date(j.first_seen)) < 48 * 3600 * 1000;
    var lvl = j.level === "fit" ? '<span class="tag fit">Junior-friendly</span>' : j.level === "senior" ? '<span class="tag senior">Senior</span>' : "";
    var actions = "";
    if (j.email) actions += '<a class="btn" target="_blank" rel="noopener" data-apply="' + esc(k) + '" href="' + esc(gmailUrl(j.email, subjectFor(j.title), j.company)) + '">Apply by Email</a>';
    if (j.url) actions += '<a class="btn ' + (j.email ? "ghost" : "") + '" target="_blank" rel="noopener" ' + (j.email ? "data-view" : "data-apply") + '="' + esc(k) + '" href="' + esc(j.url) + '">' + (j.email ? "View post" : "Apply on site") + "</a>";
    actions += label
      ? '<span class="ok">&#10004; ' + esc(label) + '</span> <button class="linkish" data-undo="' + esc(k) + '">undo</button>'
      : '<button class="linkish" data-mark="' + esc(k) + '">mark applied</button>';
    if (j.manual) actions += ' <button class="linkish" data-del="' + esc(j.id) + '">delete</button>';
    return '<article class="card' + (label ? " applied" : "") + '">' + (isNew ? '<span class="new">NEW</span>' : "") +
      "<h3>" + esc(j.title) + '</h3><div class="company">' + esc(j.company) + "</div>" +
      '<div class="meta"><span class="tag">' + esc(expText(j)) + "</span>" + lvl +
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
    return Object.keys(TR.items).filter(function (k) { return live(k); }).map(function (k) { var it = TR.items[k]; it._k = k; return it; });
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
      setTimeout(function () { add(id, metaFor(id)); }, 50);
    }
    if ((id = t.dataset.undo)) remove(id);
    if ((id = t.dataset.del)) { saveManual(manualJobs().filter(function (j) { return j.id !== id; })); renderJobs(); }
    if ((id = t.dataset.follow || t.dataset.followed) && live(id)) {
      var it = live(id);
      it.followup = todayIso();
      it.notes = (it.notes || []).concat([{ d: todayIso(), t: "Follow-up sent" }]);
      setTimeout(function () { touch(id); }, 50);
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
  ["#q", "#fitOnly", "#hideApplied"].forEach(function (s) { $(s).addEventListener("input", renderJobs); });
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
  renderSources(); renderAll();
  connect();
})();
