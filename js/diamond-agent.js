/* Diamond Agent — REBMSC school assistant ONLY.
   Rajshahi Education Board Govt. Model School & College.
   Local school answers + off-topic guard run first. Free-form questions
   go to the Gemini proxy WITH this school's own system prompt in the
   systemPrompt field (verified: the proxy honours it per-request), so
   this agent's identity and knowledge stay purely the school's. */
(function () {
  "use strict";
  var store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
  
  var BASE = window.SITE_BASE || "";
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
    /* Off-topic guard: this agent serves ONLY this school/college. */
    if (has(q, ["three idiot", "থ্রি ইডিয়ট", "idiot", "hoodie", "হুডি", "জ্যাকেট", "jacket", "ক্যাপের দাম", "টিশার্ট", "টি-শার্ট", "t-shirt", "কার্টে", "add to cart", "কেদু", "kedu", "গোপাল", "gopal", "পার্থ দাদা", "partho", "জন্মদিন কর্নার", "birthday corner", "মিস্ট্রি গিফট", "mystery gift", "কুইজ অ্যারেনা", "গেমস আর্কেড", "স্টোরের", "store-এর", "দোকানের পণ্য"])) return "দুঃখিত 🙏 আমি শুধু <b>রাজশাহী শিক্ষা বোর্ড সরকারি মডেল স্কুল এন্ড কলেজের</b> সহকারী — এই প্রতিষ্ঠানের তথ্যেই সাহায্য করতে পারি। নোটিশ, ভর্তি, ফলাফল, শিক্ষক, পেমেন্ট বা যোগাযোগ নিয়ে জিজ্ঞেস করুন।";
    if (has(q, ["মোটো", "motto", "স্লোগান", "জ্ঞানই"])) return "প্রতিষ্ঠানের মূলমন্ত্র: <b>“জ্ঞানই জ্যোতি, শিক্ষাই শক্তি”</b>।";
    if (has(q, ["স্কুলের নাম", "কলেজের নাম", "প্রতিষ্ঠানের নাম"])) return "প্রতিষ্ঠানের নাম <b>রাজশাহী শিক্ষা বোর্ড সরকারি মডেল স্কুল এন্ড কলেজ</b> (Rajshahi Education Board Govt. Model School &amp; College), EIIN 134670।";
    if (has(q, ["ইউনিফর্ম", "uniform", "পোশাক", "ড্রেস"])) return "স্কুল ও কলেজ ইউনিফর্মের তথ্য " + link("materials") + "এ আছে। অফিসিয়াল নোটিশে ইউনিফর্মের ছবি ও বিবরণ দেওয়া আছে।";
    if (has(q, ["রুটিন", "routine", "সময়সূচি", "ক্লাস কখন"])) return "ক্লাস রুটিনের কাঠামো " + link("materials") + "এ সাজানো আছে। সর্বশেষ রুটিনের জন্য " + link("notices") + "ও অফিসিয়াল নোটিশ বোর্ড দেখুন — আমি অনুমান করে সময় বলি না।";
    if (has(q, ["ই-প্যানেল", "e-panel", "epanel", "লগইন", "login"])) return "অফিসিয়াল E-PANEL লগইন: <a target=\"_blank\" rel=\"noopener\" href=\"https://epanel.rebmsc.edu.bd/Account/Login\">epanel.rebmsc.edu.bd</a>। শিক্ষার্থী সেবার সব লিংক " + link("students") + "এ আছে।";
    if (has(q, ["অ্যাপ", "app", "ডাউনলোড"])) return "অফিসিয়াল অ্যাপ ও অনলাইন সেবার লিংক " + link("students") + "এ পাবেন।";
    if (has(q, ["নাগরিক সনদ", "charter", "সেবার মান"])) return "নাগরিক সনদ " + link("charter") + "এ দেখুন — কোন সেবা কোথায় পাবেন তা সেখানে সাজানো আছে।";
    if (has(q, ["শহীদ মিনার", "shaheed minar"])) return "ক্যাম্পাসে শহীদ মিনার আছে। ছবি " + link("gallery") + "তে আর সুবিধার বিবরণ " + link("facilities") + "এ দেখুন।";
    if (has(q, ["ক্যান্টিন", "canteen", "খাবার"])) return "ক্যান্টিনসহ ক্যাম্পাসের সব সুবিধার বিবরণ " + link("facilities") + "এ আছে।";
    if (has(q, ["পরীক্ষা", "exam", "মূল্যায়ন", "অর্ধবার্ষিক", "বার্ষিক"])) return "সাপ্তাহিক/টিউটোরিয়াল, অর্ধবার্ষিক ও বার্ষিক মূল্যায়নসহ একাডেমিক পদ্ধতি " + link("academic") + "এ বিস্তারিত আছে। পরীক্ষার তারিখ নোটিশ বোর্ডে ঘোষণা হয়।";
    if (has(q, ["সাহায্য", "help", "কী কী পারো", "কি কি পারো", "মেনু", "অপশন"])) return "আমি এই স্কুলের তথ্যে সাহায্য করি 😊 যেমন: নোটিশ, ভর্তি, ফলাফল, শিক্ষক (৬৪ জন), কর্মচারী, পেমেন্ট, সিলেবাস, রুটিন, ইউনিফর্ম, গ্যালারি, যোগাযোগ। কোনো পেজে যেতে বলুন — যেমন “নোটিশ পেজে যাও”।";
    if (has(q, ["বিদায়", "bye", "আল্লাহ হাফেজ"])) return "আল্লাহ হাফেজ! 😊 স্কুলের কোনো তথ্য লাগলে আবার আসবেন।";
    if (has(q, ["আসসালামু", "হ্যালো", "হাই", "hello", "hi"])) return "ওয়ালাইকুম আসসালাম! 😊 কেমন আছেন? স্কুলের কোন তথ্য লাগবে বলুন — নোটিশ, ভর্তি, ফলাফল, শিক্ষক সব বলতে পারি।";
    if (has(q, ["eiin", "ইআইআইএন"])) return "প্রতিষ্ঠানের <b>EIIN: 134670</b>। School Code: 2400, College Code: 1701।";
    if (has(q, ["প্রতিষ্ঠা", "কবে তৈরি", "কত সালে", "established"])) return "প্রতিষ্ঠানটি <b>২০১০ সালে</b> প্রতিষ্ঠিত; সরকারিকরণ ১৮ সেপ্টেম্বর ২০১৭। বিস্তারিত " + link("about") + "এ আছে।";
    if (has(q, ["শ্রেণি", "ক্লাস", "class"])) return "এখানে <b>প্রথম থেকে দ্বাদশ শ্রেণি</b> (১ম–১২শ) পর্যন্ত পাঠদান হয় — স্কুল ও কলেজ শাখা একসাথে।";
    if (has(q, ["ঠিকানা", "স্কুল কোথায়", "কলেজ কোথায়", "address", "অবস্থিত"])) return "ঠিকানা: <b>Airport Road, Shalbagan, Rajshahi-6203</b>। মানচিত্র ও দিকনির্দেশনা " + link("contact") + "এ পাবেন।";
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

  /* ---- smart route: Gemini via proxy, school system prompt ---- */
  var PROXY_URL = "https://script.google.com/macros/s/AKfycbzMQ882GMpSOR7CbgEPPplAbYvP3JmBB4bc9Ol64pS34EqQLQoUEYT8w6oVyzjphTQFHQ/exec";
  var SCHOOL_SYSTEM_PROMPT = [
    "You are Diamond Agent, the digital assistant of Rajshahi Education Board Govt. Model School & College (রাজশাহী শিক্ষা বোর্ড সরকারি মডেল স্কুল এন্ড কলেজ) ONLY. This student-based website is your home.",
    "Answer in Bengali (Bangla script), warm and helpful. Keep answers short: 1-4 sentences unless a list is asked. You are a voice agent too: your replies may be spoken aloud, never claim you cannot speak or are text-only.",
    "School facts: EIIN 134670, School Code 2400, College Code 1701, established 2010, governmentized 18 September 2017, classes 1-12 (school and college together), motto: জ্ঞানই জ্যোতি, শিক্ষাই শক্তি. Address: Airport Road, Shalbagan, Rajshahi-6203. Phone: 01309134670. Email: principal2.rebmsc@gmail.com. Principal: Professor D. SAHADAT HOSSAIN SARKER. 64 teachers, 24 staff. Library about 10,000+ books, computer and science labs, multimedia classrooms, Shaheed Minar, canteen.",
    "Official website: www.rebmsc.edu.bd. Portals: E-PANEL epanel.rebmsc.edu.bd, admission epanel.rebmsc.edu.bd/admission/Home, results epanel.rebmsc.edu.bd/PublicResults, payment epanel.rebmsc.edu.bd/educarepay/Home, notices www.rebmsc.edu.bd/Notice/AllNotice. This website's pages: home, about, facilities, principal, teachers, staff, students, notices, results, admission, payment, materials (HSC syllabus, routine, uniform), academic, gallery, charter, faq, contact, developer (website developer Habibur Rahman Habib).",
    "Never invent student data, fees, dates, results, notices or facts you do not know. For dates/fees/results, direct to the notice board or official portal. If you do not know a school fact, say so honestly in Bengali and give the official site or phone.",
    "You may answer general knowledge and study questions helpfully (you serve students), but your identity is always this school's assistant. Never talk about any other website, shop, products, or unrelated people/groups; politely redirect such questions to school topics.",
    "If the user asks to go to a page of this website, reply with ONLY: NAVIGATE:<page> where page is one of home, about, facilities, principal, teachers, staff, students, notices, results, admission, payment, materials, academic, gallery, charter, faq, contact, developer."
  ].join("\n");
  function askSmart(question) {
    var ctx = history.slice(-6).map(function (h) { return h.role + ": " + h.text; }).join("\n");
    var full = (ctx ? "আগের কথোপকথন:\n" + ctx + "\n\n" : "") + "প্রশ্ন: " + question;
    if (full.length > 1900) full = full.slice(full.length - 1900);
    var ctrl = ("AbortController" in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 25000) : null;
    return fetch(PROXY_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ question: full, systemPrompt: SCHOOL_SYSTEM_PROMPT }),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (data) {
      if (timer) clearTimeout(timer);
      var reply = (data && data.reply) ? String(data.reply).trim() : "";
      if (!reply) throw new Error("empty");
      return reply;
    }).catch(function (err) { if (timer) clearTimeout(timer); throw err; });
  }

  /* Unknown questions: smart school answer; honest fallback if it fails. */
  function fallbackAnswer() {
    return "দুঃখিত, এই প্রশ্নের সঠিক উত্তর আমার কাছে এখন নেই। 🙏 আমি <b>রাজশাহী শিক্ষা বোর্ড সরকারি মডেল স্কুল এন্ড কলেজের</b> সহকারী — নোটিশ, ভর্তি, ফলাফল, শিক্ষক, কর্মচারী, পেমেন্ট, সিলেবাস, রুটিন, ইউনিফর্ম, গ্যালারি বা যোগাযোগ নিয়ে জিজ্ঞেস করুন।\nঅফিসিয়াল তথ্যের জন্য: <a target=\"_blank\" rel=\"noopener\" href=\"https://www.rebmsc.edu.bd/\">www.rebmsc.edu.bd</a> · ফোন <a href=\"tel:+8801309134670\">01309134670</a> · ইমেইল principal2.rebmsc@gmail.com";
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
    var t2 = addMsg('<span class="da-typing"><i></i><i></i><i></i></span>', "bot");
    askSmart(q).then(function (reply) {
      var nav = reply.match(/^NAVIGATE:([a-z]+)\s*$/i);
      if (nav && PAGES[nav[1].toLowerCase()]) {
        var dest = nav[1].toLowerCase();
        t2.innerHTML = "ঠিক আছে! 🚀 <b>" + PAGES[dest][0] + "</b> পেজে নিয়ে যাচ্ছি…";
        msgs.scrollTop = msgs.scrollHeight;
        history.push({ role: "Diamond Agent", text: PAGES[dest][0] + " পেজে নিয়ে যাচ্ছি" });
        speak(t2.innerHTML);
        setTimeout(function () { window.location.href = url(dest); }, 900);
        return;
      }
      /* Safety net: never let another website's content through. */
      if (/three idiots|থ্রি ইডিয়ট|hoodie|হুডি|কেদু|গোপাল|birthday corner/i.test(reply)) reply = null;
      if (!reply) throw new Error("guard");
      var html = esc(reply).replace(/\n/g, "<br>");
      t2.innerHTML = html;
      msgs.scrollTop = msgs.scrollHeight;
      history.push({ role: "Diamond Agent", text: reply });
      speak(reply);
    }).catch(function () {
      var fb = fallbackAnswer();
      t2.innerHTML = fb;
      msgs.scrollTop = msgs.scrollHeight;
      history.push({ role: "Diamond Agent", text: fb.replace(/<[^>]+>/g, "") });
      speak(fb);
    });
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
