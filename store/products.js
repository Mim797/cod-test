/* PRODUCTS — إدارة المنتوجات من المنصة (جدول + إضافة/تعديل/حذف/ترتيب + مفاتيح يبان/يتخبى + حفظ مباشر فـ store/data.js عبر GitHub API)
   vanilla JS بلا مكتبات — يخدم فـ app.html */
(function () {
  "use strict";
  if (window.PRODUCTS) return;

  var C = window.COD || {};
  var esc = C.esc || function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var num = C.num || function (n) { return String(Math.round(Number(n) || 0)); };

  var REPO = { owner: "Mim797", repo: "cod-test", path: "store/data.js", branch: "main" };
  var API = "https://api.github.com";
  var RAW = "https://raw.githubusercontent.com/" + REPO.owner + "/" + REPO.repo + "/" + REPO.branch + "/" + REPO.path;
  var K = { token: "cod_gh_token", draft: "cod_products_draft_v1" };
  var HIDE_KEYS = ["images", "headline", "subtitle", "oldPrice", "sizes", "colors", "bullets", "description", "offers"];
  var BLOCK_KEYS = ["head", "gallery", "price", "offers", "desc", "delivery", "form", "bullets", "trust", "more"];
  var HIDE_LABELS = {
    images: "الصور", headline: "العنوان الرئيسي", subtitle: "الوصف الفرعي",
    oldPrice: "الثمن القديم", sizes: "المقاسات", colors: "الألوان",
    bullets: "النقاط (✅ …)", description: "الوصف", offers: "العروض"
  };
  var PAGE_LABEL = { landing: "لاندينغ", product: "بروداكت", both: "الزوج" };
  var PAGES = [["landing", "لاندينغ (صفحة هبوط)"], ["product", "بروداكت (صفحة منتج)"], ["both", "الزوج (بجوج)"]];
  function normPage(v) { v = String(v || ""); return (v === "landing" || v === "product" || v === "both") ? v : "both"; }
  var ORDER = ["id", "page", "name", "headline", "subtitle", "price", "oldPrice", "currency", "images", "bullets", "description", "sizes", "colors", "offers", "stock", "minStock", "cost", "active", "hide"];
  var IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

  var st = { root: null, setRoot: null, toast: function () {}, draft: [], orig: [], ui: null, origUi: null, dl: null, origDl: null,
    hasProducts: false, hasUi: false, hasDl: false, dirty: false, busy: false, edit: null, editIdx: -1,
    openId: null, blk: null, addEl: null };

  function lsGet(k, d) { try { var s = localStorage.getItem(k); return s ? JSON.parse(s) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function el(id) { return document.getElementById(id); }
  function token() { var t = lsGet(K.token, ""); return typeof t === "string" ? t : ""; }
  function toNum(v) { var n = Number(String(v == null ? "" : v).replace(/[^\d.\-]/g, "")); return isNaN(n) ? 0 : n; }
  function toNumOrNull(v) { if (v === null || v === undefined || String(v).trim() === "") return null; var n = Number(String(v).replace(/[^\d.\-]/g, "")); return isNaN(n) ? null : n; }
  function lines(s) { return String(s || "").split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function csv(s) { return String(s || "").split(/[\n,،;؛]+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function newId() { return "p" + Date.now().toString(36).slice(-4) + Math.floor(Math.random() * 90 + 10); }

  function stable(v) {
    if (v === null || typeof v !== "object") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(stable).join(",") + "]";
    return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + stable(v[k]); }).join(",") + "}";
  }
  function isDirty() {
    if (st.hasProducts && stable(st.draft) !== stable(st.orig)) return true;
    if (st.hasUi && stable(st.ui) !== stable(st.origUi)) return true;
    if (st.hasDl && stable(st.dl) !== stable(st.origDl)) return true;
    return false;
  }

  /* ───────── تنظيف المنتوج (شكل data.js) ───────── */
  function normalize(p) {
    p = p || {};
    var o = {};
    ORDER.forEach(function (k) { if (p[k] !== undefined) o[k] = p[k]; });
    Object.keys(p).forEach(function (k) { if (!(k in o)) o[k] = p[k]; });

    o.id = String(p.id || "").trim();
    o.page = normPage(p.page);
    o.name = String(p.name || "").trim();
    o.headline = String(p.headline == null ? "" : p.headline).trim();
    o.subtitle = String(p.subtitle == null ? "" : p.subtitle).trim();
    o.price = toNum(p.price);
    o.currency = String(p.currency || "دج").trim() || "دج";

    var old = toNumOrNull(p.oldPrice);
    if (old !== null) o.oldPrice = old; else delete o.oldPrice;

    function strs(v, splitter) {
      var a = Array.isArray(v) ? v : splitter(v);
      return a.map(function (x) { return String(x == null ? "" : x).trim(); }).filter(Boolean);
    }
    o.images = strs(p.images, lines);
    o.bullets = strs(p.bullets, lines);
    o.description = String(p.description == null ? "" : p.description);
    o.sizes = strs(p.sizes, csv);
    o.colors = strs(p.colors, csv);

    var offs = Array.isArray(p.offers) ? p.offers : [];
    o.offers = offs.map(function (x) {
      return { qty: Math.max(1, toNum(x && x.qty) || 1), price: toNum(x && x.price), label: String((x && x.label) || "").trim(), badge: String((x && x.badge) || "").trim() };
    }).filter(function (x) { return x.price > 0; });

    ["stock", "minStock", "cost"].forEach(function (k) {
      var n = toNumOrNull(p[k]);
      if (n !== null) o[k] = n; else delete o[k];
    });

    if (p.active === false) o.active = false; else delete o.active;

    var h = {};
    if (p.hide && typeof p.hide === "object") {
      Object.keys(p.hide).forEach(function (k) {
        if (p.hide[k] && (HIDE_KEYS.indexOf(k) >= 0 || BLOCK_KEYS.indexOf(k) >= 0)) h[k] = true;
      });
    }
    if (Object.keys(h).length) o.hide = h; else delete o.hide;

    /* سطور الصفحة (اللاندينغ) + العناصر المضافة */
    var blocks = [];
    if (Array.isArray(p.blocks)) {
      p.blocks.forEach(function (b) {
        if (!b || !b.id) return;
        var x = { id: String(b.id), type: String(b.type || "text") };
        if (x.type === "heading" || x.type === "text" || x.type === "button") x.text = String(b.text == null ? "" : b.text);
        if (x.type === "image" || x.type === "button") x.url = String(b.url == null ? "" : b.url).trim();
        if (x.type === "image") x.alt = String(b.alt == null ? "" : b.alt).trim();
        if (x.type === "bullets") x.items = (Array.isArray(b.items) ? b.items : lines(b.items)).map(function (y) { return String(y == null ? "" : y).trim(); }).filter(Boolean);
        if (b.on === false) x.on = false;
        blocks.push(x);
      });
    }
    var bid = {};
    blocks.forEach(function (b) { bid[b.id] = 1; });
    if (Array.isArray(p.layout) && p.layout.length) {
      o.layout = p.layout.map(String).filter(function (k) {
        if (IDENT.test(k) && k.charAt(0) !== "x") return true;
        if (k.indexOf("x:") === 0) return !!bid[k.slice(2)];
        return false;
      });
      if (!o.layout.length) delete o.layout;
    } else delete o.layout;
    if (blocks.length) o.blocks = blocks; else delete o.blocks;
    if (p.cta && String(p.cta).trim()) o.cta = String(p.cta).trim(); else delete o.cta;

    if (!o.headline) delete o.headline;
    if (!o.subtitle) delete o.subtitle;
    if (!o.description) delete o.description;
    return o;
  }

  /* ───────── كتابة data.js (كود JS مقروء) + تبديل لائحة products فقط ───────── */
  function lit(v, ind) {
    var pad = new Array(ind + 1).join("  ");
    if (v === null || v === undefined) return "null";
    if (typeof v === "number") return isFinite(v) ? String(v) : "0";
    if (typeof v === "boolean") return v ? "true" : "false";
    if (typeof v === "string") return JSON.stringify(v);
    if (Array.isArray(v)) {
      if (!v.length) return "[]";
      var prim = v.every(function (x) { return x === null || typeof x !== "object"; });
      if (prim) return "[" + v.map(function (x) { return lit(x, ind); }).join(", ") + "]";
      return "[\n" + v.map(function (x) { return new Array(ind + 2).join("  ") + lit(x, ind + 1); }).join(",\n") + "\n" + pad + "]";
    }
    var keys = Object.keys(v).filter(function (k) { return v[k] !== undefined; });
    if (!keys.length) return "{}";
    var small = keys.every(function (k) { var x = v[k]; return x === null || typeof x !== "object" || (Array.isArray(x) && x.every(function (y) { return y === null || typeof y !== "object"; })); });
    if (small && JSON.stringify(v).length <= 160) {
      return "{ " + keys.map(function (k) { return (IDENT.test(k) ? k : JSON.stringify(k)) + ": " + lit(v[k], ind); }).join(", ") + " }";
    }
    return "{\n" + keys.map(function (k) { return new Array(ind + 2).join("  ") + (IDENT.test(k) ? k : JSON.stringify(k)) + ": " + lit(v[k], ind + 1); }).join(",\n") + "\n" + pad + "}";
  }
  function productsLiteral(arr) {
    if (!arr.length) return "[]";
    return "[\n" + arr.map(function (p) { return "    " + lit(p, 2); }).join(",\n") + "\n  ]";
  }
  function matchBracket(s, open) {
    var depth = 0, i = open, n = s.length, q = null;
    while (i < n) {
      var ch = s[i], nx = s[i + 1];
      if (q) {
        if (ch === "\\") { i += 2; continue; }
        if (ch === q) q = null;
        i++; continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") { q = ch; i++; continue; }
      if (ch === "/" && nx === "/") { while (i < n && s[i] !== "\n") i++; continue; }
      if (ch === "/" && nx === "*") { i += 2; while (i < n && !(s[i] === "*" && s[i + 1] === "/")) i++; i += 2; continue; }
      if (ch === "[" || ch === "{" || ch === "(") depth++;
      else if (ch === "]" || ch === "}" || ch === ")") { depth--; if (depth === 0) return i; }
      i++;
    }
    throw new Error("ما لقيتش نهاية products فـ data.js");
  }
  function productsSpan(text) {
    var anchor = text.indexOf("window.STORE");
    var base = anchor >= 0 ? anchor : 0;
    var m = /products\s*:\s*\[/.exec(text.slice(base));
    if (!m) throw new Error("ما لقيتش products فـ data.js");
    var start = base + m.index + m[0].length - 1;
    return { start: start, end: matchBracket(text, start) };
  }
  function patchDataJs(text, arr) {
    var sp = productsSpan(text);
    var out = text.slice(0, sp.start) + productsLiteral(arr) + text.slice(sp.end + 1);
    try { new Function("window", out); } catch (e) { throw new Error("data.js الجديد فيه غلطة: " + e.message); }
    return out;
  }
  function extractProducts(text) {
    var sp = productsSpan(text);
    var arr = (new Function("return " + text.slice(sp.start, sp.end + 1)))();
    if (!Array.isArray(arr)) throw new Error("products ماشي لائحة");
    return arr;
  }

  /* ───────── قراءة/تبديل كامل كائن window.STORE (products + ui + delivery) ───────── */
  function storeSpan(text) {
    var i = text.indexOf("window.STORE");
    if (i < 0) throw new Error("ما لقيتش window.STORE فـ data.js");
    var open = text.indexOf("{", i);
    if (open < 0) throw new Error("ما لقيتش { تاع STORE");
    return { open: open, close: matchBracket(text, open) };
  }
  function extractStore(text) {
    var sp = storeSpan(text);
    var o = (new Function("return " + text.slice(sp.open, sp.close + 1)))();
    return (o && typeof o === "object") ? o : {};
  }
  function skipStr(s, i) {
    var q = s[i]; i++;
    while (i < s.length) {
      var ch = s[i];
      if (ch === "\\") { i += 2; continue; }
      if (ch === q) return i + 1;
      i++;
    }
    return i;
  }
  function keySpans(text, open, close) {
    var out = [], i = open + 1, depth = 0;
    while (i < close) {
      var ch = text[i], nx = text[i + 1];
      if (ch === '"' || ch === "'" || ch === "`") { i = skipStr(text, i); continue; }
      if (ch === "/" && nx === "/") { while (i < close && text[i] !== "\n") i++; continue; }
      if (ch === "/" && nx === "*") { i += 2; while (i < close && !(text[i] === "*" && text[i + 1] === "/")) i++; i += 2; continue; }
      if (ch === "{" || ch === "[" || ch === "(") { depth++; i++; continue; }
      if (ch === "}" || ch === "]" || ch === ")") { depth--; i++; continue; }
      if (depth === 0) {
        var m = /^([A-Za-z_$][\w$]*)\s*:/.exec(text.slice(i, i + 80));
        if (m) {
          var kstart = i, key = m[1];
          var vstart = i + m[0].length;
          while (vstart < close && /\s/.test(text[vstart])) vstart++;
          var vend, c0 = text[vstart];
          if (c0 === "{" || c0 === "[") vend = matchBracket(text, vstart);
          else if (c0 === '"' || c0 === "'" || c0 === "`") vend = skipStr(text, vstart) - 1;
          else {
            var j2 = vstart;
            while (j2 < close) {
              var cj = text[j2];
              if (cj === "," || cj === "}") break;
              j2++;
            }
            vend = j2 - 1;
            while (vend > vstart && /\s/.test(text[vend])) vend--;
          }
          out.push({ key: key, kstart: kstart, vstart: vstart, vend: vend });
          i = vend + 1;
          continue;
        }
      }
      i++;
    }
    return out;
  }
  function patchTop(text, key, valueLit) {
    var sp = storeSpan(text);
    var spans = keySpans(text, sp.open, sp.close);
    for (var i = 0; i < spans.length; i++) {
      if (spans[i].key === key) return text.slice(0, spans[i].vstart) + valueLit + text.slice(spans[i].vend + 1);
    }
    var ins = sp.close;
    for (var j = 0; j < spans.length; j++) if (spans[j].key === "products") { ins = spans[j].kstart; break; }
    if (ins === sp.close) return text.slice(0, ins) + "\n  " + key + ": " + valueLit + "\n" + text.slice(ins);
    return text.slice(0, ins) + key + ": " + valueLit + ",\n  " + text.slice(ins);
  }
  function patchStore(text, patch) {
    var out = text;
    if (patch.ui) out = patchTop(out, "ui", lit(patch.ui, 1));
    if (patch.delivery) out = patchTop(out, "delivery", lit(patch.delivery, 1));
    if (patch.products) out = patchTop(out, "products", productsLiteral(patch.products));
    try { new Function("window", out); } catch (e) { throw new Error("data.js الجديد فيه غلطة: " + e.message); }
    return out;
  }

  /* ───────── base64 (UTF-8) ───────── */
  function b64enc(s) {
    var bytes = new TextEncoder().encode(s), bin = "", CH = 0x8000;
    for (var i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return btoa(bin);
  }
  function b64dec(b64) {
    var bin = atob(String(b64 || "").replace(/\s+/g, ""));
    var a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(a);
  }

  /* ───────── GitHub API ───────── */
  function api(path, opt) {
    opt = opt || {};
    var headers = { "Accept": "application/vnd.github+json" };
    var tok = opt.token != null ? opt.token : token();
    if (tok) headers["Authorization"] = "Bearer " + tok;
    if (opt.body) headers["Content-Type"] = "application/json";
    return fetch(API + path, { method: opt.method || "GET", headers: headers, body: opt.body ? JSON.stringify(opt.body) : undefined, cache: "no-store" })
      .then(function (r) {
        return r.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
          return { ok: r.ok, status: r.status, json: j, text: t };
        });
      });
  }
  function ghErr(r) {
    var msg = (r && r.json && r.json.message) || "";
    if (r && r.status === 401) return "التوكن ماشي صحيح ولا انتهى";
    if (r && r.status === 403) return "التوكن ما عندوش صلاحية الكتابة (Contents: Read and write)" + (msg ? " — " + msg : "");
    if (r && r.status === 404) return "ما لقيتش الريبو ولا الملف — شوف صلاحية التوكن";
    if (r && r.status === 409) return "الملف تبدّل — عاود المحاولة";
    return msg || ("HTTP " + ((r && r.status) || "?"));
  }
  function getRaw() {
    return fetch(RAW + "?t=" + Date.now(), { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("GitHub ما جاوبش (" + r.status + ")");
      return r.text();
    });
  }
  function getContents() {
    return api("/repos/" + REPO.owner + "/" + REPO.repo + "/contents/" + REPO.path + "?ref=" + REPO.branch).then(function (r) {
      if (!r.ok) throw new Error(ghErr(r));
      var j = r.json;
      if (!j || !j.content) throw new Error("ما قدرتش نقرا data.js");
      return { sha: j.sha, text: b64dec(j.content) };
    });
  }
  function setStoreProducts(arr) { try { if (window.STORE) window.STORE.products = arr; } catch (e) {} }

  /* ───────── الرسم ───────── */
  function storeBase() { var o = ""; try { o = (location.origin && location.origin.indexOf("http") === 0) ? location.origin : ""; } catch (e) {} return (o || "https://cod-test.pages.dev") + "/"; }
  function linksFor(p) {
    var b = storeBase() + "?id=" + encodeURIComponent((p && p.id) || "");
    var t = normPage(p && p.page);
    var out = [];
    if (t !== "landing") out.push({ k: "product", l: "بروداكت", u: b });
    if (t !== "product") out.push({ k: "landing", l: "لاندينغ", u: b + "&p=landing" });
    return out;
  }
  function copyTxt(txt) {
    if (!txt) return;
    function fb() {
      try {
        var ta = document.createElement("textarea");
        ta.value = txt; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) { st.toast("تنسخ الرابط ✓"); return; }
      } catch (e) {}
      st.toast("انسخ الرابط: " + txt);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { st.toast("تنسخ الرابط ✓"); }).catch(fb);
    } else fb();
  }

  function shell() {
    return '' +
      '<header class="sec-head">' +
        '<div class="sec-title"><h1>المنتجات</h1><p class="sub" id="pr-sub">—</p></div>' +
        '<div class="sec-acts">' +
          '<button type="button" class="btn primary" data-b="add">＋ زيد منتوج</button>' +
          '<button type="button" class="btn dark" id="pr-pub-top" data-b="publish" disabled>حفظ و نشر</button>' +
          '<span class="sec-sep" aria-hidden="true"></span>' +
          '<button type="button" class="btn icon" data-b="reload" title="تحديث من GitHub" aria-label="تحديث من GitHub">↻</button>' +
          '<button type="button" class="btn gh" id="pr-gh" data-b="gh">ربط GitHub</button>' +
        '</div>' +
      '</header>' +
      '<section class="kpis" id="pr-kpis" aria-label="ملخص المنتجات"></section>' +
      '<div class="card pr-card"><div class="tblwrap"><table id="pr-tbl" class="pr-tbl">' +
        '<thead><tr>' +
          '<th scope="col" class="c-no">#</th>' +
          '<th scope="col" class="c-img">الصورة</th>' +
          '<th scope="col" class="c-prod">المنتوج</th>' +
          '<th scope="col" class="c-price">الثمن</th>' +
          '<th scope="col" class="c-offers">العروض</th>' +
          '<th scope="col" class="c-stock">المخزون</th>' +
          '<th scope="col" class="c-state">الحالة</th>' +
          '<th scope="col" class="c-act">إجراءات</th>' +
        '</tr></thead>' +
        '<tbody id="pr-rows"></tbody>' +
      '</table></div></div>' +
      '<p class="note">كل تعديل يتحفظ فـ <code>store/data.js</code> فـ GitHub — «حفظ و نشر» يكتب الملف مباشرة، و المتجر يتبدّل من بعد (~دقيقة). «📄 السطور» يفتح لوحة عناصر صفحة المنتوج: 👁 يبان/يخفى · ↑ ↓ ترتيب · ✏️ تعديل · 🗑 حذف · «＋ زيد عنصر». خانات الظهور (الصور، الوصف، العروض…) من «✏️ تعديل».</p>' +
      '<div class="pr-savebar" id="pr-savebar" hidden><div><span id="pr-sbmsg">عندك تغييرات ما تنشرت</span>' +
        '<button type="button" class="btn primary" id="pr-pub" data-b="publish">حفظ و نشر</button>' +
        '<button type="button" class="btn" data-b="discard">تراجع</button></div></div>' +
      '<div id="pr-drawer"></div>' +
      '<div id="pr-modal"></div><div id="pr-tk"></div>';
  }

  function hiddenCount(p) {
    var h = (p && p.hide) || {}, n = 0;
    HIDE_KEYS.forEach(function (k) { if (h[k]) n++; });
    return n;
  }

  function rowHTML(p, i, n) {
    var img = (p.images || [])[0] || "";
    var offs = p.offers || [];
    var offersTxt = offs.length ? offs.slice(0, 2).map(function (o) { return num(o.qty) + "×" + num(o.price); }).join(" · ") : "";
    var active = p.active !== false;
    var hc = hiddenCount(p);
    var hasStock = p.stock !== undefined && p.stock !== null && p.stock !== "";
    return '<tr data-row="' + i + '"' + (active ? "" : ' class="is-off"') + '>' +
      '<td class="c-no num">' + num(i + 1) + '</td>' +
      '<td class="c-img">' + (img ? '<img class="pr-thumb" src="' + esc(img) + '" alt="" loading="lazy">' : '<div class="pr-noimg" aria-hidden="true">🖼</div>') + '</td>' +
      '<td class="c-prod"><div class="pr-name">' + esc(p.name || "—") + '</div>' +
        '<div class="pr-meta"><code class="pr-id">' + esc(p.id || "") + '</code>' +
          '<span class="bdg pg">' + esc(PAGE_LABEL[normPage(p.page)]) + '</span>' +
          (hc ? '<span class="bdg warn">' + num(hc) + ' خانات مخفية</span>' : "") + '</div></td>' +
      '<td class="c-price"><b class="num">' + num(p.price) + '</b> <small>' + esc(p.currency || "دج") + '</small>' +
        (p.oldPrice ? '<div class="pr-old num">' + num(p.oldPrice) + '</div>' : "") + '</td>' +
      '<td class="c-offers"><div class="num">' + num(offs.length) + '</div>' + (offersTxt ? '<small>' + esc(offersTxt) + '</small>' : "") + '</td>' +
      '<td class="c-stock num">' + (hasStock ? num(p.stock) + (p.minStock !== undefined && p.minStock !== null && p.minStock !== "" ? '<div class="sub">أدنى ' + num(p.minStock) + '</div>' : "") : '<span class="nil">—</span>') + '</td>' +
      '<td class="c-state"><button type="button" class="bdg-btn ' + (active ? "on" : "off") + '" data-tg="__active" data-i="' + i + '" aria-pressed="' + (active ? "true" : "false") + '" title="دوس باش تبدّل">' + (active ? "ظاهر" : "مخفي") + '</button></td>' +
      '<td class="c-act"><button type="button" class="acts-btn" data-menu="' + i + '" aria-haspopup="menu" aria-expanded="false" aria-label="إجراءات المنتوج">▼</button></td>' +
      "</tr>";
  }

  function paint() {
    st.dirty = isDirty();
    if (st.root && st.root.isConnected) paintProducts();
    if (st.setRoot && st.setRoot.isConnected) paintSettings();
  }

  function paintProducts() {
    closeMenu();
    var total = st.draft.length, act = 0, hidden = 0, noStock = 0;
    st.draft.forEach(function (p) {
      if (p.active !== false) act++; else hidden++;
      if (p.stock === undefined || p.stock === null || p.stock === "") noStock++;
    });
    var k = el("pr-kpis");
    if (k) k.innerHTML =
      '<div class="kpi"><div class="k">المنتوجات</div><div class="v">' + num(total) + "</div></div>" +
      '<div class="kpi"><div class="k">ظاهرة فالمتجر</div><div class="v">' + num(act) + "</div></div>" +
      '<div class="kpi"><div class="k">مخفية</div><div class="v">' + num(hidden) + "</div></div>" +
      '<div class="kpi"><div class="k">بلا مخزون محدد</div><div class="v">' + num(noStock) + "</div></div>";
    var sub = el("pr-sub");
    if (sub) sub.textContent = total + " منتوجات · الترتيب هنا كيما يبان فالمتجر · من data.js";
    var body = el("pr-rows");
    if (body) body.innerHTML = st.draft.map(function (p, i) { return rowHTML(p, i, total); }).join("") || '<tr><td colspan="8" class="empty">ما كاينش منتوجات — دوس «＋ زيد منتوج»</td></tr>';
    var dr = el("pr-drawer");
    if (dr) {
      var oi = -1;
      for (var j = 0; j < st.draft.length; j++) if (st.draft[j].id === st.openId) { oi = j; break; }
      dr.innerHTML = oi >= 0 ? drawerHTML(st.draft[oi], oi) : "";
    }
    var bar = el("pr-savebar"); if (bar) bar.hidden = !st.dirty;
    var gh = el("pr-gh"); if (gh) gh.textContent = token() ? "GitHub: مربوط ✓" : "ربط GitHub";
    var top = el("pr-pub-top"); if (top) top.disabled = !st.dirty;
    var sb = el("pr-sbmsg"); if (sb && st.dirty) sb.textContent = dirtyLabel();
  }

  function dirtyLabel() {
    var n = 0;
    if (st.hasProducts && stable(st.draft) !== stable(st.orig)) n++;
    if (st.hasUi && stable(st.ui) !== stable(st.origUi)) n++;
    if (st.hasDl && stable(st.dl) !== stable(st.origDl)) n++;
    return n > 1 ? "عندك تغييرات ما تنشرت (" + n + " أقسام)" : "عندك تغييرات ما تنشرت";
  }

  /* ───────── محرّر سطور صفحة المنتوج / اللاندينغ ───────── */
  var BLOCKS = [
    { k: "head", l: "العنوان", i: "📝" },
    { k: "gallery", l: "الصور", i: "🖼️" },
    { k: "price", l: "الثمن", i: "🏷️" },
    { k: "offers", l: "العروض", i: "🎁" },
    { k: "bullets", l: "النقاط", i: "✅" },
    { k: "desc", l: "الوصف", i: "📄" },
    { k: "delivery", l: "التوصيل", i: "🚚" },
    { k: "form", l: "الفورم", i: "🧾" },
    { k: "more", l: "المنتجات الأخرى", i: "🛍️" },
    { k: "trust", l: "بطاقات الثقة", i: "🛡️" }
  ];
  var XTYPES = [
    { t: "heading", l: "عنوان", i: "🔠" },
    { t: "text", l: "نص", i: "📄" },
    { t: "image", l: "صورة", i: "🖼️" },
    { t: "bullets", l: "نقاط", i: "✅" },
    { t: "button", l: "زر", i: "🔘" }
  ];
  function blockMeta(k) { for (var i = 0; i < BLOCKS.length; i++) if (BLOCKS[i].k === k) return BLOCKS[i]; return null; }
  function xMeta(t) { for (var i = 0; i < XTYPES.length; i++) if (XTYPES[i].t === t) return XTYPES[i]; return null; }
  function baseLanding() {
    var u = st.ui || (window.STORE && window.STORE.ui) || {};
    return (u.landing && u.landing.length) ? u.landing.slice() : ["head", "gallery", "price", "offers", "desc", "delivery", "form", "bullets", "trust", "more"];
  }
  function findBlock(p, id) { var b = (p && p.blocks) || []; for (var i = 0; i < b.length; i++) if (b[i] && String(b[i].id) === String(id)) return b[i]; return null; }
  function layoutShow(p) {
    var L = (p && Array.isArray(p.layout) && p.layout.length) ? p.layout : baseLanding();
    return L.map(String).filter(function (k) { return blockMeta(k) || (k.indexOf("x:") === 0 && !!findBlock(p, k.slice(2))); });
  }
  function ensureLayout(p) {
    if (!Array.isArray(p.layout) || !p.layout.length) p.layout = layoutShow(p).slice();
    return p.layout;
  }
  function blockOn(p, k) {
    if (k.indexOf("x:") === 0) { var b = findBlock(p, k.slice(2)); return !!(b && b.on !== false); }
    return !(p.hide && p.hide[k]);
  }
  function blockSummary(p, k) {
    if (k.indexOf("x:") === 0) {
      var b = findBlock(p, k.slice(2)); if (!b) return "";
      if (b.type === "heading" || b.type === "text") return String(b.text || "") || "—";
      if (b.type === "image") return String(b.url || "") || "بلا صورة";
      if (b.type === "bullets") return (b.items || []).join(" · ") || "—";
      if (b.type === "button") return String(b.text || "") + (b.url ? " → " + b.url : "");
      return "";
    }
    if (k === "head") return [p.headline, p.subtitle].filter(Boolean).join(" — ") || p.name || "";
    if (k === "gallery") return (p.images || []).length ? ((p.images || []).length + " صور") : "بلا صور";
    if (k === "price") return num(p.price) + " " + (p.currency || "دج") + (p.oldPrice ? " (كان " + num(p.oldPrice) + ")" : "");
    if (k === "offers") return (p.offers || []).map(function (o) { return o.qty + "×" + num(o.price); }).join(" · ") || "بلا عروض";
    if (k === "bullets") return (p.bullets || []).slice(0, 3).join(" · ") || "—";
    if (k === "desc") return String(p.description || "").replace(/\s+/g, " ").slice(0, 80) || "—";
    if (k === "delivery") { var d = st.dl || {}; return "للدار " + num(d.home == null ? 0 : d.home) + " · للمكتب " + num(d.office == null ? 0 : d.office); }
    if (k === "form") return "زر: " + (p.cta || "🛒 اطلب الآن");
    if (k === "more") return "المنتجات الأخرى";
    if (k === "trust") return "3 بطاقات ثقة";
    return "";
  }
  function drawerHTML(p, i) {
    var L = layoutShow(p);
    var lines = L.map(function (k, j) {
      var isX = k.indexOf("x:") === 0;
      var xb = isX ? findBlock(p, k.slice(2)) : null;
      var m = blockMeta(k), xm = xb ? xMeta(xb.type) : null;
      var ic = xb ? (xm ? xm.i : "🧩") : (m ? m.i : "•");
      var label = xb ? ((xm ? xm.l : "عنصر") + (xb.text ? " — " + String(xb.text).slice(0, 32) : "")) : (m ? m.l : k);
      var on = blockOn(p, k);
      return '<div class="dwr-line' + (on ? "" : " off") + '" data-k="' + esc(k) + '">' +
        '<button type="button" class="dwr-eye' + (on ? " on" : "") + '" data-eye="' + esc(k) + '" data-i="' + i + '" aria-pressed="' + (on ? "true" : "false") + '" aria-label="' + (on ? "يبان للزبون" : "مخفي") + '" title="' + (on ? "يبان للزبون — دوس باش يختفي" : "مخفي — دوس باش يبان") + '">👁</button>' +
        '<div class="dwr-info"><b><span class="dwr-ic" aria-hidden="true">' + ic + '</span>' + esc(label) + '</b><small>' + esc(blockSummary(p, k)) + '</small></div>' +
        '<div class="dwr-ctl">' +
          '<button type="button" data-mvb="up" data-k="' + esc(k) + '" data-i="' + i + '" aria-label="طلع"' + (j === 0 ? " disabled" : "") + '>↑</button>' +
          '<button type="button" data-mvb="down" data-k="' + esc(k) + '" data-i="' + i + '" aria-label="نزّل"' + (j === L.length - 1 ? " disabled" : "") + '>↓</button>' +
          '<button type="button" data-editb="' + esc(k) + '" data-i="' + i + '" aria-label="تعديل">✏️</button>' +
          '<button type="button" class="del" data-delb="' + esc(k) + '" data-i="' + i + '" aria-label="حذف">🗑</button>' +
        '</div>' +
      '</div>';
    }).join("");
    var missing = BLOCKS.filter(function (b) { return L.indexOf(b.k) < 0; });
    var img = (p.images || [])[0] || "";
    var pg = normPage(p.page);
    var links = linksFor(p);
    var linksHtml = links.length ? links.map(function (x) {
      return '<div class="dwr-link"><b>' + esc(x.l) + '</b><code dir="ltr">' + esc(x.u) + '</code>' +
        '<button type="button" class="btn mini" data-copy="' + esc(x.u) + '">نسخ</button>' +
        '<a class="btn mini" href="' + esc(x.u) + '" target="_blank" rel="noopener">فتح ↗</a></div>';
    }).join("") : '<p class="sub">الـid فارغ — زيدو من «تعديل المنتوج» باش يبان الرابط.</p>';
    var pgHtml = '<div class="dwr-pg">' +
      '<label for="dwr-ptype">نوع الصفحة</label>' +
      '<select id="dwr-ptype" data-ptype="' + i + '" aria-label="نوع الصفحة">' + PAGES.map(function (o) {
        return '<option value="' + o[0] + '"' + (o[0] === pg ? " selected" : "") + '>' + o[1] + '</option>';
      }).join("") + '</select>' +
      '<div class="dwr-links">' + linksHtml + '</div>' +
      '</div>';
    return '<div class="dwr-mask" data-dwr-close="1"></div>' +
      '<aside class="dwr" role="dialog" aria-modal="true" aria-labelledby="dwr-h">' +
        '<div class="dwr-h">' +
          (img ? '<img class="dwr-th" src="' + esc(img) + '" alt="">' : '<span class="dwr-th ph" aria-hidden="true">🖼</span>') +
          '<div class="dwr-ht"><b id="dwr-h">سطور صفحة المنتوج</b><small>' + esc(p.name || "") + '</small></div>' +
          '<button type="button" class="dwr-x" data-dwr-close="1" aria-label="إغلاق">✕</button>' +
        '</div>' +
        '<div class="dwr-tip">👁 يبان/يخفى · ↑ ↓ الترتيب · ✏️ تعديل · 🗑 حذف</div>' +
        pgHtml +
        '<div class="dwr-body">' + (lines || '<p class="empty">ما كاينش عناصر — دوس «＋ زيد عنصر»</p>') +
          (missing.length ? '<p class="sub dwr-note">أقسام محيّدة: ' + missing.map(function (b) { return esc(b.l); }).join(" · ") + ' — ترجعهم من «＋ زيد عنصر».</p>' : "") +
        '</div>' +
        '<div class="dwr-foot"><button type="button" class="btn primary" data-addel="' + i + '">＋ زيد عنصر</button><button type="button" class="btn" data-dwr-close="1">إغلاق</button></div>' +
      '</aside>';
  }

  /* ───────── قائمة «▼» تاع إجراءات المنتوج ───────── */
  function closeMenu() {
    var m = el("pr-acts"); if (m && m.parentNode) m.parentNode.removeChild(m);
    if (!document.querySelectorAll) return;
    var open = document.querySelectorAll('#pr-tbl [data-menu][aria-expanded="true"]');
    Array.prototype.slice.call(open).forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
  }
  function openMenu(i, btn) {
    closeMenu();
    var p = st.draft[i]; if (!p) return;
    var n = st.draft.length, active = p.active !== false;
    var m = document.createElement("div");
    m.className = "acts-menu"; m.id = "pr-acts"; m.setAttribute("role", "menu"); m.setAttribute("aria-label", "إجراءات المنتوج");
    m.innerHTML =
      '<div class="acts-menu-h">' + esc(p.name || "") + '</div>' +
      '<button type="button" class="acts-mi" role="menuitem" data-lines="' + i + '">📄 السطور</button>' +
      '<button type="button" class="acts-mi" role="menuitem" data-copy="' + esc((linksFor(p)[0] || {}).u || "") + '">🔗 نسخ رابط الصفحة</button>' +
      '<button type="button" class="acts-mi" role="menuitem" data-edit="' + i + '">✏️ تعديل المنتوج</button>' +
      '<button type="button" class="acts-mi" role="menuitem" data-tg="__active" data-i="' + i + '">' + (active ? "🙈 إخفاء من المتجر" : "👁 إظهار فالمتجر") + '</button>' +
      '<button type="button" class="acts-mi" role="menuitem" data-up="' + i + '"' + (i === 0 ? " disabled" : "") + '>▲ طلع</button>' +
      '<button type="button" class="acts-mi" role="menuitem" data-down="' + i + '"' + (i === n - 1 ? " disabled" : "") + '>▼ نزّل</button>' +
      '<button type="button" class="acts-mi" role="menuitem" data-dup="' + i + '">⧉ نسخ</button>' +
      '<div class="acts-sep" role="separator"></div>' +
      '<button type="button" class="acts-mi bad" role="menuitem" data-del="' + i + '">🗑 حذف</button>';
    document.body.appendChild(m);
    var r = btn.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
    var top = r.bottom + 6;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
    var left = r.right - w;
    if (left < 8) left = 8;
    if (left + w > window.innerWidth - 8) left = window.innerWidth - w - 8;
    m.style.top = top + "px"; m.style.left = left + "px";
    btn.setAttribute("aria-expanded", "true");
    m.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("button") : null;
      if (!b || b.disabled) return;
      ev.stopPropagation();
      closeMenu();
      onClick(ev);
    });
  }

  function toggleBlock(p, k) {
    if (k.indexOf("x:") === 0) { var xb = findBlock(p, k.slice(2)); if (!xb) return; xb.on = (xb.on === false); }
    else { p.hide = p.hide || {}; if (p.hide[k]) delete p.hide[k]; else p.hide[k] = true; }
    touch(); paint();
  }
  function moveBlock(p, k, dir) {
    var L = ensureLayout(p);
    var j = L.indexOf(k); if (j < 0) return;
    var t = j + dir; if (t < 0 || t >= L.length) return;
    L[j] = L[t]; L[t] = k;
    touch(); paint();
  }
  function delBlock(p, k) {
    var L = ensureLayout(p);
    if (k.indexOf("x:") === 0) {
      if (!confirm("تحذف العنصر من الصفحة؟")) return;
      var id = k.slice(2);
      p.blocks = (p.blocks || []).filter(function (b) { return String(b.id) !== String(id); });
      p.layout = L.filter(function (x) { return x !== k; });
      if (!p.blocks.length) delete p.blocks;
    } else {
      p.layout = L.filter(function (x) { return x !== k; });
    }
    touch(); paint();
  }
  function addBuilt(i, k) {
    var p = st.draft[i]; if (!p) return;
    var L = ensureLayout(p);
    if (L.indexOf(k) < 0) L.push(k);
    if (p.hide && p.hide[k]) delete p.hide[k];
    touch(); paint(); st.toast("تزاد «" + (blockMeta(k) ? blockMeta(k).l : k) + "»");
  }
  function addCustom(i, type) {
    var p = st.draft[i]; if (!p) return;
    var id = "b" + Date.now().toString(36).slice(-4) + Math.floor(Math.random() * 90 + 10);
    var b = { id: id, type: type, on: true };
    if (type === "heading" || type === "text") b.text = "";
    else if (type === "image") { b.url = ""; b.alt = ""; }
    else if (type === "bullets") b.items = [];
    else if (type === "button") { b.text = "اطلب الآن"; b.url = ""; }
    p.blocks = p.blocks || []; p.blocks.push(b);
    var L = ensureLayout(p); L.push("x:" + id);
    st.addEl = null;
    touch(); paint();
    openBlockEdit(i, "x:" + id);
  }

  /* نافذة «زيد عنصر» */
  function openAddEl(i) {
    var p = st.draft[i]; if (!p) return;
    var box = el("pr-modal"); if (!box) return;
    var L = layoutShow(p);
    var miss = BLOCKS.filter(function (b) { return L.indexOf(b.k) < 0; });
    st.addEl = i; st.blk = null; st.edit = null;
    box.innerHTML = '<div class="pr-mask"><div class="pr-modal pr-modal-sm" role="dialog" aria-modal="true" aria-labelledby="ae-h">' +
      '<div class="pr-mhd"><h2 id="ae-h">زيد عنصر</h2><button type="button" class="btn mini" data-b="ae-close">إغلاق</button></div>' +
      '<div class="pr-sec"><h3>عناصر جديدة</h3><div class="pr-addgrid">' +
        XTYPES.map(function (x) { return '<button type="button" class="pr-addbtn" data-addtype="' + x.t + '" data-i="' + i + '">' + x.i + " " + x.l + "</button>"; }).join("") +
      '</div></div>' +
      (miss.length ? '<div class="pr-sec"><h3>أقسام جاهزة (ترجع للصفحة)</h3><div class="pr-addgrid">' +
        miss.map(function (b) { return '<button type="button" class="pr-addbtn" data-addblk="' + b.k + '" data-i="' + i + '">' + b.i + " " + b.l + "</button>"; }).join("") +
      '</div></div>' : "") +
      '</div></div>';
  }
  function closeBox() {
    st.blk = null; st.addEl = null;
    var b = el("pr-modal"); if (b) b.innerHTML = "";
  }

  /* نافذة تعديل عنصر */
  function setBlErr(m) { var e = el("bl-err"); if (e) { e.textContent = m; e.hidden = false; } }
  function openBlockEdit(i, k) {
    var p = st.draft[i]; if (!p) return;
    st.blk = { i: i, k: k }; st.addEl = null;
    paintBlockModal();
  }
  function paintBlockModal() {
    var box = el("pr-modal"); var b = st.blk;
    if (!box) return;
    if (!b) { box.innerHTML = ""; return; }
    var p = st.draft[b.i], k = b.k, body = "", title = "";
    if (k.indexOf("x:") === 0) {
      var xb = findBlock(p, k.slice(2)); if (!xb) { closeBox(); return; }
      var xm = xMeta(xb.type);
      title = "تعديل: " + (xm ? xm.l : "عنصر");
      if (xb.type === "heading" || xb.type === "text")
        body = '<div class="pr-f full"><label for="b-text">النص</label><input id="b-text" value="' + esc(xb.text || "") + '"></div>';
      else if (xb.type === "image")
        body = '<div class="pr-f full"><label for="b-url">رابط الصورة</label><input id="b-url" dir="ltr" value="' + esc(xb.url || "") + '"></div>' +
               '<div class="pr-f full"><label for="b-alt">نص بديل (alt)</label><input id="b-alt" value="' + esc(xb.alt || "") + '"></div>';
      else if (xb.type === "bullets")
        body = '<div class="pr-f full"><label for="b-items">النقاط — سطر لكل واحدة</label><textarea id="b-items">' + esc((xb.items || []).join("\n")) + '</textarea></div>';
      else if (xb.type === "button")
        body = '<div class="pr-f"><label for="b-text">نص الزر</label><input id="b-text" value="' + esc(xb.text || "") + '"></div>' +
               '<div class="pr-f"><label for="b-url">الرابط (فارغ = يهبط للفورم)</label><input id="b-url" dir="ltr" value="' + esc(xb.url || "") + '"></div>';
    } else if (k === "head") {
      title = "تعديل: العنوان";
      body = '<div class="pr-f full"><label for="b-headline">العنوان الرئيسي</label><input id="b-headline" value="' + esc(p.headline || "") + '"></div>' +
             '<div class="pr-f full"><label for="b-subtitle">الوصف الفرعي</label><input id="b-subtitle" value="' + esc(p.subtitle || "") + '"></div>';
    } else if (k === "gallery") {
      title = "تعديل: الصور";
      body = '<div class="pr-f full"><label for="b-images">روابط الصور — رابط فكل سطر</label><textarea id="b-images" dir="ltr">' + esc((p.images || []).join("\n")) + '</textarea></div>';
    } else if (k === "price") {
      title = "تعديل: الثمن";
      body = '<div class="pr-f"><label for="b-price">الثمن</label><input id="b-price" type="number" inputmode="decimal" value="' + esc(p.price == null ? "" : p.price) + '"></div>' +
             '<div class="pr-f"><label for="b-old">الثمن القديم</label><input id="b-old" type="number" inputmode="decimal" value="' + esc(p.oldPrice == null ? "" : p.oldPrice) + '"></div>' +
             '<div class="pr-f"><label for="b-cur">العملة</label><input id="b-cur" value="' + esc(p.currency || "دج") + '"></div>';
    } else if (k === "offers") {
      openEdit(b.i); return;
    } else if (k === "bullets") {
      title = "تعديل: النقاط";
      body = '<div class="pr-f full"><label for="b-bullets">سطر لكل نقطة</label><textarea id="b-bullets">' + esc((p.bullets || []).join("\n")) + '</textarea></div>';
    } else if (k === "desc") {
      title = "تعديل: الوصف";
      body = '<div class="pr-f full"><label for="b-desc">الوصف</label><textarea id="b-desc" rows="5">' + esc(p.description || "") + '</textarea></div>';
    } else if (k === "delivery") {
      title = "تعديل: التوصيل";
      var d = st.dl || {};
      body = '<div class="pr-f"><label for="b-dhome">للدار (دج)</label><input id="b-dhome" type="number" inputmode="decimal" value="' + esc(d.home == null ? "" : d.home) + '"></div>' +
             '<div class="pr-f"><label for="b-doffice">للمكتب (دج)</label><input id="b-doffice" type="number" inputmode="decimal" value="' + esc(d.office == null ? "" : d.office) + '"></div>' +
             '<div class="pr-f"><label for="b-dfree">توصيل بلاش من (0 = بلا)</label><input id="b-dfree" type="number" inputmode="decimal" value="' + esc(d.freeFrom || 0) + '"></div>';
    } else if (k === "form") {
      title = "تعديل: الفورم";
      body = '<div class="pr-f full"><label for="b-cta">نص زر الشراء</label><input id="b-cta" value="' + esc(p.cta || "🛒 اطلب الآن") + '"></div>';
    } else {
      closeBox(); st.toast("هاد العنصر ما عندوش إعدادات — يتبدّل من بلاصة أخرى"); return;
    }
    box.innerHTML = '<div class="pr-mask"><div class="pr-modal pr-modal-sm" role="dialog" aria-modal="true" aria-labelledby="bl-h">' +
      '<div class="pr-mhd"><h2 id="bl-h">' + esc(title) + '</h2><button type="button" class="btn mini" data-b="bl-close">إغلاق</button></div>' +
      '<div class="pr-grid">' + body + '</div>' +
      '<div class="pr-err" id="bl-err" hidden></div>' +
      '<div class="pr-mfoot"><button type="button" class="btn primary" data-b="bl-save">حفظ</button><button type="button" class="btn" data-b="bl-close">إلغاء</button></div>' +
    '</div></div>';
    var f = box.querySelector("input,textarea"); if (f) { try { f.focus(); } catch (e) {} }
  }
  function saveBlock() {
    var b = st.blk; if (!b) return;
    var p = st.draft[b.i], k = b.k;
    function v(id) { var x = el(id); return x ? x.value : ""; }
    if (k.indexOf("x:") === 0) {
      var xb = findBlock(p, k.slice(2)); if (!xb) return;
      if (xb.type === "heading" || xb.type === "text") xb.text = v("b-text").trim();
      else if (xb.type === "image") { xb.url = v("b-url").trim(); xb.alt = v("b-alt").trim(); }
      else if (xb.type === "bullets") xb.items = lines(v("b-items"));
      else if (xb.type === "button") { xb.text = v("b-text").trim() || "اطلب الآن"; xb.url = v("b-url").trim(); }
    } else if (k === "head") { p.headline = v("b-headline").trim(); p.subtitle = v("b-subtitle").trim(); }
    else if (k === "gallery") p.images = lines(v("b-images"));
    else if (k === "price") {
      var pr = toNum(v("b-price")); if (!(pr > 0)) { setBlErr("حط ثمن صحيح"); return; }
      p.price = pr;
      var old = toNumOrNull(v("b-old")); if (old !== null) p.oldPrice = old; else delete p.oldPrice;
      p.currency = v("b-cur").trim() || "دج";
    }
    else if (k === "bullets") p.bullets = lines(v("b-bullets"));
    else if (k === "desc") p.description = v("b-desc");
    else if (k === "delivery") { st.dl = st.dl || {}; st.dl.home = toNum(v("b-dhome")); st.dl.office = toNum(v("b-doffice")); st.dl.freeFrom = toNum(v("b-dfree")); st.hasDl = true; }
    else if (k === "form") { var c = v("b-cta").trim(); if (c) p.cta = c; else delete p.cta; }
    closeBox(); touch(); paint(); st.toast("تحفظ — دوس «حفظ و نشر»");
  }

  /* ───────── إعدادات الواجهة (الشريط المتحرك و التوب بار و الألوان و التوصيل العام) ───────── */
  var HEX = /^#[0-9a-fA-F]{6}$/;
  function swSetting(id, label, on) {
    return '<label class="pr-tg"><input type="checkbox" id="' + id + '"' + (on ? " checked" : "") + '> ' + esc(label) + '</label>';
  }
  function uiClean() {
    var u = clone(st.ui || {});
    u.marquee = (u.marquee || []).map(function (x) { return String(x == null ? "" : x).trim(); }).filter(Boolean);
    if (u.marqueeOn === undefined) u.marqueeOn = true;
    if (u.colors && typeof u.colors === "object") {
      var c = {};
      if (HEX.test(String(u.colors.brand || ""))) c.brand = String(u.colors.brand);
      if (HEX.test(String(u.colors.accent || ""))) c.accent = String(u.colors.accent);
      if (c.brand || c.accent) u.colors = c; else delete u.colors;
    } else if ("colors" in u) { delete u.colors; }
    return u;
  }
  function settingsHTML() {
    var u = st.ui || {};
    var marqOn = u.marqueeOn !== false;
    var texts = (u.marquee && u.marquee.length) ? u.marquee : [];
    var d = st.dl || {};
    var cols = u.colors || {};
    var cBrand = HEX.test(String(cols.brand || "")) ? cols.brand : "#0e9f6e";
    var cAccent = HEX.test(String(cols.accent || "")) ? cols.accent : "#ffb020";
    var PRESETS = ["#0e9f6e", "#0f766e", "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#0f172a"];
    function sel(id, val, opts) {
      return '<select id="' + id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (val === o[0] ? " selected" : "") + '>' + o[1] + '</option>'; }).join("") + '</select>';
    }
    function tgl(id, title, desc, on) {
      return '<label class="tgl"><input type="checkbox" id="' + id + '"' + (on ? " checked" : "") + '><span class="tgl-ui" aria-hidden="true"></span>' +
        '<span class="tgl-t"><b>' + esc(title) + '</b><small>' + esc(desc) + '</small></span></label>';
    }
    return '' +
      '<header class="sec-head">' +
        '<div class="sec-title"><h1>إعدادات الواجهة</h1><p class="sub">الشريط المتحرك، اللوغو و الاسم، الألوان، التوصيل و المفاتيح — من data.js</p></div>' +
        '<div class="sec-acts">' +
          '<button type="button" class="btn dark" id="pr-pub-top" data-b="publish" disabled>حفظ و نشر</button>' +
          '<span class="sec-sep" aria-hidden="true"></span>' +
          '<button type="button" class="btn icon" data-b="reload" title="تحديث من GitHub" aria-label="تحديث من GitHub">↻</button>' +
          '<button type="button" class="btn gh" id="pr-gh" data-b="gh">' + (token() ? "GitHub: مربوط ✓" : "ربط GitHub") + '</button>' +
        '</div>' +
      '</header>' +
      '<div class="set-grid">' +
        '<section class="set-card span2">' +
          '<div class="set-h"><span class="set-ico" aria-hidden="true">🎞️</span><div class="set-ht"><b>الشريط المتحرك</b><small>الشريط اللي يدور فوق فالمتجر — نص ولا أكثر يتناوبو</small></div>' +
            '<button type="button" class="sw' + (marqOn ? " on" : "") + '" data-b="marq-toggle" aria-pressed="' + (marqOn ? "true" : "false") + '">' + (marqOn ? "مفعّل" : "مطفي") + '</button></div>' +
          '<div class="set-list" id="set-marq">' +
            (texts.length ? texts.map(function (t, i) {
              return '<div class="set-item"><span class="set-num">' + (i + 1) + '</span>' +
                '<input data-marq="' + i + '" value="' + esc(t) + '" placeholder="نص الشريط…" aria-label="نص الشريط ' + (i + 1) + '">' +
                '<button type="button" class="pr-del" data-b="marq-del" data-i="' + i + '" aria-label="حذف النص">🗑</button></div>';
            }).join("") : '<p class="sub">ما كاينش نصوص — زيد واحد.</p>') +
          '</div>' +
          '<button type="button" class="btn mini" data-b="marq-add">＋ زيد نص</button>' +
          '<p class="sub set-note">كي تطفي المفتاح الشريط يختفي كامل من المتجر.</p>' +
        '</section>' +
        '<section class="set-card">' +
          '<div class="set-h"><span class="set-ico" aria-hidden="true">🏷️</span><div class="set-ht"><b>الاسم و اللوغو</b><small>التوب بار تاع المتجر</small></div></div>' +
          '<div class="set-fields">' +
            '<div class="fld full"><label for="s-logo">اللوغو (اسم الملف ولا رابط)</label><input id="s-logo" dir="ltr" value="' + esc(u.logo || "") + '" placeholder="logo-bhb.png"></div>' +
            '<div class="fld"><label for="s-pos">بلاصة اسم المتجر</label>' + sel("s-pos", u.brandPos || "center", [["center", "وسط"], ["right", "يمين"], ["left", "يسار"]]) + '</div>' +
            '<div class="fld"><label for="s-align">محاذاة العنوان</label>' + sel("s-align", u.align || "center", [["center", "وسط"], ["right", "يمين"], ["left", "يسار"]]) + '</div>' +
            '<div class="fld full"><label for="s-anim">حركة زر الشراء</label>' + sel("s-anim", u.buyAnim || "shine", [["shine", "لمعان"], ["pulse", "نبض"], ["bounce", "خفيف"], ["none", "بلا حركة"]]) + '</div>' +
          '</div>' +
        '</section>' +
        '<section class="set-card">' +
          '<div class="set-h"><span class="set-ico" aria-hidden="true">🎨</span><div class="set-ht"><b>الألوان</b><small>لون المتجر الأساسي (الأزرار، الحواف، العروض) و لون الشارات</small></div></div>' +
          '<div class="colrow">' +
            '<label class="colpick" for="s-cbrand"><input type="color" id="s-cbrand" value="' + esc(cBrand) + '"><span>الأساسي</span></label>' +
            '<label class="colpick" for="s-caccent"><input type="color" id="s-caccent" value="' + esc(cAccent) + '"><span>الشارات</span></label>' +
          '</div>' +
          '<div class="presets" role="group" aria-label="ألوان جاهزة">' +
            PRESETS.map(function (c) { return '<button type="button" class="preset' + (c.toLowerCase() === String(cBrand).toLowerCase() ? " on" : "") + '" data-cset="' + c + '" style="background:' + c + '" aria-label="لون ' + c + '"></button>'; }).join("") +
          '</div>' +
        '</section>' +
        '<section class="set-card">' +
          '<div class="set-h"><span class="set-ico" aria-hidden="true">🚚</span><div class="set-ht"><b>التوصيل (العام)</b><small>لكل ولاية من قسم «أسعار التوصيل»</small></div></div>' +
          '<div class="set-fields">' +
            '<div class="fld"><label for="s-dhome">للدار (دج)</label><input id="s-dhome" type="number" inputmode="decimal" value="' + esc(d.home == null ? 600 : d.home) + '"></div>' +
            '<div class="fld"><label for="s-doffice">للمكتب (دج)</label><input id="s-doffice" type="number" inputmode="decimal" value="' + esc(d.office == null ? 450 : d.office) + '"></div>' +
            '<div class="fld full"><label for="s-dfree">توصيل بلاش من (0 = بلا)</label><input id="s-dfree" type="number" inputmode="decimal" value="' + esc(d.freeFrom || 0) + '"></div>' +
          '</div>' +
        '</section>' +
        '<section class="set-card">' +
          '<div class="set-h"><span class="set-ico" aria-hidden="true">⚙️</span><div class="set-ht"><b>المفاتيح</b><small>واش يبان و كيفاش يخدم المتجر</small></div></div>' +
          '<div class="tgls">' +
            tgl("s-single", "كلشي فصفحة وحدة", "الزبون ما يتنقلش لصفحة أخرى", u.singlePage !== false) +
            tgl("s-qty", "زر الكمية (+/−)", "يبان للزبون باش يزيد ولا ينقص الكمية", u.qtyStepper !== false) +
            tgl("s-sticky", "الشريط السفلي الثابت", "المجموع + «اطلب الآن» ديما بانيين", u.stickyBar !== false) +
          '</div>' +
        '</section>' +
      '</div>' +
      '<div class="pr-savebar" id="pr-savebar" hidden><div><span id="pr-sbmsg">عندك تغييرات ما تنشرت</span>' +
        '<button type="button" class="btn primary" id="pr-pub" data-b="publish">حفظ و نشر</button>' +
        '<button type="button" class="btn" data-b="discard">تراجع</button></div></div>' +
      '<div id="pr-modal"></div><div id="pr-tk"></div>';
  }
  function paintSettings() {
    if (!st.setRoot || !st.setRoot.isConnected) return;
    var bar = el("pr-savebar"); if (bar) bar.hidden = !st.dirty;
    var sb = el("pr-sbmsg"); if (sb && st.dirty) sb.textContent = dirtyLabel();
    var gh = el("pr-gh"); if (gh) gh.textContent = token() ? "GitHub: مربوط ✓" : "ربط GitHub";
    var top = el("pr-pub-top"); if (top) top.disabled = !st.dirty;
  }
  function renderSettings() {
    if (!st.setRoot || !st.setRoot.isConnected) return;
    st.setRoot.innerHTML = settingsHTML();
    paintSettings();
  }
  function onSettingsInput(ev) {
    var t = ev.target; if (!t) return;
    if (t.hasAttribute && t.hasAttribute("data-marq")) {
      var i = Number(t.getAttribute("data-marq"));
      st.ui = st.ui || {}; st.ui.marquee = st.ui.marquee || [];
      st.ui.marquee[i] = t.value;
      touch(); paintSettings(); return;
    }
    var id = t.id;
    if (!id) return;
    if (id === "s-pos") { st.ui.brandPos = t.value; }
    else if (id === "s-align") { st.ui.align = t.value; }
    else if (id === "s-anim") { st.ui.buyAnim = t.value; }
    else if (id === "s-logo") { st.ui.logo = t.value.trim(); }
    else if (id === "s-single") { st.ui.singlePage = !!t.checked; }
    else if (id === "s-qty") { st.ui.qtyStepper = !!t.checked; }
    else if (id === "s-sticky") { st.ui.stickyBar = !!t.checked; }
    else if (id === "s-dhome" || id === "s-doffice" || id === "s-dfree") {
      st.dl = st.dl || {}; st.hasDl = true;
      if (id === "s-dhome") st.dl.home = toNum(t.value);
      if (id === "s-doffice") st.dl.office = toNum(t.value);
      if (id === "s-dfree") st.dl.freeFrom = toNum(t.value);
    }
    else if (id === "s-cbrand" || id === "s-caccent") {
      st.ui = st.ui || {}; st.ui.colors = st.ui.colors || {};
      if (id === "s-cbrand") st.ui.colors.brand = t.value;
      if (id === "s-caccent") st.ui.colors.accent = t.value;
    } else return;
    touch(); paintSettings();
  }

  /* ───────── التعديل (modal) ───────── */
  function offersForm(offs) {
    if (!offs || !offs.length) return '<p class="sub">ما كاينش عروض — المنتوج يبان بالثمن العادي.</p>';
    return offs.map(function (o, j) {
      return '<div class="pr-offrow">' +
        '<input data-of="qty" type="number" min="1" value="' + esc(o.qty == null ? 1 : o.qty) + '" aria-label="الكمية">' +
        '<input data-of="price" type="number" min="0" value="' + esc(o.price == null ? "" : o.price) + '" aria-label="الثمن">' +
        '<input data-of="label" value="' + esc(o.label || "") + '" placeholder="العنوان" aria-label="عنوان العرض">' +
        '<input data-of="badge" value="' + esc(o.badge || "") + '" placeholder="شارة" aria-label="شارة">' +
        '<button type="button" class="pr-offbtn" data-b="m-deloffer" data-j="' + j + '" aria-label="حذف العرض">✕</button>' +
      "</div>";
    }).join("");
  }

  function paintModal() {
    var box = el("pr-modal"); if (!box) return;
    var p = st.edit; if (!p) { box.innerHTML = ""; return; }
    var hide = p.hide || {};
    var isNew = st.editIdx < 0;
    function inp(id, label, val, opt) {
      opt = opt || {};
      return '<div class="pr-f' + (opt.full ? " full" : "") + '"><label for="' + id + '">' + label + '</label><input id="' + id + '"' + (opt.type ? ' type="' + opt.type + '"' : "") + (opt.num ? ' inputmode="decimal"' : "") + ' value="' + esc(val == null ? "" : val) + '"></div>';
    }
    function area(id, label, val, ph) {
      return '<div class="pr-f full"><label for="' + id + '">' + label + '</label><textarea id="' + id + '" placeholder="' + esc(ph || "") + '">' + esc(val || "") + "</textarea></div>";
    }
    box.innerHTML =
      '<div class="pr-mask"><div class="pr-modal" role="dialog" aria-modal="true" aria-labelledby="prm-h">' +
        '<div class="pr-mhd"><h2 id="prm-h">' + (isNew ? "منتوج جديد" : "تعديل المنتوج") + '</h2><button type="button" class="btn mini" data-b="m-close">إغلاق</button></div>' +
        '<div class="pr-grid">' +
          inp("e-name", "اسم المنتوج *", p.name, { full: true }) +
          '<div class="pr-f full"><label for="e-page">نوع الصفحة</label><select id="e-page">' + PAGES.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === normPage(p.page) ? " selected" : "") + '>' + o[1] + '</option>'; }).join("") + '</select></div>' +
          inp("e-headline", "العنوان الرئيسي (headline)", p.headline) +
          inp("e-subtitle", "الوصف الفرعي (subtitle)", p.subtitle) +
          inp("e-price", "الثمن * (دج)", p.price, { type: "number", num: true }) +
          inp("e-old", "الثمن القديم", p.oldPrice, { type: "number", num: true }) +
          inp("e-currency", "العملة", p.currency || "دج") +
          inp("e-stock", "المخزون", p.stock, { type: "number", num: true }) +
          inp("e-min", "الحد الأدنى للمخزون", p.minStock, { type: "number", num: true }) +
          inp("e-cost", "التكلفة (سعر الشراء)", p.cost, { type: "number", num: true }) +
          inp("e-sizes", "المقاسات (فاصلة بينهم)", (p.sizes || []).join(", ")) +
          inp("e-colors", "الألوان (فاصلة بينهم)", (p.colors || []).join(", ")) +
          area("e-images", "الصور — رابط فكل سطر", (p.images || []).join("\n"), "https://…") +
          area("e-desc", "الوصف", p.description, "وصف المنتوج…") +
          area("e-bullets", "النقاط (✅ …) — سطر لكل نقطة", (p.bullets || []).join("\n"), "✅ …") +
        "</div>" +
        '<div class="pr-sec"><h3>العروض (الكمية ← الثمن)</h3><div id="e-offers">' + offersForm(p.offers || []) + '</div>' +
          '<button type="button" class="btn mini" data-b="m-addoffer">+ زيد عرض</button></div>' +
        '<div class="pr-sec"><h3>واش يبان للزبون فالمتجر</h3>' +
          '<label class="pr-tg"><input type="checkbox" id="e-active"' + (p.active !== false ? " checked" : "") + '> المنتوج كامل يبان فالمتجر</label>' +
          '<div class="pr-tgls">' + HIDE_KEYS.map(function (k) {
            return '<label class="pr-tg"><input type="checkbox" data-hide="' + k + '"' + (hide[k] ? "" : " checked") + "> " + esc(HIDE_LABELS[k] || k) + "</label>";
          }).join("") + "</div>" +
          '<p class="sub">شيل العلامة = الخانة تتخبى على الزبون (الثمن القديم، الوصف، العروض، المقاسات، الصور…).</p>' +
        "</div>" +
        '<div class="pr-err" id="e-err" hidden></div>' +
        '<div class="pr-mfoot"><button type="button" class="btn primary" data-b="m-save">حفظ</button><button type="button" class="btn" data-b="m-close">إلغاء</button></div>' +
      "</div></div>";
  }

  function openEdit(idx) {
    st.blk = null; st.addEl = null;
    st.editIdx = idx;
    st.edit = idx < 0
      ? { id: "", page: "both", name: "", headline: "", subtitle: "", price: "", oldPrice: "", currency: "دج", images: [], bullets: [], description: "", sizes: [], colors: [], offers: [{ qty: 1, price: "", label: "", badge: "" }], stock: "", minStock: "", cost: "", active: true, hide: {} }
      : clone(st.draft[idx]);
    paintModal();
    var first = el("e-name"); if (first) { try { first.focus(); } catch (e) {} }
  }
  function closeModal() { st.edit = null; st.editIdx = -1; var b = el("pr-modal"); if (b) b.innerHTML = ""; }

  function readModal() {
    var e = st.edit; if (!e) return;
    function val(id) { var x = el(id); return x ? x.value : ""; }
    e.page = normPage(val("e-page"));
    e.name = val("e-name").trim();
    e.headline = val("e-headline").trim();
    e.subtitle = val("e-subtitle").trim();
    e.price = val("e-price");
    e.oldPrice = val("e-old");
    e.currency = val("e-currency").trim() || "دج";
    e.images = lines(val("e-images"));
    e.description = val("e-desc");
    e.bullets = lines(val("e-bullets"));
    e.sizes = csv(val("e-sizes"));
    e.colors = csv(val("e-colors"));
    e.stock = val("e-stock");
    e.minStock = val("e-min");
    e.cost = val("e-cost");
    var act = el("e-active"); e.active = act ? act.checked : true;
    var hide = {};
    if (st.root) {
      Array.prototype.slice.call(st.root.querySelectorAll("#pr-modal [data-hide]")).forEach(function (c) { if (!c.checked) hide[c.getAttribute("data-hide")] = true; });
      e.offers = Array.prototype.slice.call(st.root.querySelectorAll("#e-offers .pr-offrow")).map(function (row) {
        return {
          qty: row.querySelector('[data-of="qty"]').value,
          price: row.querySelector('[data-of="price"]').value,
          label: row.querySelector('[data-of="label"]').value.trim(),
          badge: row.querySelector('[data-of="badge"]').value.trim()
        };
      });
    }
    e.hide = hide;
  }
  function showErr(m) { var e = el("e-err"); if (e) { e.textContent = m; e.hidden = false; try { e.scrollIntoView({ block: "nearest" }); } catch (x) {} } }

  function saveModal() {
    readModal();
    var p = normalize(st.edit);
    if (!p.name) { showErr("حط اسم المنتوج"); return; }
    if (!(p.price > 0)) { showErr("حط ثمن صحيح (أكبر من 0)"); return; }
    if (st.editIdx < 0) {
      if (!p.id || st.draft.some(function (x) { return x.id === p.id; })) p.id = newId();
      st.draft.push(p);
    } else {
      st.draft[st.editIdx] = p;
    }
    closeModal();
    touch(); paint();
    st.toast("تحفظ فالقائمة — دوس «حفظ و نشر»");
  }

  function move(i, dir) {
    var j = i + dir;
    if (j < 0 || j >= st.draft.length) return;
    var t = st.draft[i]; st.draft[i] = st.draft[j]; st.draft[j] = t;
    touch(); paint();
  }
  function dup(i) {
    var p = clone(st.draft[i]); if (!p) return;
    p.id = newId();
    p.name = (p.name || "") + " (نسخة)";
    st.draft.splice(i + 1, 0, p);
    touch(); paint(); st.toast("تنسخ — عدّلو و «حفظ و نشر»");
  }
  function del(i) {
    var p = st.draft[i]; if (!p) return;
    if (!confirm("تحذف المنتوج «" + (p.name || "") + "»؟")) return;
    st.draft.splice(i, 1); touch(); paint();
  }

  /* ───────── GitHub: ربط + نشر ───────── */
  function openToken() {
    var box = el("pr-tk"); if (!box) return;
    var has = !!token();
    box.innerHTML = '<div class="pr-mask"><div class="pr-modal" role="dialog" aria-modal="true" aria-labelledby="tk-h">' +
      '<div class="pr-mhd"><h2 id="tk-h">ربط GitHub — مرة وحدة</h2><button type="button" class="btn mini" data-b="tk-close">إغلاق</button></div>' +
      '<p class="sub">«حفظ و نشر» يكتب مباشرة فـ <code>store/data.js</code> فالريبو <b>Mim797/cod-test</b> عبر GitHub API. لازم توكن GitHub — مرة وحدة، يتخزن غير فهاد المتصفح.</p>' +
      '<ol class="pr-steps">' +
        '<li>GitHub ← <b>Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token</b></li>' +
        '<li>Repository access: <b>Only select repositories → Mim797/cod-test</b></li>' +
        '<li>Permissions ← Repository permissions ← <b>Contents: Read and write</b></li>' +
        '<li>Generate token، انسخو (يبدا بـ <code>github_pat_</code>) و لصقو هنا</li>' +
      "</ol>" +
      '<div class="pr-f full"><label for="tk-in">توكن GitHub' + (has ? " (محفوظ — بدّلو إلا حبيت)" : "") + '</label><input id="tk-in" type="password" dir="ltr" autocomplete="off" placeholder="github_pat_…"></div>' +
      '<div class="pr-err" id="tk-err" hidden></div>' +
      '<div class="pr-mfoot"><button type="button" class="btn primary" data-b="tk-save">حفظ و تحقق</button>' +
        (has ? '<button type="button" class="btn bad" data-b="tk-clear">حذف التوكن</button>' : "") +
        '<button type="button" class="btn" data-b="dl">تحميل data.js</button>' +
      "</div>" +
      '<p class="sub">التوكن ما يتكتبش فالريبو ولا فـdata.js — غير فـlocalStorage تاع هاد الجهاز. تقدر تحيّدو من GitHub وقت ما حبيت.</p>' +
    "</div></div>";
  }
  function closeToken() { var b = el("pr-tk"); if (b) b.innerHTML = ""; }
  function setTkErr(m) { var e = el("tk-err"); if (e) { e.textContent = m; e.hidden = false; } }

  function tokenSave() {
    var inp = el("tk-in"), err = el("tk-err");
    var v = (inp ? inp.value : "").trim();
    if (err) err.hidden = true;
    if (!v) { setTkErr("لصق التوكن الأول"); return; }
    var btn = st.root && st.root.querySelector('[data-b="tk-save"]');
    if (btn) btn.disabled = true;
    api("/repos/" + REPO.owner + "/" + REPO.repo + "/contents/" + REPO.path + "?ref=" + REPO.branch, { token: v }).then(function (r) {
      if (btn) btn.disabled = false;
      if (!r.ok) { setTkErr(ghErr(r)); return; }
      lsSet(K.token, v);
      closeToken();
      paint();
      st.toast("GitHub تربط ✓ — دوكا «حفظ و نشر» يخدم");
    }).catch(function (e) {
      if (btn) btn.disabled = false;
      setTkErr("ما قدرتش نوصل لـGitHub: " + ((e && e.message) || e));
    });
  }

  function publish() {
    if (st.busy) return;
    if (!isDirty()) { st.toast("ما كاينش تغييرات"); return; }
    var patch = {}, prods = null;
    if (st.hasProducts) {
      prods = st.draft.map(normalize);
      for (var i = 0; i < prods.length; i++) {
        if (!prods[i].name) { st.toast("المنتوج رقم " + (i + 1) + " بلا اسم"); return; }
        if (!(prods[i].price > 0)) { st.toast("حط ثمن صحيح لـ «" + (prods[i].name || ("#" + (i + 1))) + "»"); return; }
      }
      var seen = {};
      prods.forEach(function (p) { if (!p.id || seen[p.id]) p.id = newId(); seen[p.id] = 1; });
      patch.products = prods;
    }
    if (st.hasUi) patch.ui = uiClean();
    if (st.hasDl) patch.delivery = clone(st.dl || {});
    if (!token()) { openToken(); return; }

    st.busy = true;
    var btn = el("pr-pub"), topBtn = el("pr-pub-top");
    function pubBtn(txt, dis) {
      [btn, topBtn].forEach(function (b) { if (b) { b.textContent = txt; b.disabled = !!dis; } });
    }
    pubBtn("جاري النشر…", true);
    function resetBtn() { pubBtn("حفظ و نشر", !st.dirty); }

    getContents().then(function (f) {
      var out = patchStore(f.text, patch);
      return api("/repos/" + REPO.owner + "/" + REPO.repo + "/contents/" + REPO.path, {
        method: "PUT",
        body: {
          message: "admin: update " + Object.keys(patch).join("+") + " (" + new Date().toISOString().replace("T", " ").slice(0, 16) + ")",
          content: b64enc(out),
          sha: f.sha,
          branch: REPO.branch
        }
      });
    }).then(function (r) {
      if (!r.ok) throw new Error(ghErr(r));
      st.busy = false;
      if (prods) { st.draft = prods; st.orig = clone(prods); setStoreProducts(clone(prods)); }
      if (st.hasUi) { st.ui = uiClean(); st.origUi = clone(st.ui); try { if (window.STORE) window.STORE.ui = clone(st.ui); } catch (e) {} }
      if (st.hasDl) { st.origDl = clone(st.dl); try { if (window.STORE) window.STORE.delivery = clone(st.dl); } catch (e) {} }
      lsDel(K.draft);
      st.dirty = false;
      resetBtn();
      paint();
      st.toast("تنشر ✅ — المتجر يتبدّل فـ~دقيقة");
    }).catch(function (e) {
      st.busy = false;
      resetBtn();
      st.toast("ما تنشرش: " + ((e && e.message) || e));
    });
  }

  function refresh(silent) {
    return getRaw().then(function (text) {
      var S = extractStore(text);
      if (st.dirty) { if (!silent) st.toast("عندك تغييرات ما تنشرتش — «تراجع» ولا «حفظ و نشر»"); return; }
      var arr = Array.isArray(S.products) ? S.products : [];
      st.orig = clone(arr); st.draft = clone(arr);
      setStoreProducts(clone(arr));
      if (S.ui) { st.ui = clone(S.ui); st.origUi = clone(S.ui); }
      if (S.delivery) { st.dl = clone(S.delivery); st.origDl = clone(S.delivery); }
      if (st.setRoot && st.setRoot.isConnected) renderSettings();
      if (st.root && st.root.isConnected) paint();
      if (!silent) st.toast("تحدّث من GitHub ✓");
    }).catch(function (e) {
      if (!silent) st.toast("ما قدرتش نجيب data.js: " + ((e && e.message) || e));
    });
  }

  function download() {
    getRaw().then(function (text) {
      var patch = {};
      if (st.hasProducts) patch.products = st.draft.map(normalize);
      if (st.hasUi) patch.ui = uiClean();
      if (st.hasDl) patch.delivery = clone(st.dl || {});
      var out = patchStore(text, patch);
      var blob = new Blob([out], { type: "text/javascript;charset=utf-8" });
      var url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = "data.js"; a.style.display = "none";
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} if (a.parentNode) a.parentNode.removeChild(a); }, 1200);
      st.toast("تحمّل data.js");
    }).catch(function (e) { st.toast("ما قدرتش نحمّل: " + ((e && e.message) || e)); });
  }

  /* ───────── الأحداث ───────── */
  function touch() {
    st.dirty = isDirty();
    if (st.dirty) {
      var o = { t: Date.now() };
      if (st.hasProducts) o.products = st.draft;
      if (st.hasUi) o.ui = st.ui;
      if (st.hasDl) o.delivery = st.dl;
      lsSet(K.draft, o);
    } else lsDel(K.draft);
  }

  function doBtn(b, target) {
    if (b === "add") { openEdit(-1); return; }
    if (b === "reload") { if (st.dirty && !confirm("عندك تغييرات ما تنشرتش — تتلغى. نكمل؟")) return; refresh(false); return; }
    if (b === "gh") { openToken(); return; }
    if (b === "publish") { publish(); return; }
    if (b === "discard") {
      if (!st.dirty) return;
      if (!confirm("تتراجع على كل التعديلات اللي ما تنشرتش؟")) return;
      st.draft = clone(st.orig); st.ui = clone(st.origUi); st.dl = clone(st.origDl);
      lsDel(K.draft); st.dirty = false;
      if (st.setRoot && st.setRoot.isConnected) renderSettings();
      paint(); st.toast("تراجعت"); return;
    }
    if (b === "m-close") { closeModal(); return; }
    if (b === "m-save") { saveModal(); return; }
    if (b === "m-addoffer") { readModal(); (st.edit.offers = st.edit.offers || []).push({ qty: 1, price: "", label: "", badge: "" }); paintModal(); return; }
    if (b === "m-deloffer") { readModal(); var j = Number(target.getAttribute("data-j")); (st.edit.offers || []).splice(j, 1); paintModal(); return; }
    if (b === "ae-close") { closeBox(); return; }
    if (b === "bl-save") { saveBlock(); return; }
    if (b === "bl-close") { closeBox(); return; }
    if (b === "marq-toggle") {
      st.ui.marqueeOn = !(st.ui.marqueeOn !== false);
      touch(); renderSettings(); return;
    }
    if (b === "marq-add") {
      st.ui.marquee = st.ui.marquee || [];
      st.ui.marquee.push("");
      touch(); renderSettings();
      var ins = st.setRoot ? st.setRoot.querySelectorAll("[data-marq]") : [];
      if (ins.length) { try { ins[ins.length - 1].focus(); } catch (e) {} }
      return;
    }
    if (b === "marq-del") {
      var mi = Number(target.getAttribute("data-i"));
      if (st.ui.marquee) st.ui.marquee.splice(mi, 1);
      touch(); renderSettings(); return;
    }
    if (b === "tk-save") { tokenSave(); return; }
    if (b === "tk-clear") { lsDel(K.token); closeToken(); paint(); st.toast("تحيد التوكن"); return; }
    if (b === "tk-close") { closeToken(); return; }
    if (b === "dl") { download(); return; }
  }

  function onChange(ev) {
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    if (t.hasAttribute("data-ptype")) {
      var i = Number(t.getAttribute("data-ptype"));
      var p = st.draft[i]; if (!p) return;
      p.page = normPage(t.value);
      touch(); paint();
      st.toast("نوع الصفحة: " + PAGE_LABEL[p.page] + " — دوس «حفظ و نشر»");
    }
  }

  function onClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var n;
    n = t.closest("[data-dwr-close]");
    if (n) { st.openId = null; paint(); return; }
    n = t.closest("[data-menu]");
    if (n) {
      var mIdx = Number(n.getAttribute("data-menu"));
      if (el("pr-acts")) closeMenu(); else openMenu(mIdx, n);
      return;
    }
    n = t.closest("[data-cset]");
    if (n) {
      st.ui = st.ui || {}; st.ui.colors = st.ui.colors || {};
      st.ui.colors.brand = n.getAttribute("data-cset");
      touch(); renderSettings(); return;
    }
    n = t.closest("[data-tg]");
    if (n) {
      var key = n.getAttribute("data-tg"), i = Number(n.getAttribute("data-i"));
      var p = st.draft[i]; if (!p) return;
      if (key === "__active") p.active = (p.active === false);
      else { p.hide = p.hide || {}; if (p.hide[key]) delete p.hide[key]; else p.hide[key] = true; }
      touch(); paint(); return;
    }
    n = t.closest("[data-lines]");
    if (n) {
      var li = Number(n.getAttribute("data-lines"));
      var lp = st.draft[li]; if (!lp) return;
      st.openId = (st.openId === lp.id) ? null : lp.id;
      paint(); return;
    }
    n = t.closest("[data-eye]");
    if (n) { var ey = st.draft[Number(n.getAttribute("data-i"))]; if (ey) toggleBlock(ey, n.getAttribute("data-eye")); return; }
    n = t.closest("[data-mvb]");
    if (n) {
      var mv = st.draft[Number(n.getAttribute("data-i"))];
      if (mv) moveBlock(mv, n.getAttribute("data-k"), n.getAttribute("data-mvb") === "up" ? -1 : 1);
      return;
    }
    n = t.closest("[data-editb]");
    if (n) { openBlockEdit(Number(n.getAttribute("data-i")), n.getAttribute("data-editb")); return; }
    n = t.closest("[data-delb]");
    if (n) { var db = st.draft[Number(n.getAttribute("data-i"))]; if (db) delBlock(db, n.getAttribute("data-delb")); return; }
    n = t.closest("[data-addel]");
    if (n) { openAddEl(Number(n.getAttribute("data-addel"))); return; }
    n = t.closest("[data-addblk]");
    if (n) { addBuilt(Number(n.getAttribute("data-i")), n.getAttribute("data-addblk")); closeBox(); return; }
    n = t.closest("[data-addtype]");
    if (n) { addCustom(Number(n.getAttribute("data-i")), n.getAttribute("data-addtype")); return; }
    n = t.closest("[data-up]"); if (n) { move(Number(n.getAttribute("data-up")), -1); return; }
    n = t.closest("[data-down]"); if (n) { move(Number(n.getAttribute("data-down")), 1); return; }
    n = t.closest("[data-edit]"); if (n) { openEdit(Number(n.getAttribute("data-edit"))); return; }
    n = t.closest("[data-dup]"); if (n) { dup(Number(n.getAttribute("data-dup"))); return; }
    n = t.closest("[data-del]"); if (n) { del(Number(n.getAttribute("data-del"))); return; }
    n = t.closest("[data-copy]"); if (n) { copyTxt(n.getAttribute("data-copy")); return; }
    n = t.closest("[data-b]"); if (n) { doBtn(n.getAttribute("data-b"), n); return; }
  }

  document.addEventListener("click", function (ev) {
    if (!el("pr-acts")) return;
    var t = ev.target;
    if (t && t.closest && (t.closest("#pr-acts") || t.closest("[data-menu]") || t.closest("#pr-modal"))) return;
    closeMenu();
  });
  window.addEventListener("resize", function () { closeMenu(); });
  window.addEventListener("scroll", function () { closeMenu(); }, true);
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    var onP = !!(st.root && st.root.isConnected), onS = !!(st.setRoot && st.setRoot.isConnected);
    if (!onP && !onS) return;
    if (el("pr-acts")) { closeMenu(); return; }
    var tk = el("pr-tk");
    if (tk && tk.innerHTML) { closeToken(); return; }
    if (st.blk || st.addEl) { closeBox(); return; }
    if (st.edit) { closeModal(); return; }
    if (st.openId) { st.openId = null; paint(); }
  });

  window.addEventListener("beforeunload", function (e) {
    if (st.dirty && ((st.root && st.root.isConnected) || (st.setRoot && st.setRoot.isConnected))) { e.preventDefault(); e.returnValue = ""; return ""; }
  });

  /* ───────── mount ───────── */
  function loadState() {
    var S = window.STORE || {};
    st.orig = clone(S.products || []); st.draft = clone(st.orig);
    st.ui = clone(S.ui || {}); st.origUi = clone(st.ui);
    st.dl = clone(S.delivery || {}); st.origDl = clone(st.dl);
    st.hasProducts = st.hasUi = st.hasDl = true;
    var saved = lsGet(K.draft, null);
    if (saved) {
      if (Array.isArray(saved.products)) st.draft = saved.products;
      if (saved.ui) st.ui = saved.ui;
      if (saved.delivery) st.dl = saved.delivery;
    }
    st.dirty = isDirty();
    st.inited = true;
  }

  function mount(root, opt) {
    st.root = root;
    st.setRoot = null;
    st.openId = null; closeMenu();
    st.toast = (opt && opt.toast) || function () {};
    if (!st.inited) loadState();
    root.innerHTML = shell();
    root.onclick = onClick;
    root.onchange = onChange;
    paint();
    if (st.dirty) st.toast("رجّعت التعديلات اللي ما تنشرتش");
    refresh(true);
  }

  function mountSettings(root, opt) {
    st.setRoot = root;
    st.root = null;
    st.toast = (opt && opt.toast) || function () {};
    if (!st.inited) loadState();
    renderSettings();
    root.onclick = onClick;
    root.oninput = onSettingsInput;
    root.onchange = onSettingsInput;
    if (st.dirty) st.toast("رجّعت التعديلات اللي ما تنشرتش");
    refresh(true);
  }

  window.PRODUCTS = {
    mount: mount,
    mountSettings: mountSettings,
    _t: {
      normalize: normalize, lit: lit, productsLiteral: productsLiteral,
      patchDataJs: patchDataJs, extractProducts: extractProducts, stable: stable,
      patchStore: patchStore, extractStore: extractStore, patchTop: patchTop, keySpans: keySpans
    }
  };
})();
