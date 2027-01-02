/* Store settings — edit this file (products, prices, wilayas, delivery, endpoint) */
window.STORE = {
  brand: "bhb store",
  endpoint: "https://script.google.com/macros/s/AKfycbzaaaYNe6MD1m_eBubEkzojuh8mK5c_4cOmPI7JLNpKj8pAtAaDCso-hVnN2R6iEUCg/exec",
  whatsapp: "213699375796",

  delivery: { home: 600, office: 450, freeFrom: 0, byWilaya: {} },

  /* إعدادات واجهة المتجر v2 — تتعدّل من المنصة (المنتجات ← سطور الصفحة + إعدادات الواجهة) */
  ui: {
    brandPos: "center",
    logo: "logo-bhb.png",
    marqueeOn: true,
    marquee: ["💵 الدفع عند الاستلام", "🚚 التوصيل 58 ولاية", "✅ ما تخلصش قبل ما توصلك"],
    align: "center",
    qtyStepper: true,
    buyAnim: "shine",
    stickyBar: true,
    singlePage: true,
    colors: { brand: "#dd3333", accent: "#dd9830" },
    landing: ["head", "gallery", "price", "offers", "desc", "delivery", "form", "bullets", "trust", "more"]
  },

  /* 58 ولاية: [الرقم, الاسم] — تستعملها كل الصفحات (المتجر، اللوحة، المتابعة، التوصيل) */
  wilayas: [
    [1,"أدرار"],[2,"الشلف"],[3,"الأغواط"],[4,"أم البواقي"],[5,"باتنة"],[6,"بجاية"],[7,"بسكرة"],[8,"بشار"],
    [9,"البليدة"],[10,"البويرة"],[11,"تمنراست"],[12,"تبسة"],[13,"تلمسان"],[14,"تيارت"],[15,"تيزي وزو"],
    [16,"الجزائر"],[17,"الجلفة"],[18,"جيجل"],[19,"سطيف"],[20,"سعيدة"],[21,"سكيكدة"],[22,"سيدي بلعباس"],
    [23,"عنابة"],[24,"قالمة"],[25,"قسنطينة"],[26,"المدية"],[27,"مستغانم"],[28,"المسيلة"],[29,"معسكر"],
    [30,"ورقلة"],[31,"وهران"],[32,"البيض"],[33,"إليزي"],[34,"برج بوعريريج"],[35,"بومرداس"],[36,"الطارف"],
    [37,"تندوف"],[38,"تيسمسيلت"],[39,"الوادي"],[40,"خنشلة"],[41,"سوق أهراس"],[42,"تيبازة"],[43,"ميلة"],
    [44,"عين الدفلى"],[45,"النعامة"],[46,"عين تموشنت"],[47,"غرداية"],[48,"غليزان"],[49,"تيميمون"],
    [50,"برج باجي مختار"],[51,"أولاد جلال"],[52,"بني عباس"],[53,"عين صالح"],[54,"عين قزام"],[55,"تقرت"],
    [56,"جانت"],[57,"المغير"],[58,"المنيعة"]
  ],

  products: [
    {
      id: "chachiya",
      name: "قشابية رجالية فاخرة",
      headline: "قشابية رجالية — دفء و أناقة",
      subtitle: "صوف طبيعي، للشتاء، كل المقاسات",
      price: 8500,
      oldPrice: 10500,
      currency: "دج",
      images: ["https://upload.wikimedia.org/wikipedia/commons/a/a5/%D8%A7%D9%84%D9%82%D8%B4%D8%A7%D8%A8%D9%8A%D8%A9_2021.jpg", "https://anamildz.com/wp-content/uploads/2023/11/tunis-gris-meduim-1080.jpg"],
      bullets: ["✅ صوف طبيعي 100%", "✅ مقاسات من 52 إلى 60", "🚚 التوصيل 58 ولاية", "📦 الدفع عند الاستلام"],
      description: "قشابية رجالية تقليدية مصنوعة من الصوف الطبيعي.\n\n• متوفرة بعدة ألوان (بني، رمادي، كحلي)\n• مقاسات من 52 إلى 60\n• دافئة و مريحة للشتاء",
      sizes: ["52", "54", "56", "58", "60"],
      colors: ["بني", "رمادي", "كحلي"],
      offers: [
        { qty: 1, price: 8500, label: "قشابية واحدة", badge: "" },
        { qty: 2, price: 16000, label: "قشابيتان", badge: "توفّر 1000 دج" }
      ]
    },
    {
      id: "sarouel",
      name: "سروال نصف الساق",
      headline: "سروال نصف الساق — ريحة و راحة",
      subtitle: "قطن مريح، للدار و الخروج",
      price: 3200,
      oldPrice: 4000,
      currency: "دج",
      images: ["https://m.media-amazon.com/images/I/71iBrqlUKVL._AC_UY1000_.jpg", "https://i5.walmartimages.com/asr/29f61191-c7fa-4d3f-b2c2-b68452db9d62.8297541f4119be02c0c4671b8a1cf15b.jpeg?odnHeight=768&odnWidth=768&odnBg=FFFFFF"],
      bullets: ["✅ قطن 100%", "✅ جيوب جانبية", "🚚 التوصيل 58 ولاية", "📦 الدفع عند الاستلام"],
      description: "سروال نصف الساق قطني، مريح و خفيف.\n\n• مقاسات من M إلى XXL\n• ألوان متعددة",
      sizes: ["M", "L", "XL", "XXL"],
      colors: ["أسود", "كحلي", "بيج"],
      offers: [
        { qty: 1, price: 3200, label: "سروال واحد", badge: "" },
        { qty: 2, price: 5900, label: "سروالان", badge: "توفّر 500 دج" },
        { qty: 3, price: 8500, label: "3 سراول", badge: "أفضل صفقة" }
      ]
    },
    {
      id: "socks-pack",
      name: "باك جوارب شتوية رجالية",
      headline: "باك جوارب شتوية — 10 أزواج",
      subtitle: "قطن دافئ، مقاس 40-45",
      price: 2500,
      oldPrice: 3200,
      currency: "دج",
      images: ["https://m.media-amazon.com/images/I/91P0tdd7-5L._AC_UY1000_.jpg", "https://i5.walmartimages.com/asr/67ddf2b6-edba-4fcd-bcf0-ab1d19e209d1.c6399929ee2cd30bc15b1f61f634f369.jpeg?odnHeight=768&odnWidth=768&odnBg=FFFFFF"],
      bullets: ["✅ 10 أزواج فالپاك", "✅ قطن دافئ للشتاء", "🚚 التوصيل 58 ولاية", "📦 الدفع عند الاستلام"],
      description: "باك جوارب شتوية رجالية، 10 أزواج.\n\n• مقاس 40-45\n• ألوان متنوعة\n• قطن دافئ و مريح",
      sizes: [],
      colors: [],
      offers: [
        { qty: 1, price: 2500, label: "باك واحد (10 أزواج)", badge: "" },
        { qty: 2, price: 4500, label: "باكين", badge: "توفّر 500 دج" },
        { qty: 3, price: 6200, label: "3 باكات", badge: "أفضل صفقة" }
      ]
    }
  ]
};

/* ── أدوات مشتركة لكل الصفحات (تقرا من STORE) ── */
(function(){
  if (window.COD) return;
  var S = window.STORE || {};
  var WIL = {};
  (S.wilayas || []).forEach(function(w){ WIL[String(w[0])] = w[1]; });

  function endpoint(){ return S.endpoint || ""; }

  function jsonp(params){
    return new Promise(function(res, rej){
      var cb = "cb" + Math.round(Math.random() * 1e9);
      var s = document.createElement("script");
      var t = setTimeout(function(){ clean(); rej(new Error("timeout")); }, 25000);
      function clean(){ clearTimeout(t); delete window[cb]; if (s.parentNode) s.parentNode.removeChild(s); }
      window[cb] = function(d){ clean(); res(d); };
      s.onerror = function(){ clean(); rej(new Error("network")); };
      s.src = endpoint() + "?" + new URLSearchParams(params).toString() + "&callback=" + cb;
      document.body.appendChild(s);
    });
  }

  function loadOrders(){
    return jsonp({ listorders: 1 }).then(function(d){
      if (!d || !d.ok) throw new Error((d && d.error) || "خطأ");
      return d.rows || [];
    });
  }

  /* أرقام بلا فراغات */
  function num(n){ return String(Math.round(Number(n) || 0)); }

  function wilayaName(v){
    var k = String(Number(v));
    if (WIL[k]) return WIL[k];
    return WIL[String(v)] || "";
  }
  function wilayaLabel(v){
    var name = wilayaName(v);
    var k = String(Number(v) || v);
    return name ? (k + " - " + name) : String(v || "");
  }
  function statusCls(s){
    if (s === "جديد") return "new";
    if (s === "أُرسل") return "sent";
    if (s === "مؤكد") return "ok";
    if (s === "ملغى") return "bad";
    return "wait";
  }
  function wcfg(code){
    var bw = (S.delivery || {}).byWilaya || {};
    var k = String(code), k2 = ("0" + k).slice(-2);
    return bw[k] || bw[k2] || null;
  }
  function wOff(code){
    var c = wcfg(code);
    return !!(c && (c.off === true || c.enabled === false));
  }
  function delFor(code, type, sub){
    var d = S.delivery || {};
    if (d.freeFrom > 0 && Number(sub) >= d.freeFrom) return 0;
    var c = wcfg(code);
    if (c && typeof c[type] === "number") return c[type];
    return Number(type === "office" ? (d.office || 0) : (d.home || 0));
  }
  function esc(s){
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  window.COD = {
    endpoint: endpoint, jsonp: jsonp, loadOrders: loadOrders, num: num,
    wilayaName: wilayaName, wilayaLabel: wilayaLabel, statusCls: statusCls,
    wcfg: wcfg, wOff: wOff, delFor: delFor, esc: esc, wilayas: S.wilayas || []
  };
})();

/* ── UX patch: highlight + scroll للخانة الناقصة ── */
(function(){
  if (window.__uxPatch) return; window.__uxPatch = true;
  if (!document.getElementById("errBox") && !document.getElementById("fName")) return;
  var s = document.createElement('style');
  s.textContent = '.in.bad{border-color:#ef4444!important;background:#fff5f5!important;box-shadow:0 0 0 4px rgba(239,68,68,.18)!important;transition:all .2s}';
  document.addEventListener('DOMContentLoaded', function(){ document.head.appendChild(s); });
  function pick(msg){
    msg = msg || '';
    if (msg.indexOf('الاسم') > -1) return document.getElementById('fName');
    if (msg.indexOf('الهاتف') > -1) return document.getElementById('fPhone');
    if (msg.indexOf('الولاية') > -1) return document.getElementById('fWilaya');
    if (msg.indexOf('البلدية') > -1) return document.getElementById('fCommune');
    return null;
  }
  var mo = new MutationObserver(function(){
    var box = document.getElementById('errBox');
    if (!box || !box.classList.contains('show')) return;
    var el = pick(box.textContent);
    if (!el) return;
    el.classList.add('bad');
    try { el.focus(); } catch(e){}
    try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch(e){}
    setTimeout(function(){ el.classList.remove('bad'); }, 2600);
  });
  document.addEventListener('DOMContentLoaded', function(){
    var box = document.getElementById('errBox'); if (box) mo.observe(box, { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true });
  });
  document.addEventListener('input', function(ev){
    if (ev.target && ev.target.classList && ev.target.classList.contains('bad')) ev.target.classList.remove('bad');
  });
  document.addEventListener('change', function(ev){
    if (ev.target && ev.target.classList && ev.target.classList.contains('bad')) ev.target.classList.remove('bad');
  });
})();

/* أرقام بلا فراغات — بيد RTL كانت تقلب 3 800 ← 8003 */
Number.prototype.toLocaleString = function(){ try { return new Intl.NumberFormat('en-US',{useGrouping:false}).format(Number(this)); } catch(e){ return String(Number(this)); } };

/* ── إعدادات الواجهة (اللوغو + الألوان) — تطبيق مباشر على صفحة المتجر ── */
(function(){
  if (typeof document === "undefined" || !document.documentElement) return;
  function hex(v){ return /^#[0-9a-fA-F]{6}$/.test(String(v || "")); }
  function apply(){
    try {
      var U = (window.STORE || {}).ui || {};
      if (document.querySelector) {
        var lg = document.querySelector(".blogo");
        if (lg && U.logo) lg.setAttribute("src", U.logo);
      }
      var c = U.colors || {};
      var st = document.documentElement.style;
      if (st && hex(c.brand)) st.setProperty("--c", c.brand);
      if (st && hex(c.accent)) st.setProperty("--gold", c.accent);
    } catch (e) {}
  }
  apply();
  if (document.addEventListener) document.addEventListener("DOMContentLoaded", apply);
})();
