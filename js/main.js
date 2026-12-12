(function () {
  "use strict";
  var store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
  
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var BN = "০১২৩৪৫৬৭৮৯";
  function bn(n) { return String(n).replace(/[0-9]/g, function (d) { return BN[+d]; }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var D = window.SCHOOL_DATA || {};
  var BASE = window.SITE_BASE || "";

  /* theme + font + contrast (persisted) */
  var theme = store.get("rebmsc-theme") ||
    (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  function applyTheme() {
    document.documentElement.dataset.theme = theme;
    var b = $("#themeBtn");
    if (b) b.innerHTML = '<svg class="ic"><use href="#' + (theme === "dark" ? "i-sun" : "i-moon") + '"/></svg>';
    store.set("rebmsc-theme", theme);
  }
  var tb = $("#themeBtn");
  if (tb) tb.addEventListener("click", function () { theme = theme === "dark" ? "light" : "dark"; applyTheme(); });
  applyTheme();

  var fs = parseInt(store.get("rebmsc-fs") || "16", 10);
  function applyFs() { fs = Math.max(14, Math.min(20, fs)); document.documentElement.style.setProperty("--fs", fs + "px"); store.set("rebmsc-fs", String(fs)); }
  applyFs();
  if (store.get("rebmsc-hc") === "1") document.documentElement.classList.add("hc");
  var smart = $("#smartCenter"), smartBtn = $("#smartBtn");
  if (smartBtn && smart) {
    smartBtn.addEventListener("click", function (e) { e.stopPropagation(); smart.classList.toggle("open"); });
    document.addEventListener("click", function (e) { if (!smart.contains(e.target)) smart.classList.remove("open"); });
    $$("[data-fs]", smart).forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.dataset.fs === "+") fs += 1; else if (b.dataset.fs === "-") fs -= 1; else fs = 16;
        applyFs();
      });
    });
    var hcBtn = $("[data-hc]", smart);
    if (hcBtn) {
      hcBtn.classList.toggle("on", document.documentElement.classList.contains("hc"));
      hcBtn.addEventListener("click", function () {
        var on = document.documentElement.classList.toggle("hc");
        hcBtn.classList.toggle("on", on);
        store.set("rebmsc-hc", on ? "1" : "0");
      });
    }
    var thBtn = $("[data-theme-toggle]", smart);
    if (thBtn) thBtn.addEventListener("click", function () { theme = theme === "dark" ? "light" : "dark"; applyTheme(); });
  }

  /* all-pages sheet */
  var sheet = $("#sheet");
  function openSheet() { if (sheet) { sheet.classList.add("open"); document.body.style.overflow = "hidden"; } }
  function closeSheet() { if (sheet) { sheet.classList.remove("open"); document.body.style.overflow = ""; } }
  $$("[data-open-sheet]").forEach(function (b) { b.addEventListener("click", openSheet); });
  $$("[data-close-sheet]").forEach(function (b) { b.addEventListener("click", closeSheet); });
  if (sheet) sheet.addEventListener("click", function (e) { if (e.target === sheet) closeSheet(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeSheet(); closeLB(); } });

  /* reveal + counters */
  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = "1";
    var target = +el.dataset.count, suffix = el.dataset.suffix || "", t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / 1400);
      var v = Math.round(target * (1 - Math.pow(1 - p, 3)));
      el.textContent = bn(v >= 10000 ? v.toLocaleString("en-IN") : v) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          $$("[data-count]", en.target).forEach(countUp);
          if (en.target.hasAttribute("data-count")) countUp(en.target);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.05, rootMargin: "0px 0px 80px 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
    $$("[data-count]").forEach(countUp);
  }

  /* ticker + home notices */
  var NOTICES = D.NOTICES || [];
  var tick = $("#tickerMove");
  if (tick && NOTICES.length) {
    var items = NOTICES.map(function (n) { return "<span>•&nbsp; " + esc(n.t) + "</span>"; }).join("");
    tick.innerHTML = items + items;
  }
  function noticeRow(n) {
    return '<div class="noticeRow reveal in"><div class="dateBox"><b>' + esc(n.d) + "</b><span>" + esc(n.m) + "</span></div>" +
      '<div style="min-width:0"><span class="chip">' + esc(n.cat) + '</span><h3 style="margin-top:5px">' + esc(n.t) +
      "</h3><small>" + esc(n.date) + "</small></div></div>";
  }
  var homeN = $("#homeNotices");
  if (homeN) homeN.innerHTML = NOTICES.slice(0, 4).map(noticeRow).join("");

  /* notices page */
  if ($("#noticeList")) {
    var noticeCat = "সব";
    var cats = ["সব"].concat(NOTICES.map(function (n) { return n.cat; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));
    var renderChips = function () {
      $("#noticeChips").innerHTML = cats.map(function (c) {
        return '<button class="fchip' + (c === noticeCat ? " on" : "") + '" data-ncat="' + esc(c) + '">' + (c === "সব" ? "সব নোটিশ" : esc(c)) + "</button>";
      }).join("");
    };
    var renderNotices = function () {
      var q = ($("#noticeSearch").value || "").trim();
      var list = NOTICES.filter(function (n) { return (noticeCat === "সব" || n.cat === noticeCat) && (!q || n.t.indexOf(q) > -1); });
      $("#noticeCount").textContent = bn(list.length) + "টি নোটিশ দেখানো হচ্ছে";
      $("#noticeList").innerHTML = list.length ? list.map(noticeRow).join("") :
        '<div class="empty card"><svg class="ic"><use href="#i-bell"/></svg><p>এই খোঁজে কোনো নোটিশ পাওয়া যায়নি। অন্য শব্দ লিখে দেখুন, অথবা অফিসিয়াল নোটিশ বোর্ডে দেখুন।</p></div>';
    };
    $("#noticeChips").addEventListener("click", function (e) {
      var b = e.target.closest("[data-ncat]"); if (!b) return;
      noticeCat = b.dataset.ncat; renderChips(); renderNotices();
    });
    $("#noticeSearch").addEventListener("input", renderNotices);
    renderChips(); renderNotices();
  }

  /* teachers page */
  var AV = ["c-green", "c-sky", "c-purple", "c-orange", "c-pink", "c-teal", "c-indigo", "c-red"];
  function initials(n) {
    return n.trim().split(/\s+/).filter(function (x) { return /[A-Za-z]/.test(x[0]); })
      .slice(0, 2).map(function (x) { return x[0]; }).join("").toUpperCase();
  }
  if ($("#teacherGrid")) {
    var TEACHERS = D.TEACHERS || [], teacherRole = "সব";
    var roles = ["সব"].concat(TEACHERS.map(function (t) { return t[1]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));
    var renderTChips = function () {
      $("#teacherChips").innerHTML = roles.map(function (r) {
        return '<button class="fchip' + (r === teacherRole ? " on" : "") + '" data-trole="' + esc(r) + '">' + (r === "সব" ? "সব শিক্ষক" : esc(r)) + "</button>";
      }).join("");
    };
    var renderTeachers = function () {
      var q = ($("#teacherSearch").value || "").trim().toLowerCase();
      var list = TEACHERS.filter(function (t) {
        return (teacherRole === "সব" || t[1] === teacherRole) && (!q || t[0].toLowerCase().indexOf(q) > -1 || t[1].indexOf(q) > -1);
      });
      $("#teacherCount").textContent = bn(list.length) + " জন প্রদর্শিত (মোট " + bn(TEACHERS.length) + " জন)";
      $("#teacherGrid").innerHTML = list.length ? list.map(function (t, i) {
        return '<article class="person" style="animation-delay:' + Math.min(i, 14) * 35 + 'ms"><div class="avatar ' + AV[i % AV.length] + '">' +
          esc(initials(t[0])) + "</div><div style=\"min-width:0\"><b>" + esc(t[0]) + "</b><small>" + esc(t[1]) + "</small></div></article>";
      }).join("") : '<div class="empty card" style="grid-column:1/-1"><svg class="ic"><use href="#i-users"/></svg><p>কোনো শিক্ষক পাওয়া যায়নি। নামের বানান ঠিক করে আবার লিখুন।</p></div>';
    };
    $("#teacherChips").addEventListener("click", function (e) {
      var b = e.target.closest("[data-trole]"); if (!b) return;
      teacherRole = b.dataset.trole; renderTChips(); renderTeachers();
    });
    $("#teacherSearch").addEventListener("input", renderTeachers);
    renderTChips(); renderTeachers();
  }

  /* staff page */
  if ($("#staffGrid")) {
    var STAFF = D.STAFF || [];
    var renderStaff = function () {
      var q = ($("#staffSearch").value || "").trim();
      var list = STAFF.filter(function (s) { return !q || s[0].indexOf(q) > -1 || s[1].indexOf(q) > -1; });
      $("#staffCount").textContent = bn(list.length) + " জন প্রদর্শিত (অফিসিয়াল তথ্যে মোট ২৪ জন)";
      $("#staffGrid").innerHTML = list.length ? list.map(function (s, i) {
        return '<article class="person" style="animation-delay:' + i * 40 + 'ms"><div class="avatar ' + AV[(i + 3) % AV.length] + '">' +
          esc(s[0].replace(/^(মোঃ|মো:|মোছা:|মোসা:|শ্রী)\s*/, "").charAt(0)) +
          "</div><div style=\"min-width:0\"><b>" + esc(s[0]) + "</b><small>" + esc(s[1]) + "</small></div></article>";
      }).join("") : '<div class="empty card" style="grid-column:1/-1"><svg class="ic"><use href="#i-id"/></svg><p>কোনো কর্মচারী পাওয়া যায়নি। অন্য নাম লিখে দেখুন।</p></div>';
    };
    $("#staffSearch").addEventListener("input", renderStaff);
    renderStaff();
  }

  /* facilities / academic / charter / faq from data */
  function featCards(el, rows) {
    if (!el) return;
    el.innerHTML = rows.map(function (f, i) {
      return '<div class="card feat reveal in" style="transition-delay:' + (i % 3 * 70) + 'ms"><div class="fic ' + f[1] +
        '"><svg class="ic"><use href="#' + f[0] + '"/></svg></div><h3>' + esc(f[2]) + "</h3><p>" + esc(f[3]) + "</p></div>";
    }).join("");
  }
  featCards($("#facGrid"), D.FACILITIES || []);
  featCards($("#academicGrid"), D.ACADEMIC || []);
  var charter = $("#charterBody");
  if (charter) charter.innerHTML = (D.CHARTER || []).map(function (r) {
    return "<tr><td><b>" + esc(r[0]) + "</b></td><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td><td>" + esc(r[3]) + "</td></tr>";
  }).join("");
  var faq = $("#faqList");
  if (faq) faq.innerHTML = (D.FAQ || []).map(function (f) {
    return '<details class="faq reveal in"><summary>' + esc(f[0]) + '<svg class="ic"><use href="#i-chev"/></svg></summary><div class="ans">' + esc(f[1]) + "</div></details>";
  }).join("");

  /* ready-for-data forms: professional empty state, official portal buttons */
  function wireLookup(formId, inputId, outId, kind) {
    var form = $(formId); if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = ($(inputId).value || "").trim();
      var out = $(outId);
      var links = {
        result: ["https://epanel.rebmsc.edu.bd/PublicResults?type=main", "অফিসিয়াল ফলাফল পোর্টাল"],
        payment: ["https://epanel.rebmsc.edu.bd/educarepay/Home", "অফিসিয়াল পেমেন্ট পোর্টাল"],
        admission: ["https://epanel.rebmsc.edu.bd/admission/Home", "অফিসিয়াল ভর্তি পোর্টাল"]
      }[kind];
      out.innerHTML = '<div class="empty card"><svg class="ic"><use href="#i-search"/></svg>' +
        "<h3>তথ্য পাওয়া যায়নি</h3><p>" +
        (v ? "“" + esc(v) + "” — " : "") +
        "সঠিক আইডি দিয়ে আবার চেষ্টা করুন অথবা অফিসিয়াল পোর্টালে দেখুন।</p>" +
        '<a class="btn primary" style="margin-top:16px" target="_blank" rel="noopener" href="' + links[0] + '">' + links[1] +
        '<svg class="ic"><use href="#i-ext"/></svg></a></div>';
      out.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }
  wireLookup("#resultForm", "#resRoll", "#resultOut", "result");
  wireLookup("#payForm", "#payId", "#payOut", "payment");
  wireLookup("#admForm", "#admName", "#admOut", "admission");

  /* gallery lightbox */
  var GALLERY = [
    [(window.SCHOOL_IMAGES&&window.SCHOOL_IMAGES.campus)||BASE+"assets/campus.jpg", "ক্যাম্পাস প্রাঙ্গণ", "প্রতিষ্ঠানের সবুজ প্রাঙ্গণ ও শহীদ মিনার।"],
    [(window.SCHOOL_IMAGES&&window.SCHOOL_IMAGES.building)||BASE+"assets/building.jpg", "প্রতিষ্ঠান ভবন", "স্কুল ও কলেজ ভবন, Airport Road, Shalbagan, Rajshahi।"],
    [(window.SCHOOL_IMAGES&&window.SCHOOL_IMAGES.principal)||BASE+"assets/principal.jpg", "অধ্যক্ষ", "Professor D. SAHADAT HOSSAIN SARKER।"],
    [(window.SCHOOL_IMAGES&&window.SCHOOL_IMAGES.logo)||BASE+"assets/logo.jpg", "প্রতিষ্ঠানের লোগো", "REBMSC · জ্ঞানই জ্যোতি · EIIN 134670 · প্রতিষ্ঠা ২০১০।"]
  ];
  var lbIndex = 0, lb = $("#lightbox");
  function showLB() {
    if (!lb) return;
    var g = GALLERY[lbIndex];
    $("#lbImg").src = g[0]; $("#lbImg").alt = g[1];
    $("#lbCap").textContent = g[1] + " — " + g[2] + "  (" + bn(lbIndex + 1) + "/" + bn(GALLERY.length) + ")";
  }
  function openLB(i) { lbIndex = i; showLB(); if (lb) { lb.classList.add("open"); document.body.style.overflow = "hidden"; } }
  function closeLB() { if (lb) { lb.classList.remove("open"); document.body.style.overflow = ""; } }
  function stepLB(d) { lbIndex = (lbIndex + d + GALLERY.length) % GALLERY.length; showLB(); }
  var gal = $("#galGrid");
  if (gal) {
    gal.innerHTML = GALLERY.map(function (g, i) {
      return '<button class="gal reveal in" data-gal="' + i + '"><span class="imgw"><img src="' + g[0] + '" alt="' + esc(g[1]) +
        '" loading="lazy"></span><span class="cap"><h3>' + esc(g[1]) + "</h3><p>" + esc(g[2]) + " ছবিতে চাপ দিলে বড় হবে।</p></span></button>";
    }).join("");
    gal.addEventListener("click", function (e) {
      var b = e.target.closest("[data-gal]"); if (b) openLB(+b.dataset.gal);
    });
  }
  if (lb) {
    $("#lbClose").addEventListener("click", closeLB);
    $("#lbPrev").addEventListener("click", function () { stepLB(-1); });
    $("#lbNext").addEventListener("click", function () { stepLB(1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) closeLB(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "ArrowRight") stepLB(1);
      if (e.key === "ArrowLeft") stepLB(-1);
    });
  }

  /* year */
  $$("[data-year]").forEach(function (el) { el.textContent = bn(new Date().getFullYear()); });
})();
