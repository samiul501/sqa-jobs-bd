(function () {
  "use strict";
  var ACCOUNT = "samiul20207@gmail.com";
  var CV_URL = "https://samiul501.github.io/MyPortfolio/Samiul_Islam_SQA_Engineer_CV.pdf";
  var DATA = window.JOBS_DATA || { jobs: [], status: [], updated: null };
  var COMPANIES = window.COMPANIES || [];

  // ---------- helpers ----------
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function today() { return new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
  var SAVED = window.APPLIED || {};
  var BYID = {};
  (window.JOBS_DATA && window.JOBS_DATA.jobs || []).forEach(function (j) { if (j.url && SAVED[j.url]) BYID[j.id] = SAVED[j.url]; });
  function getApplied(k) { return localStorage.getItem("applied:" + k) || SAVED[k] || BYID[k] || null; }
  function setApplied(k, on) { on ? localStorage.setItem("applied:" + k, today()) : localStorage.removeItem("applied:" + k); }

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
  function gmailUrl(to, subject, company) {
    var p = new URLSearchParams({ authuser: ACCOUNT, view: "cm", fs: "1", to: to, su: subject, body: body(company) });
    return "https://mail.google.com/mail/?" + p.toString().replace(/\+/g, "%20");
  }
  function subjectFor(title) {
    return "Application for " + (title || "SQA Engineer").replace(/^career[-\s]*/i, "").trim() + " – Samiul Islam";
  }
  function parseDate(s) {
    if (!s) return null;
    var d = new Date(s);
    return isNaN(d) ? null : d;
  }
  function expText(j) {
    if (j.exp_min == null) return "Experience not stated";
    return j.exp_max != null ? j.exp_min + "–" + j.exp_max + " yrs" : j.exp_min + "+ yrs";
  }

  // ---------- jobs ----------
  function manualJobs() { try { return JSON.parse(localStorage.getItem("manualJobs") || "[]"); } catch (e) { return []; } }
  function saveManual(list) { localStorage.setItem("manualJobs", JSON.stringify(list)); }

  function allJobs() {
    return manualJobs().concat(DATA.jobs || []);
  }

  function renderJobs() {
    var q = $("#q").value.trim().toLowerCase();
    var fitOnly = $("#fitOnly").checked, hideApplied = $("#hideApplied").checked;
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var list = allJobs().filter(function (j) {
      var dl = parseDate(j.deadline);
      if (dl && dl < now) return false;
      if (fitOnly && j.level === "senior") return false;
      if (hideApplied && getApplied(j.id)) return false;
      return !q || (j.title + " " + j.company).toLowerCase().indexOf(q) >= 0;
    });
    $("#cJobs").textContent = list.length;
    $("#empty").hidden = list.length > 0;
    $("#jobList").innerHTML = list.map(card).join("");
  }

  function card(j) {
    var applied = getApplied(j.id);
    var isNew = j.first_seen && (Date.now() - new Date(j.first_seen)) < 48 * 3600 * 1000;
    var lvl = j.level === "fit" ? '<span class="tag fit">Junior-friendly</span>' : j.level === "senior" ? '<span class="tag senior">Senior</span>' : "";
    var actions = "";
    if (j.email) actions += '<a class="btn" target="_blank" rel="noopener" data-apply="' + esc(j.id) + '" href="' + esc(gmailUrl(j.email, subjectFor(j.title), j.company)) + '">Apply by Email</a>';
    if (j.url) actions += '<a class="btn ' + (j.email ? "ghost" : "") + '" target="_blank" rel="noopener" ' + (j.email ? "data-view" : "data-open") + '="' + esc(j.id) + '" href="' + esc(j.url) + '">' + (j.email ? "View post" : "Apply on site") + "</a>";
    actions += applied
      ? '<span class="ok">&#10004; Applied ' + esc(applied) + '</span> <button class="linkish" data-undo="' + esc(j.id) + '">undo</button>'
      : '<button class="linkish" data-mark="' + esc(j.id) + '">mark applied</button>';
    if (j.manual) actions += ' <button class="linkish" data-del="' + esc(j.id) + '">delete</button>';
    return '<article class="card' + (applied ? " applied" : "") + '">' + (isNew ? '<span class="new">NEW</span>' : "") +
      "<h3>" + esc(j.title) + '</h3><div class="company">' + esc(j.company) + "</div>" +
      '<div class="meta"><span class="tag">' + esc(expText(j)) + "</span>" + lvl +
      (j.deadline ? '<span class="tag dl">Deadline: ' + esc(j.deadline) + "</span>" : "") +
      (j.location ? '<span class="tag">' + esc(j.location) + "</span>" : "") +
      '<span class="tag">via ' + esc(j.source) + "</span></div>" +
      (j.email ? '<div class="muted" style="font-size:12px">' + esc(j.email) + "</div>" : "") +
      '<div class="actions">' + actions + "</div></article>";
  }

  // ---------- HR emails ----------
  function renderHr() {
    var pending = 0;
    $("#hrRows").innerHTML = COMPANIES.map(function (c) {
      var key = c.email, d = getApplied(key) || (c.applied ? "earlier" : null);
      if (!d && !c.bounced) pending++;
      var st = c.bounced ? '<span class="bad">&#10008; Bounced</span>'
        : d ? '<span class="ok">&#10004; Applied ' + esc(d === "earlier" ? "" : d) + "</span>" +
          (c.applied ? "" : ' <button class="linkish" data-hrundo="' + esc(key) + '">undo</button>')
        : "Not yet";
      var btn = c.bounced ? "" : '<a class="btn small" target="_blank" rel="noopener" data-hr="' + esc(key) + '" href="' +
        esc(gmailUrl(c.email, c.subject || "Application for SQA Engineer – Samiul Islam (ERP/POS Testing, API & Automation)", c.company)) + '">Apply by Email</a>';
      return '<tr class="' + (c.bounced ? "bounce" : d ? "done" : "") + '"><td><b>' + esc(c.company) + "</b><br><small>" +
        esc(c.verified ? "Verified" : "Unverified") + " · " + esc(c.source) + "</small></td><td>" + esc(c.email) + "</td><td>" + st + "</td><td>" + btn + "</td></tr>";
    }).join("");
    $("#cHr").textContent = pending;
  }

  // ---------- portals ----------
  function renderPortals() {
    var list = window.PORTALS || [];
    $("#cPortals").textContent = list.length;
    $("#portalRows").innerHTML = list.map(function (p) {
      var k = "portal:" + p.company, d = getApplied(k);
      var open = /open now/i.test(p.note);
      return '<tr class="' + (d ? "done" : "") + '"><td><b>' + esc(p.company) + "</b>" + (open ? ' <span class="new" style="position:static">OPEN</span>' : "") +
        "</td><td>" + esc(p.type) + "</td><td>" + esc(p.note) + "</td><td>" +
        '<a class="btn small" target="_blank" rel="noopener" data-portal="' + esc(k) + '" href="' + esc(p.url) + '">Open portal</a> ' +
        (d ? '<span class="ok">&#10004; ' + esc(d) + '</span> <button class="linkish" data-pundo="' + esc(k) + '">undo</button>'
           : '<button class="linkish" data-pmark="' + esc(k) + '">mark applied</button>') + "</td></tr>";
    }).join("");
  }

  // ---------- sources ----------
  function renderSources() {
    $("#srcRows").innerHTML = (DATA.status || []).map(function (s) {
      return "<tr><td>" + esc(s.source) + "</td><td>" + (s.ok ? '<span class="ok">OK</span>' : '<span class="bad">Failed</span> <small>' + esc(s.error || "") + "</small>") + "</td><td>" + s.count + "</td></tr>";
    }).join("");
    $("#updated").textContent = DATA.updated ? "Updated " + new Date(DATA.updated).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "No data yet";
  }

  // ---------- events ----------
  document.addEventListener("click", function (e) {
    var t = e.target, id;
    if (t.classList.contains("tab")) {
      document.querySelectorAll(".tab").forEach(function (b) { b.classList.toggle("active", b === t); });
      document.querySelectorAll(".panel").forEach(function (p) { p.classList.toggle("active", p.id === t.dataset.tab); });
      return;
    }
    if ((id = t.dataset.apply)) { if (!getApplied(id)) setApplied(id, true); setTimeout(renderJobs, 50); }
    if ((id = t.dataset.open) && !getApplied(id)) { setApplied(id, true); setTimeout(renderJobs, 50); }
    if ((id = t.dataset.portal) && !getApplied(id)) { setApplied(id, true); setTimeout(renderPortals, 50); }
    if ((id = t.dataset.mark)) { setApplied(id, true); renderJobs(); }
    if ((id = t.dataset.undo)) { setApplied(id, false); renderJobs(); }
    if ((id = t.dataset.del)) { saveManual(manualJobs().filter(function (j) { return j.id !== id; })); renderJobs(); }
    if ((id = t.dataset.hr)) { if (!getApplied(id)) setApplied(id, true); setTimeout(renderHr, 50); }
    if ((id = t.dataset.hrundo)) { setApplied(id, false); renderHr(); }
    if ((id = t.dataset.pmark)) { setApplied(id, true); renderPortals(); }
    if ((id = t.dataset.pundo)) { setApplied(id, false); renderPortals(); }
  });
  ["#q", "#fitOnly", "#hideApplied"].forEach(function (s) { $(s).addEventListener("input", renderJobs); });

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

  renderSources(); renderJobs(); renderHr(); renderPortals();
})();
