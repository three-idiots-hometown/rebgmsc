/* Diamond Agent — REBMSC school assistant. Local answers work offline;
   open questions may use the school AI proxy. No keys in this file. */
(function () {
  "use strict";
  var store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
  
  var BASE = window.SITE_BASE || "";
  var PROXY = "https://script.google.com/macros/s/AKfycbzMQ882GMpSOR7CbgEPPplAbYvP3JmBB4bc9Ol64pS34EqQLQoUEYT8w6oVyzjphTQFHQ/exec";
  var D = window.SCHOOL_DATA || {};
  var GEM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l4 6-9 12L3 9l4-6Z"/><path d="M3 9h18M12 21 8.5 9 12 3l3.5 6L12 21" fill="none" stroke="#fff" stroke-width="1"/></svg>';
  var ICON = {
    close: '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg>',
    send: '<svg viewBox="0 0 24 24"><path d="M4 12 20 4l-5 16-3.5-6.5L4 12Z"/></svg>',
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    spk: '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6l-5 4H4Z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6l-5 4H4Z"/><path d="m16 9 6 6M22 9l-6 6"/></svg>'
  };
  var PAGES = {
    home: ["হোম", "index.html"], about: ["পরিচিতি", "pages/about.html"],
    facilities: ["সুবিধাসমূহ", "pages/facilities.html"], principal: ["অধ্যক্ষের বাণী", "pages/principal.html"],
    teachers: ["শিক্ষক", "pages/teachers.html"], staff: ["কর্মচারী", "pages/staff.html"],
    students: ["শিক্ষার্থী", "pages/students.html"], notices: ["নোটিশ", "pages/notices.html"],
    results: ["ফলাফল", "pages/results.html"], admission: ["ভর্তি", "pages/admission.html"],
    payment: ["পেমেন্ট", "pages/payment.html"], materials: ["পাঠ্য উপকরণ", "pages/materials.html"],
    academic: ["একাডেমিক", "pages/academic.html"], gallery: ["গ্যালারি", "pages/gallery.html"],
    charter: ["নাগরিক সনদ", "pages/charter.html"], faq: ["সাধারণ জিজ্ঞাসা", "pages/faq.html"],
    contact: ["যোগাযোগ", "pages/contact.html"], developer: ["ওয়েব ডেভেলপার", "habib-profile.html"]
  };
  function url(id) { return BASE + PAGES[id][1]; }
  function link(id, label) { return '<a href="' + url(id) + '">' + (label || PAGES[id][0]) + " পেজ</a>"; }

  var fab = document.createElement("button");
  fab.className = "da-fab"; fab.setAttribute("aria-label", "Diamond Agent খুলুন");
  fab.innerHTML = GEM + '<span class="ping"></span>';
  var label = document.createElement("div");
  label.className = "da-label"; label.textContent = "💎 Diamond Agent";
  var panel = document.createElement("div");
  panel.className = "da-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Diamond Agent চ্যাট");
  panel.innerHTML =
    '<div class="da-head"><span class="gem">' + GEM + "</span><div><h3>Diamond Agent</h3>" +
    "<small>REBMSC স্কুল সহকারী · অনলাইনে আছি</small></div>" +
    '<div class="acts"><button id="daSpk" aria-label="ভয়েস চালু/বন্ধ">' + ICON.mute + "</button>" +
    '<button id="daClose" aria-label="বন্ধ করুন">' + ICON.close + "</button></div></div>" +
    '<div class="da-msgs" id="daMsgs"></div>' +
    '<div class="da-chips" id="daChips"></div>' +
    '<form class="da-form" id="daForm"><input id="daInput" type="text" placeholder="প্রশ্ন লিখুন… যেমন: ভর্তি কবে?" autocomplete="off">' +
    '<button type="button" class="da-mic" id="daMic" aria-label="ভয়েসে বলুন" style="display:none">' + ICON.mic + "</button>" +
    '<button type="submit" class="da-send" aria-label="পাঠান">' + ICON.send + "</button></form>";
  document.body.appendChild(fab);
  document.body.appendChild(label);
  document.body.appendChild(panel);

  var msgs = panel.querySelector("#daMsgs");
  var input = panel.querySelector("#daInput");
  var history = [];
  var speakOn = store.get("rebmsc-da-voice") === "1";
  var spkBtn = panel.querySelector("#daSpk");
  function paintSpk() { spkBtn.innerHTML = speakOn ? ICON.spk : ICON.mute; }
  paintSpk();
  spkBtn.addEventListener("click", function () {
    speakOn = !speakOn;
    store.set("rebmsc-da-voice", speakOn ? "1" : "0");
    paintSpk();
    if (!speakOn && window.speechSynthesis) speechSynthesis.cancel();
  });
  function speak(text) {
    if (!speakOn || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text.replace(/<[^>]+>/g, ""));
    u.lang = "bn-BD"; u.rate = 0.95;
    speechSynthesis.speak(u);
  }
  function addMsg(html, who) {
    var div = document.createElement("div");
    div.className = "da-msg " + who;
    div.innerHTML = html;
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
    return div;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  var CHIPS = ["নোটিশ দেখাও", "ভর্তি তথ্য", "ফলাফল কোথায়?", "শিক্ষক কতজন?", "পেমেন্ট কীভাবে?", "যোগাযোগ", "EIIN কত?", "অধ্যক্ষ কে?"];
  var chipsEl = panel.querySelector("#daChips");
  chipsEl.innerHTML = CHIPS.map(function (c) { return "<button type=\"button\">" + c + "</button>"; }).join("");
  chipsEl.addEventListener("click", function (e) {
    if (e.target.tagName === "BUTTON") ask(e.target.textContent);
  });

  var greeted = false;
  function toggle(open) {
    panel.classList.toggle("open", open);
    label.style.display = open ? "none" : "";
    if (open && !greeted) {
      greeted = true;
      addMsg("আসসালামু আলাইকুম! 💎 আমি <b>Diamond Agent</b>, রাজশাহী শিক্ষা বোর্ড সরকারি মডেল স্কুল এন্ড কলেজের সহকারী।\nনোটিশ, ভর্তি, ফলাফল, শিক্ষক, পেমেন্ট — যা জানতে চান জিজ্ঞেস করুন। কোনো পেজে যেতে চাইলে বলুন, যেমন: “শিক্ষক পেজে যাও”।", "bot");
    }
    if (open) setTimeout(function () { input.focus(); }, 80);
  }
  fab.addEventListener("click", function () { toggle(!panel.classList.contains("open")); });
  panel.querySelector("#daClose").addEventListener("click", function () { toggle(false); });

  /* ---- local brain ---- */
  function has(q, words) { return words.some(function (w) { return q.indexOf(w) > -1; }); }
  function navTarget(q) {
    var map = [
      ["home", ["হোম", "home", "মূল পেজ"]], ["notices", ["নোটিশ", "notice"]],
      ["results", ["ফলাফল", "রেজাল্ট", "result"]], ["admission", ["ভর্তি", "admission"]],
      ["payment", ["পেমেন্ট", "বেতন", "ফি", "payment"]], ["teachers", ["শিক্ষক", "teacher"]],
      ["staff", ["কর্মচারী", "staff"]], ["students", ["শিক্ষার্থী", "ছাত্র", "student"]],
      ["principal", ["অধ্যক্ষ", "principal"]], ["about", ["পরিচিতি", "about", "ইতিহাস"]],
      ["facilities", ["সুবিধা", "লাইব্রেরি", "ল্যাব", "facilit"]], ["materials", ["সিলেবাস", "রুটিন", "ইউনিফর্ম", "উপকরণ", "material"]],
      ["academic", ["একাডেমিক", "পরীক্ষা পদ্ধতি", "academic"]], ["gallery", ["গ্যালারি", "ছবি", "gallery"]],
      ["charter", ["নাগরিক সনদ", "charter"]], ["faq", ["জিজ্ঞাসা", "faq"]],
      ["contact", ["যোগাযোগ", "ঠিকানা", "contact"]], ["developer", ["ডেভেলপার", "হাবিব", "developer", "habib"]]
    ];
    for (var i = 0; i < map.length; i++) if (has(q, map[i][1])) return map[i][0];
    return null;
  }
  function localAnswer(raw) {
    var q = raw.toLowerCase().trim();
    var goWords = has(q, ["যাও", "খোল", "খুলুন", "নিয়ে যাও", "দেখাও পেজ", "পেজে", "go to", "open"]);
    var target = navTarget(q);
    if (goWords && target) {
      setTimeout(function () { window.location.href = url(target); }, 900);
      return "ঠিক আছে! 🚀 <b>" + PAGES[target][0] + "</b> পেজে নিয়ে যাচ্ছি…";
    }
    if (has(q, ["আসসালামু", "হ্যালো", "হাই", "hello", "hi"])) return "ওয়ালাইকুম আসসালাম! 😊 কেমন আছেন? স্কুলের কোন তথ্য লাগবে বলুন — নোটিশ, ভর্তি, ফলাফল, শিক্ষক সব বলতে পারি।";
    if (has(q, ["eiin", "ইআইআইএন"])) return "প্রতিষ্ঠানের <b>EIIN: 134670</b>। School Code: 2400, College Code: 1701।";
    if (has(q, ["প্রতিষ্ঠা", "কবে তৈরি", "কত সালে", "established"])) return "প্রতিষ্ঠানটি <b>২০১০ সালে</b> প্রতিষ্ঠিত; সরকারিকরণ ১৮ সেপ্টেম্বর ২০১৭। বিস্তারিত " + link("about") + "এ আছে।";
    if (has(q, ["শ্রেণি", "ক্লাস", "class"])) return "এখানে <b>প্রথম থেকে দ্বাদশ শ্রেণি</b> (১ম–১২শ) পর্যন্ত পাঠদান হয় — স্কুল ও কলেজ শাখা একসাথে।";
    if (has(q, ["ঠিকানা", "কোথায়", "address", "অবস্থিত"])) return "ঠিকানা: <b>Airport Road, Shalbagan, Rajshahi-6203</b>। মানচিত্র ও দিকনির্দেশনা " + link("contact") + "এ পাবেন।";
    if (has(q, ["ফোন", "মোবাইল", "নম্বর", "phone", "কল"])) return "ফোন: <b><a href=\"tel:+8801309134670\">01309134670</a></b> · ইমেইল: <a href=\"mailto:principal2.rebmsc@gmail.com\">principal2.rebmsc@gmail.com</a>";
    if (has(q, ["ইমেইল", "email", "মেইল"])) return "ইমেইল: <a href=\"mailto:principal2.rebmsc@gmail.com\">principal2.rebmsc@gmail.com</a> · ফোন: 01309134670";
    if (has(q, ["অধ্যক্ষ", "principal"])) return "অধ্যক্ষ: <b>Professor D. SAHADAT HOSSAIN SARKER</b>। পরিচিতি " + link("principal") + "এ দেখুন।";
    if (has(q, ["নোটিশ", "notice", "ঘোষণা"])) {
      var list = (D.NOTICES || []).slice(0, 4).map(function (n) { return "• " + n.t + " (" + n.date.replace("প্রকাশ: ", "") + ")"; }).join("\n");
      return "সাম্প্রতিক নোটিশ:\n" + list + "\nসব নোটিশ " + link("notices") + "এ, আর পুরো তালিকা <a target=\"_blank\" rel=\"noopener\" href=\"https://www.rebmsc.edu.bd/Notice/AllNotice\">অফিসিয়াল নোটিশ বোর্ডে</a>।";
    }
    if (has(q, ["শিক্ষক", "teacher"])) return "শিক্ষক তালিকায় মোট <b>৬৪ জন</b> শিক্ষক আছেন। নাম লিখে খুঁজতে বা পদবি অনুযায়ী দেখতে " + link("teachers") + "এ যান। ছবিসহ অফিসিয়াল তালিকা: <a target=\"_blank\" rel=\"noopener\" href=\"https://rsbgmsc.college.gov.bd/views/teacher-list-faculty/-/\">এখানে</a>।";
    if (has(q, ["কর্মচারী", "staff"])) return "অফিসিয়াল তথ্যে মোট <b>২৪ জন</b> কর্মচারী। নাম-পদবি " + link("staff") + "এ দেখুন।";
    if (has(q, ["ভর্তি", "admission"])) return "ভর্তির ধাপ ও তথ্য " + link("admission") + "এ সাজানো আছে। অনলাইন আবেদন অফিসিয়াল পোর্টালে: <a target=\"_blank\" rel=\"noopener\" href=\"https://epanel.rebmsc.edu.bd/admission/Home\">ভর্তি পোর্টাল</a>। নির্দিষ্ট তারিখ/আসনের তথ্য নোটিশ বোর্ডে ঘোষণা হয় — আমি অনুমান করে তারিখ বলি না।";
    if (has(q, ["ফলাফল", "রেজাল্ট", "মার্কশিট", "result"])) return "ফলাফল দেখতে " + link("results") + "এ যান, অথবা সরাসরি অফিসিয়াল পোর্টালে Student ID দিয়ে দেখুন: <a target=\"_blank\" rel=\"noopener\" href=\"https://epanel.rebmsc.edu.bd/PublicResults?type=main\">Current Result</a>।";
    if (has(q, ["পেমেন্ট", "বেতন", "ফি", "বকেয়া", "payment", "টাকা"])) return "বকেয়া ও ফি পরিশোধ অফিসিয়াল পোর্টালে হয়: <a target=\"_blank\" rel=\"noopener\" href=\"https://epanel.rebmsc.edu.bd/educarepay/Home\">পেমেন্ট পোর্টাল</a>। ধাপগুলো " + link("payment") + "এ আছে। ফির পরিমাণ আমি অনুমান করে বলি না — পোর্টালে Student ID দিলেই সঠিক বকেয়া দেখাবে।";
    if (has(q, ["সিলেবাস", "রুটিন", "ইউনিফর্ম", "উপকরণ", "বই"])) return "HSC সিলেবাস (২০২২–২৩ থেকে ২০২৬–২৭ শিক্ষাবর্ষ), ক্লাস রুটিনের কাঠামো ও ইউনিফর্মের তথ্য " + link("materials") + "এ আছে।";
    if (has(q, ["লাইব্রেরি", "ল্যাব", "সুবিধা", "ভবন"])) return "লাইব্রেরিতে প্রায় <b>১০,০০০+</b> বই, কম্পিউটার ও বিজ্ঞান ল্যাব, মাল্টিমিডিয়া ক্লাসরুম, শহীদ মিনারসহ সব সুবিধা " + link("facilities") + "এ দেখুন।";
    if (has(q, ["ছবি", "গ্যালারি", "gallery"])) return "ক্যাম্পাসের ছবি " + link("gallery") + "তে বড় করে দেখতে পারবেন।";
    if (has(q, ["যোগাযোগ", "contact"])) return "যোগাযোগ: Airport Road, Shalbagan, Rajshahi-6203 · ফোন <a href=\"tel:+8801309134670\">01309134670</a> · ইমেইল principal2.rebmsc@gmail.com। মানচিত্র " + link("contact") + "এ।";
    if (has(q, ["ডেভেলপার", "কে বানিয়েছে", "হাবিব", "developer"])) return "এই ওয়েবসাইটের ডেভেলপার <b>Habibur Rahman Habib</b>। তাঁর পরিচিতি: " + link("developer", "ডেভেলপার পেজ") + "।";
    if (has(q, ["অফিসিয়াল", "official"])) return "অফিসিয়াল ওয়েবসাইট: <a target=\"_blank\" rel=\"noopener\" href=\"https://www.rebmsc.edu.bd/\">www.rebmsc.edu.bd</a>। এটি শিক্ষার্থীদের উদ্যোগে তৈরি ওয়েবসাইট; অফিসিয়াল তথ্যের জন্য অফিসিয়াল সাইটই চূড়ান্ত।";
    if (has(q, ["ধন্যবাদ", "thanks", "thank"])) return "আপনাকেও ধন্যবাদ! 😊 আর কিছু জানতে চাইলে জিজ্ঞেস করুন।";
    if (has(q, ["তুমি কে", "তোমার নাম", "কে তুমি"])) return "আমি <b>Diamond Agent</b> 💎 — এই স্কুলের ডিজিটাল সহকারী। নোটিশ, ভর্তি, ফলাফল, শিক্ষক, পেমেন্টসহ সব তথ্যে সাহায্য করি।";
    return null;
  }

  var SYSTEM = "তুমি Diamond Agent, রাজশাহী শিক্ষা বোর্ড সরকারি মডেল স্কুল এন্ড কলেজ (REBMSC)-এর বন্ধুসুলভ স্কুল সহকারী। বাংলায় ছোট, স্পষ্ট উত্তর দাও। জানা তথ্য: EIIN 134670, প্রতিষ্ঠা ২০১০, শ্রেণি ১ম-১২শ, ঠিকানা Airport Road Shalbagan Rajshahi-6203, ফোন 01309134670, ইমেইল principal2.rebmsc@gmail.com, অধ্যক্ষ Professor D. SAHADAT HOSSAIN SARKER, শিক্ষক ৬৪ জন, কর্মচারী ২৪ জন, লাইব্রেরিতে ১০,০০০+ বই। কোনো শিক্ষার্থীর ব্যক্তিগত তথ্য, ফলাফল, ফির পরিমাণ বা তারিখ কখনো বানিয়ে বলবে না; না জানলে অফিসিয়াল ওয়েবসাইট rebmsc.edu.bd বা ফোনে যোগাযোগ করতে বলবে।";

  function askAI(question) {
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
    var hist = history.slice(-6).map(function (h) { return h.role + ": " + h.text; }).join("\n");
    return fetch(PROXY, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ question: SYSTEM + "\n\nআগের কথোপকথন:\n" + hist + "\n\nপ্রশ্ন: " + question }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (timer) clearTimeout(timer);
      if (j && j.reply) return String(j.reply);
      throw new Error("empty");
    }).catch(function (e) { if (timer) clearTimeout(timer); throw e; });
  }

  function ask(raw) {
    var q = (raw || "").trim();
    if (!q) return;
    addMsg(esc(q), "user");
    history.push({ role: "ব্যবহারকারী", text: q });
    input.value = "";
    var local = localAnswer(q);
    if (local) {
      var t = addMsg('<span class="da-typing"><i></i><i></i><i></i></span>', "bot");
      setTimeout(function () {
        t.innerHTML = local;
        msgs.scrollTop = msgs.scrollHeight;
        history.push({ role: "Diamond Agent", text: local.replace(/<[^>]+>/g, "") });
        speak(local);
      }, 350);
      return;
    }
    var typing = addMsg('<span class="da-typing"><i></i><i></i><i></i></span>', "bot");
    askAI(q).then(function (reply) {
      typing.textContent = reply;
      history.push({ role: "Diamond Agent", text: reply });
      speak(reply);
    }).catch(function () {
      var fb = "দুঃখিত, এই প্রশ্নের উত্তর আমার কাছে এখন নেই। 🙏 নোটিশ, ভর্তি, ফলাফল, শিক্ষক, পেমেন্ট, যোগাযোগ — এসব জিজ্ঞেস করুন, অথবা ফোন করুন <a href=\"tel:+8801309134670\">01309134670</a> নম্বরে।";
      typing.innerHTML = fb;
      history.push({ role: "Diamond Agent", text: fb.replace(/<[^>]+>/g, "") });
      speak(fb);
    }).then(function () { msgs.scrollTop = msgs.scrollHeight; });
  }
  panel.querySelector("#daForm").addEventListener("submit", function (e) {
    e.preventDefault(); ask(input.value);
  });

  /* voice input */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var mic = panel.querySelector("#daMic");
  if (SR) {
    mic.style.display = "";
    mic.addEventListener("click", function () {
      var rec = new SR();
      rec.lang = "bn-BD"; rec.interimResults = false;
      mic.classList.add("rec");
      rec.onresult = function (e) { ask(e.results[0][0].transcript); };
      rec.onend = function () { mic.classList.remove("rec"); };
      rec.onerror = function () { mic.classList.remove("rec"); };
      try { rec.start(); } catch (err) { mic.classList.remove("rec"); }
    });
  }
})();
