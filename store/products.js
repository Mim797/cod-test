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
  var HIDE_LABELS = {
    images: "الصور", headline: "العنوان الرئيسي", subtitle: "الوصف الفرعي",
    oldPrice: "الثمن القديم", sizes: "المقاسات", colors: "الألوان",
    bullets: "النقاط (✅ …)", description: "الوصف", offers: "العروض"
  };
  var ORDER = ["id", "name", "headline", "subtitle", "price", "oldPrice", "currency", "images", "bullets", "description", "sizes", "colors", "offers", "stock", "minStock", "cost", "active", "hide"];
  var IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

  var st = { root: null, toast: function () {}, draft: [], orig: [], dirty: false, busy: false, edit: null, editIdx: -1 };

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
  function isDirty() { return stable(st.draft) !== stable(st.orig); }

  /* ───────── تنظيف المنتوج (شكل data.js) ───────── */
  function normalize(p) {
    p = p || {};
    var o = {};
    ORDER.forEach(function (k) { if (p[k] !== undefined) o[k] = p[k]; });
    Object.keys(p).forEach(function (k) { if (!(k in o)) o[k] = p[k]; });

    o.id = String(p.id || "").trim();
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
    HIDE_KEYS.forEach(function (k) { if (p.hide && p.hide[k]) h[k] = true; });
    if (Object.keys(h).length) o.hide = h; else delete o.hide;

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
  function shell() {
    return '' +
      '<div class="pn-top"><div><h1>المنتجات</h1><div class="sub" id="pr-sub">—</div></div>' +
        '<div class="pn-topbtns">' +
          '<button type="button" class="btn primary" data-b="add">+ منتوج جديد</button>' +
          '<button type="button" class="btn" data-b="reload">تحديث من GitHub</button>' +
          '<button type="button" class="btn" id="pr-gh" data-b="gh">ربط GitHub</button>' +
        '</div></div>' +
      '<section class="kpis" id="pr-kpis" aria-label="ملخص المنتجات"></section>' +
      '<div class="card"><div class="tblwrap"><table id="pr-tbl">' +
        '<thead><tr>' +
          '<th scope="col">#</th><th scope="col">الصورة</th><th scope="col">المنتوج</th><th scope="col">الثمن</th>' +
          '<th scope="col">الثمن القديم</th><th scope="col">العروض</th><th scope="col">الوصف</th>' +
          '<th scope="col">المقاسات / الألوان</th><th scope="col">المخزون</th><th scope="col">التكلفة</th>' +
          '<th scope="col">في المتجر</th><th scope="col">إجراءات</th>' +
        '</tr></thead>' +
        '<tbody id="pr-rows"></tbody>' +
      '</table></div></div>' +
      '<p class="note">كل تعديل يتحفظ فـ <code>store/data.js</code> فـ GitHub — «حفظ و نشر» يكتب الملف مباشرة، و المتجر يتبدّل من بعد (~دقيقة). المفاتيح «يبان / مخفي» تتحكم واش تشوف الخانة الزبون.</p>' +
      '<div class="pr-savebar" id="pr-savebar" hidden><div><span id="pr-sbmsg">عندك تغييرات ما تنشرت</span>' +
        '<button type="button" class="btn primary" id="pr-pub" data-b="publish">حفظ و نشر</button>' +
        '<button type="button" class="btn" data-b="discard">تراجع</button></div></div>' +
      '<div id="pr-modal"></div><div id="pr-tk"></div>';
  }

  function sw(key, i, visible, title) {
    return '<button type="button" class="sw' + (visible ? " on" : "") + '" data-tg="' + key + '" data-i="' + i + '" aria-pressed="' + (visible ? "true" : "false") + '"' + (title ? ' title="' + esc(title) + '"' : "") + '>' + (visible ? "يبان" : "مخفي") + "</button>";
  }

  function rowHTML(p, i, n) {
    var hide = p.hide || {};
    var img = (p.images || [])[0] || "";
    var offs = p.offers || [];
    var offersTxt = offs.length ? offs.slice(0, 3).map(function (o) { return num(o.qty) + "×" + num(o.price); }).join(" · ") : "—";
    var active = p.active !== false;
    return "<tr" + (active ? "" : ' class="off"') + ">" +
      '<td><div class="pr-ord"><button type="button" data-up="' + i + '"' + (i === 0 ? " disabled" : "") + ' aria-label="طلع">▲</button><button type="button" data-down="' + i + '"' + (i === n - 1 ? " disabled" : "") + ' aria-label="نزّل">▼</button><b>' + num(i + 1) + "</b></div></td>" +
      "<td>" + (img ? '<img class="pr-thumb" src="' + esc(img) + '" alt="" loading="lazy">' : '<div class="pr-noimg" aria-hidden="true">🖼</div>') + "<div>" + sw("images", i, !hide.images, "الصور") + "</div></td>" +
      '<td class="name"><div>' + esc(p.name || "—") + '</div><span class="pr-id">' + esc(p.id || "") + "</span>" +
        "<div>" + sw("headline", i, !hide.headline, "العنوان الرئيسي") + " " + sw("subtitle", i, !hide.subtitle, "الوصف الفرعي") + "</div></td>" +
      '<td class="num"><b>' + num(p.price) + "</b> " + esc(p.currency || "دج") + "</td>" +
      '<td class="pr-cell">' + (p.oldPrice ? '<span class="num">' + num(p.oldPrice) + "</span> " : "— ") + (p.oldPrice ? "<div>" + sw("oldPrice", i, !hide.oldPrice, "الثمن القديم") + "</div>" : "") + "</td>" +
      '<td class="pr-cell"><span class="num">' + offs.length + "</span><div>" + sw("offers", i, !hide.offers, "العروض") + "</div><small>" + esc(offersTxt) + "</small></td>" +
      '<td class="pr-cell">' + sw("description", i, !hide.description, "الوصف") + "<div>" + sw("bullets", i, !hide.bullets, "النقاط") + '</div><small>نقاط: ' + (p.bullets || []).length + "</small></td>" +
      '<td class="pr-cell">' + sw("sizes", i, !hide.sizes, "المقاسات") + "<small>" + esc((p.sizes || []).join("، ") || "—") + "</small><div>" + sw("colors", i, !hide.colors, "الألوان") + "</div><small>" + esc((p.colors || []).join("، ") || "—") + "</small></td>" +
      '<td class="num">' + (p.stock === undefined ? "—" : num(p.stock)) + (p.minStock !== undefined ? '<div class="sub">أدنى: ' + num(p.minStock) + "</div>" : "") + "</td>" +
      '<td class="num">' + (p.cost === undefined ? "—" : num(p.cost)) + "</td>" +
      '<td><button type="button" class="sw' + (active ? " on" : "") + '" data-tg="__active" data-i="' + i + '" aria-pressed="' + (active ? "true" : "false") + '">' + (active ? "يبان" : "مخفي") + "</button></td>" +
      '<td><div class="pr-acts"><button type="button" class="btn mini" data-edit="' + i + '">تعديل</button><button type="button" class="btn mini" data-dup="' + i + '">نسخ</button><button type="button" class="btn mini bad" data-del="' + i + '">حذف</button></div></td>' +
      "</tr>";
  }

  function paint() {
    var r = st.root; if (!r) return;
    st.dirty = isDirty();
    var total = st.draft.length, act = 0, hidden = 0, noStock = 0;
    st.draft.forEach(function (p) { if (p.active !== false) act++; else hidden++; if (p.stock === undefined) noStock++; });
    var k = el("pr-kpis");
    if (k) k.innerHTML =
      '<div class="kpi"><div class="k">المنتوجات</div><div class="v">' + num(total) + "</div></div>" +
      '<div class="kpi"><div class="k">ظاهرة فالمتجر</div><div class="v">' + num(act) + "</div></div>" +
      '<div class="kpi"><div class="k">مخفية</div><div class="v">' + num(hidden) + "</div></div>" +
      '<div class="kpi"><div class="k">بلا مخزون محدد</div><div class="v">' + num(noStock) + "</div></div>";
    var sub = el("pr-sub");
    if (sub) sub.textContent = total + " منتوجات · الترتيب هنا كيما يبان فالمتجر · من data.js";
    var body = el("pr-rows");
    if (body) body.innerHTML = st.draft.map(function (p, i) { return rowHTML(p, i, total); }).join("") || '<tr><td colspan="12" class="empty">ما كاينش منتوجات — دوس «+ منتوج جديد»</td></tr>';
    var bar = el("pr-savebar"); if (bar) bar.hidden = !st.dirty;
    var gh = el("pr-gh"); if (gh) gh.textContent = token() ? "GitHub: مربوط ✓" : "ربط GitHub";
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
    st.editIdx = idx;
    st.edit = idx < 0
      ? { id: "", name: "", headline: "", subtitle: "", price: "", oldPrice: "", currency: "دج", images: [], bullets: [], description: "", sizes: [], colors: [], offers: [{ qty: 1, price: "", label: "", badge: "" }], stock: "", minStock: "", cost: "", active: true, hide: {} }
      : clone(st.draft[idx]);
    paintModal();
    var first = el("e-name"); if (first) { try { first.focus(); } catch (e) {} }
  }
  function closeModal() { st.edit = null; st.editIdx = -1; var b = el("pr-modal"); if (b) b.innerHTML = ""; }

  function readModal() {
    var e = st.edit; if (!e) return;
    function val(id) { var x = el(id); return x ? x.value : ""; }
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
    var prods = st.draft.map(normalize);
    if (!isDirty()) { st.toast("ما كاينش تغييرات"); return; }
    for (var i = 0; i < prods.length; i++) {
      if (!prods[i].name) { st.toast("المنتوج رقم " + (i + 1) + " بلا اسم"); return; }
      if (!(prods[i].price > 0)) { st.toast("حط ثمن صحيح لـ «" + (prods[i].name || ("#" + (i + 1))) + "»"); return; }
    }
    var seen = {};
    prods.forEach(function (p) { if (!p.id || seen[p.id]) p.id = newId(); seen[p.id] = 1; });
    if (!token()) { openToken(); return; }

    st.busy = true;
    var btn = el("pr-pub");
    if (btn) { btn.disabled = true; btn.textContent = "جاري النشر…"; }
    function resetBtn() { if (btn) { btn.disabled = false; btn.textContent = "حفظ و نشر"; } }

    getContents().then(function (f) {
      var out = patchDataJs(f.text, prods);
      return api("/repos/" + REPO.owner + "/" + REPO.repo + "/contents/" + REPO.path, {
        method: "PUT",
        body: {
          message: "products: update from admin (" + new Date().toISOString().replace("T", " ").slice(0, 16) + ")",
          content: b64enc(out),
          sha: f.sha,
          branch: REPO.branch
        }
      });
    }).then(function (r) {
      if (!r.ok) throw new Error(ghErr(r));
      st.busy = false;
      st.draft = prods; st.orig = clone(prods);
      setStoreProducts(clone(prods));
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
      var arr = extractProducts(text);
      if (st.dirty) { if (!silent) st.toast("عندك تغييرات ما تنشرتش — «تراجع» ولا «حفظ و نشر»"); return; }
      st.orig = clone(arr); st.draft = clone(arr);
      setStoreProducts(clone(arr));
      if (st.root && st.root.isConnected) paint();
      if (!silent) st.toast("تحدّث من GitHub ✓");
    }).catch(function (e) {
      if (!silent) st.toast("ما قدرتش نجيب data.js: " + ((e && e.message) || e));
    });
  }

  function download() {
    getRaw().then(function (text) {
      var out = patchDataJs(text, st.draft.map(normalize));
      var blob = new Blob([out], { type: "text/javascript;charset=utf-8" });
      var url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = "data.js"; a.style.display = "none";
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} if (a.parentNode) a.parentNode.removeChild(a); }, 1200);
      st.toast("تحمّل data.js");
    }).catch(function (e) { st.toast("ما قدرتش نحمّل: " + ((e && e.message) || e)); });
  }

  /* ───────── الأحداث ───────── */
  function touch() { st.dirty = isDirty(); if (st.dirty) lsSet(K.draft, { t: Date.now(), products: st.draft }); else lsDel(K.draft); }

  function doBtn(b, target) {
    if (b === "add") { openEdit(-1); return; }
    if (b === "reload") { if (st.dirty && !confirm("عندك تغييرات ما تنشرتش — تتلغى. نكمل؟")) return; refresh(false); return; }
    if (b === "gh") { openToken(); return; }
    if (b === "publish") { publish(); return; }
    if (b === "discard") {
      if (!st.dirty) return;
      if (!confirm("تتراجع على كل التعديلات اللي ما تنشرتش؟")) return;
      st.draft = clone(st.orig); lsDel(K.draft); st.dirty = false; paint(); st.toast("تراجعت"); return;
    }
    if (b === "m-close") { closeModal(); return; }
    if (b === "m-save") { saveModal(); return; }
    if (b === "m-addoffer") { readModal(); (st.edit.offers = st.edit.offers || []).push({ qty: 1, price: "", label: "", badge: "" }); paintModal(); return; }
    if (b === "m-deloffer") { readModal(); var j = Number(target.getAttribute("data-j")); (st.edit.offers || []).splice(j, 1); paintModal(); return; }
    if (b === "tk-save") { tokenSave(); return; }
    if (b === "tk-clear") { lsDel(K.token); closeToken(); paint(); st.toast("تحيد التوكن"); return; }
    if (b === "tk-close") { closeToken(); return; }
    if (b === "dl") { download(); return; }
  }

  function onClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var n;
    n = t.closest("[data-tg]");
    if (n) {
      var key = n.getAttribute("data-tg"), i = Number(n.getAttribute("data-i"));
      var p = st.draft[i]; if (!p) return;
      if (key === "__active") p.active = (p.active === false);
      else { p.hide = p.hide || {}; if (p.hide[key]) delete p.hide[key]; else p.hide[key] = true; }
      touch(); paint(); return;
    }
    n = t.closest("[data-up]"); if (n) { move(Number(n.getAttribute("data-up")), -1); return; }
    n = t.closest("[data-down]"); if (n) { move(Number(n.getAttribute("data-down")), 1); return; }
    n = t.closest("[data-edit]"); if (n) { openEdit(Number(n.getAttribute("data-edit"))); return; }
    n = t.closest("[data-dup]"); if (n) { dup(Number(n.getAttribute("data-dup"))); return; }
    n = t.closest("[data-del]"); if (n) { del(Number(n.getAttribute("data-del"))); return; }
    n = t.closest("[data-b]"); if (n) { doBtn(n.getAttribute("data-b"), n); return; }
  }

  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape" || !st.root || !st.root.isConnected) return;
    var tk = el("pr-tk");
    if (tk && tk.innerHTML) { closeToken(); return; }
    if (st.edit) closeModal();
  });

  window.addEventListener("beforeunload", function (e) {
    if (st.dirty && st.root && st.root.isConnected) { e.preventDefault(); e.returnValue = ""; return ""; }
  });

  /* ───────── mount ───────── */
  function mount(root, opt) {
    st.root = root;
    st.toast = (opt && opt.toast) || function () {};
    var S = window.STORE || {};
    st.orig = clone(S.products || []);
    st.draft = clone(st.orig);
    var saved = lsGet(K.draft, null);
    if (saved && Array.isArray(saved.products)) {
      st.draft = saved.products;
      st.dirty = isDirty();
    } else st.dirty = false;
    root.innerHTML = shell();
    root.onclick = onClick;
    paint();
    if (st.dirty) st.toast("رجّعت التعديلات اللي ما تنشرتش");
    refresh(true);
  }

  window.PRODUCTS = {
    mount: mount,
    _t: { normalize: normalize, lit: lit, productsLiteral: productsLiteral, patchDataJs: patchDataJs, extractProducts: extractProducts, stable: stable }
  };
})();
