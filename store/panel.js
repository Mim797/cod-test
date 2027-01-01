/* PANEL — محرّك الطلبات المشترك (جدول كامل كيما أوكتوماتيك + KPI + فلاتر + أعمدة + CSV + سلة محذوفات + cache)
   يخدم بـ app.html / dashboard.html / track.html — vanilla JS بلا أي مكتبة. */
(function () {
  "use strict";
  if (window.PANEL) return;
  var C = window.COD || {};
  var S = window.STORE || {};
  var esc = C.esc || function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var num = C.num || function (n) { return String(Math.round(Number(n) || 0)); };
  var wlabel = C.wilayaLabel || function (v) { return String(v == null ? "" : v); };
  var WIL = C.wilayas || S.wilayas || [];

  var K = {
    cache: "cod_orders_cache_v2",
    oldCache: "cod_track_cache_v1",
    cols: "cod_cols_v1",
    colsTrack: "cod_cols_track_v1",
    trash: "cod_trash_v1",
    log: "cod_confirm_v1"
  };

  function lsGet(k, d) { try { var s = localStorage.getItem(k); return s ? JSON.parse(s) : d; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var st = {
    view: "orders", root: null, toast: function () {},
    rows: [], loaded: false, loading: false, pending: null,
    updatedTs: 0, cached: false, failed: false, lastLoadAt: 0,
    q: "", status: "", wilaya: "", from: "", to: "", range: "all",
    sortK: "row", sortDir: "desc", page: 1, size: 25,
    vis: {}, trash: [], log: {}, openCols: false, openTrash: false,
    openFilters: false, openCards: {}
  };
  var subs = [];
  function notify() { for (var i = 0; i < subs.length; i++) { try { subs[i](); } catch (e) {} } }

  /* ───────── أدوات ───────── */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function stamp() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function clock(ts) { var d = new Date(ts); return pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds()); }
  function toNum(v) { if (v === null || v === undefined || v === "") return null; var n = Number(String(v).replace(/[^\d.-]/g, "")); return isNaN(n) ? null : n; }
  var CARRIERS = { guepex: "Guepex", yalidine: "Yalidine", zrexpress: "ZR Express", "zr express": "ZR Express", zr: "ZR Express" };
  function carrierName(v) { var s = String(v || "").trim(); if (!s || s.toLowerCase() === "none") return ""; return CARRIERS[s.toLowerCase()] || s; }

  function rowTime(r) {
    if (r.iso) { var a = Date.parse(r.iso); if (!isNaN(a)) return a; }
    if (r.ts_iso) { var b = Date.parse(r.ts_iso); if (!isNaN(b)) return b; }
    var d = String(r.date || "").trim();
    if (d) { var t = Date.parse(d.replace(" ", "T")); if (!isNaN(t)) return t; var t2 = Date.parse(d); if (!isNaN(t2)) return t2; }
    return NaN;
  }

  function respInfo(r) {
    var raw = r.resp || r.carrier_response || "";
    if (!raw) return { ok: null, text: "", raw: "", label: "" };
    var s = String(raw);
    try {
      var j = typeof raw === "string" ? JSON.parse(raw) : raw;
      var keys = j && typeof j === "object" ? Object.keys(j) : [];
      var first = keys.length ? j[keys[0]] : null;
      if (first && typeof first === "object") {
        if (first.success === true || first.success === "true") {
          return { ok: true, text: "تم الإرسال" + (first.order_id ? " · " + first.order_id : ""), raw: s, label: first.label || "" };
        }
        if (first.error || first.message) return { ok: false, text: String(first.error || first.message).slice(0, 40), raw: s, label: first.label || "" };
        return { ok: null, text: keys.slice(0, 2).join(", "), raw: s, label: first.label || "" };
      }
      if (j && typeof j === "object" && (j.error || j.message)) return { ok: false, text: String(j.error || j.message).slice(0, 40), raw: s, label: "" };
    } catch (e) {}
    return { ok: null, text: s.slice(0, 40), raw: s, label: "" };
  }

  function logKey(r) { return String(r.row) + ":" + String(r.phone || "").replace(/\D/g, "").slice(-4); }

  function enrich(src) {
    var r = {};
    for (var k in src) if (Object.prototype.hasOwnProperty.call(src, k)) r[k] = src[k];
    r._t = rowTime(r);
    r._price = toNum(r.price !== undefined ? r.price : r.product_price);
    r._del = toNum(r.delivery !== undefined ? r.delivery : r.delivery_price);
    var tot = toNum(r.total);
    if (r._price === null && r._del !== null && tot !== null) r._price = tot - r._del;
    if (r._del === null && r._price !== null && tot !== null) r._del = tot - r._price;
    var dt = String(r.delivery_type || r.dtype || r.d_type || "").toLowerCase();
    r._dtype = (dt === "office" || dt === "stopdesk" || dt === "stop_desk" || dt === "desk") ? "office" : (dt === "home" || dt === "domicile" ? "home" : "");
    var lg = st.log && st.log[logKey(r)];
    r._by = r.confirmed_by || r.confirmedBy || (lg && lg.by) || "";
    r._at = r.confirmed_at || r.confirmedAt || (lg && lg.at) || "";
    r._resp = respInfo(r);
    return r;
  }

  function stCls(s) {
    if (s === "جديد") return "new";
    if (s === "أُرسل") return "sent";
    if (s === "مؤكد") return "ok";
    if (s === "ملغى") return "bad";
    if (s === "مؤجل") return "sched";
    return "wait";
  }
  var STATUSES = ["جديد", "مؤكد", "مؤجل", "أُرسل", "ملغى"];
  var STATUS_COLOR = { "جديد": "#d97706", "مؤكد": "#15803d", "مؤجل": "#6d28d9", "أُرسل": "#1d4ed8", "ملغى": "#b91c1c" };

  /* ───────── الأعمدة (كيما Confirmation orders تاع أوكتوماتيك) ───────── */
  /* قائمة الإجراءات المنسدلة (زر ▼ واحد كيما أوكتوماتيك) */
  function actionItems(r) {
    var items = [];
    if (r.status !== "مؤكد" && r.status !== "ملغى") items.push({ a: "ok", t: "✅ تأكيد الطلب", c: "ok" });
    if (r.status !== "ملغى" && r.status !== "مؤكد" && r.status !== "مؤجل") items.push({ a: "later", t: "⏳ تأجيل", c: "sched" });
    if (r.tracking) items.push({ a: "bord", t: "📄 بورديرو", c: "" });
    else if (r.status !== "ملغى") items.push({ a: "send", t: "🚚 إرسال للشركة", c: "blue" });
    if (r.status !== "ملغى") items.push({ a: "cancel", t: "❌ إلغاء الطلب", c: "bad" });
    items.push({ a: "trash", t: "🗑 حذف من اللوحة", c: "ghost" });
    return items;
  }
  function actionsCell(r) {
    var row = esc(r.row);
    return '<button type="button" class="acts-btn" data-menu="' + row + '" aria-haspopup="menu" aria-expanded="false" aria-label="إجراءات الطلب" title="إجراءات">▼</button>';
  }

  var menu = null;
  function menuItems() { return menu && menu.el ? Array.prototype.slice.call(menu.el.querySelectorAll('[role="menuitem"]')) : []; }
  function menuMove(step) {
    var it = menuItems(); if (!it.length) return;
    var i = it.indexOf(document.activeElement);
    var j = i < 0 ? (step > 0 ? 0 : it.length - 1) : (i + step + it.length) % it.length;
    try { it[j].focus(); } catch (e) {}
  }
  function closeMenu(refocus) {
    if (!menu) return;
    var m = menu; menu = null;
    if (m.el && m.el.parentNode) m.el.parentNode.removeChild(m.el);
    if (m.trigger) { m.trigger.setAttribute("aria-expanded", "false"); if (refocus) { try { m.trigger.focus(); } catch (e) {} } }
    document.removeEventListener("pointerdown", onDocDown, true);
    document.removeEventListener("keydown", onDocKey, true);
    window.removeEventListener("resize", onWinMove);
    window.removeEventListener("scroll", onWinMove, true);
  }
  function onDocDown(ev) {
    if (!menu) return;
    var t = ev.target;
    if (menu.el && t && menu.el.contains(t)) return;
    if (menu.trigger && t && (menu.trigger === t || menu.trigger.contains(t))) return;
    closeMenu(false);
  }
  function onDocKey(ev) {
    if (!menu) return;
    var k = ev.key;
    if (k === "Escape") { ev.preventDefault(); ev.stopPropagation(); closeMenu(true); return; }
    if (k === "ArrowDown") { ev.preventDefault(); menuMove(1); return; }
    if (k === "ArrowUp") { ev.preventDefault(); menuMove(-1); return; }
    if (k === "Home") { ev.preventDefault(); var a = menuItems(); if (a[0]) a[0].focus(); return; }
    if (k === "End") { ev.preventDefault(); var b = menuItems(); if (b.length) b[b.length - 1].focus(); return; }
    if (k === "Tab") { closeMenu(false); return; }
  }
  function onWinMove(ev) {
    if (!menu) return;
    if (ev && ev.type === "scroll" && ev.target && menu.el && menu.el.contains(ev.target)) return;
    closeMenu(false);
  }
  function openMenu(btn) {
    var row = btn.getAttribute("data-menu");
    var r = getRow(row); if (!r) return;
    if (menu && menu.trigger === btn) { closeMenu(true); return; }
    closeMenu(false);
    var el = document.createElement("div");
    el.className = "acts-menu";
    el.setAttribute("role", "menu");
    el.setAttribute("aria-label", "إجراءات الطلب " + row);
    el.innerHTML = '<div class="acts-menu-h">إجراءات #' + esc(r.row) + (r.name ? ' · ' + esc(r.name) : '') + '</div>' +
      actionItems(r).map(function (it) {
        return '<button type="button" role="menuitem" class="acts-mi' + (it.c ? ' ' + it.c : '') + '" data-act="' + it.a + '" data-row="' + esc(r.row) + '">' + it.t + '</button>';
      }).join("");
    document.body.appendChild(el);
    var rc = btn.getBoundingClientRect();
    var mw = el.offsetWidth, mh = el.offsetHeight;
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var left = rc.left + rc.width / 2 - mw / 2;
    if (left + mw > vw - 8) left = vw - mw - 8;
    if (left < 8) left = 8;
    var top = rc.bottom + 6;
    if (top + mh > vh - 8) top = rc.top - mh - 6;
    if (top < 8) top = 8;
    el.style.left = Math.round(left) + "px";
    el.style.top = Math.round(top) + "px";
    menu = { el: el, trigger: btn };
    btn.setAttribute("aria-expanded", "true");
    document.addEventListener("pointerdown", onDocDown, true);
    document.addEventListener("keydown", onDocKey, true);
    window.addEventListener("resize", onWinMove);
    window.addEventListener("scroll", onWinMove, true);
    el.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("[data-act]") : null;
      if (!b) return;
      var act = b.getAttribute("data-act"), rw = b.getAttribute("data-row");
      ev.stopPropagation();
      closeMenu(false);
      doAction(act, rw, null);
    });
    var first = el.querySelector('[role="menuitem"]');
    if (first) { try { first.focus(); } catch (e) {} }
  }

  function defCols() {
    return [
      { k: "row", l: "#", on: true, num: true, cell: function (r) { return esc(r.row); }, text: function (r) { return r.row; } },
      { k: "source", l: "المصدر", on: true, cell: function (r) { return esc(r.source || r.utm_source || "المتجر"); }, text: function (r) { return r.source || r.utm_source || "المتجر"; } },
      { k: "date", l: "التاريخ", on: true, date: true, cls: "sub", cell: function (r) { return esc(r.date || "—"); }, text: function (r) { return r.date || ""; } },
      { k: "name", l: "الاسم الكامل", on: true, cls: "name", cell: function (r) { return esc(r.name || "—"); }, text: function (r) { return r.name || ""; } },
      { k: "phone", l: "الهاتف", on: true, cls: "ph", cell: function (r) { return esc(r.phone || "—"); }, text: function (r) { return r.phone || ""; } },
      { k: "status", l: "الحالة", on: true, cell: function (r) { return '<span class="tag ' + stCls(r.status) + '">' + esc(r.status || "—") + '</span>'; }, text: function (r) { return r.status || ""; } },
      { k: "address", l: "العنوان", on: true, cls: "wrap", cell: function (r) { return esc(r.address || r.notes || "—"); }, text: function (r) { return r.address || r.notes || ""; } },
      { k: "dc", l: "Dc", on: true, cell: function (r) { var c = carrierName(r.carrier); return c ? esc(c) : "—"; }, text: function (r) { return carrierName(r.carrier); } },
      { k: "dtype", l: "D Type", on: true, cell: function (r) { return r._dtype === "office" ? "مكتب" : (r._dtype === "home" ? "للدار" : "—"); }, text: function (r) { return r._dtype === "office" ? "مكتب" : (r._dtype === "home" ? "للدار" : ""); } },
      { k: "wilaya", l: "الولاية", on: true, cell: function (r) { return esc(wlabel(r.wilaya)); }, text: function (r) { return wlabel(r.wilaya); } },
      { k: "commune", l: "البلدية", on: true, cell: function (r) { return esc(r.commune || "—"); }, text: function (r) { return r.commune || ""; } },
      { k: "product", l: "المنتوج", on: true, cell: function (r) { return esc(r.product || "—"); }, text: function (r) { return r.product || ""; } },
      { k: "pprice", l: "ثمن المنتوج", on: true, num: true, cls: "num", cell: function (r) { return r._price === null ? "—" : num(r._price); }, text: function (r) { return r._price === null ? "" : r._price; } },
      { k: "dprice", l: "D price", on: true, num: true, cls: "num", cell: function (r) { return r._del === null ? "—" : num(r._del); }, text: function (r) { return r._del === null ? "" : r._del; } },
      { k: "total", l: "المجموع", on: true, num: true, cls: "num", cell: function (r) { return num(r.total); }, text: function (r) { return toNum(r.total) || 0; } },
      { k: "notes", l: "ملاحظات", on: true, cls: "wrap", cell: function (r) { return esc(r.notes || "—"); }, text: function (r) { return r.notes || ""; } },
      { k: "qty", l: "الكمية", on: true, num: true, cls: "num", cell: function (r) { return toNum(r.qty) === null ? "—" : num(r.qty); }, text: function (r) { return toNum(r.qty) || 0; } },
      { k: "tracking", l: "رقم التتبع", on: true, cell: function (r) { return r.tracking ? '<span class="track">' + esc(r.tracking) + '</span>' : "—"; }, text: function (r) { return r.tracking || ""; } },
      { k: "company", l: "الشركة", on: false, cell: function (r) { var c = carrierName(r.carrier); return c ? esc(c) : "—"; }, text: function (r) { return carrierName(r.carrier); } },
      { k: "resp", l: "رد الشركة", on: true, cell: function (r) { var x = r._resp; if (!x.text) return "—"; return '<span class="tag ' + (x.ok === true ? "ok" : (x.ok === false ? "bad" : "wait")) + '" title="' + esc(x.raw.slice(0, 300)) + '">' + esc(x.text) + '</span>'; }, text: function (r) { return r._resp.text || ""; } },
      { k: "confirmedBy", l: "من أكّد", on: true, cell: function (r) { return esc(r._by || "—"); }, text: function (r) { return r._by || ""; } },
      { k: "confirmedAt", l: "تاريخ التأكيد", on: true, date: true, cls: "sub", cell: function (r) { return esc(r._at || "—"); }, text: function (r) { return r._at || ""; } },
      { k: "actions", l: "إجراءات", on: true, fixed: true, noCsv: true, cell: actionsCell }
    ];
  }
  function colByKey(k) { var a = defCols(); for (var i = 0; i < a.length; i++) if (a[i].k === k) return a[i]; return null; }
  function isOn(c) { if (c.fixed) return true; return Object.prototype.hasOwnProperty.call(st.vis, c.k) ? !!st.vis[c.k] : !!c.on; }
  function visibleCols() { return defCols().filter(isOn); }
  function visKey() { return st.view === "track" ? K.colsTrack : K.cols; }

  /* ───────── cache ───────── */
  function readCache() {
    var o = lsGet(K.cache, null);
    if (o && o.rows) return o;
    o = lsGet(K.oldCache, null);
    if (o && o.rows) return o;
    return null;
  }
  function writeCache(rows) { lsSet(K.cache, { t: Date.now(), rows: rows }); }

  /* ───────── التحميل (JSONP واحد) ───────── */
  function load(force) {
    if (st.loading) return st.pending || Promise.resolve();
    if (!force && st.lastLoadAt && Date.now() - st.lastLoadAt < 1200) return Promise.resolve();
    st.loading = true; st.failed = false;
    paintMeta();
    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    var p = C.jsonp({ listorders: 1 }).then(function (d) {
      if (!d || !d.ok) throw new Error((d && d.error) || "خطأ");
      var rows = d.rows || [];
      var ms = Math.round(((window.performance && performance.now) ? performance.now() : Date.now()) - t0);
      st.loading = false; st.loaded = true; st.cached = false; st.failed = false;
      st.updatedTs = Date.now(); st.lastLoadAt = st.updatedTs;
      writeCache(rows);
      st.rows = rows.map(enrich);
      paintAll(); notify();
      try { console.info("[panel] refreshed in " + ms + "ms · " + rows.length + " rows"); } catch (e) {}
    }).catch(function () {
      st.loading = false; st.failed = true; st.lastLoadAt = Date.now();
      if (st.loaded) st.toast("تعذّر التحديث — كاين آخر نسخة محفوظة");
      paintAll(); notify();
    });
    st.pending = p;
    return p;
  }
  function ensure() {
    if (st.loading) return st.pending || Promise.resolve();
    if (st.loaded && Date.now() - st.lastLoadAt < 1200) return Promise.resolve();
    return load(false);
  }

  /* ───────── الفلترة ───────── */
  function trashSet() { var o = {}; for (var i = 0; i < st.trash.length; i++) o[String(st.trash[i].row)] = 1; return o; }
  function baseRows() { var tr = trashSet(); return st.rows.filter(function (r) { return !tr[String(r.row)]; }); }

  function bounds() {
    var now = new Date();
    var t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return { t0: t0, y0: t0 - 86400000, w0: t0 - 6 * 86400000, y: now.getFullYear(), m: now.getMonth() };
  }
  function inRangeKey(r, key, B) {
    if (key === "all") return true;
    if (isNaN(r._t)) return false;
    if (key === "today") return r._t >= B.t0;
    if (key === "yesterday") return r._t >= B.y0 && r._t < B.t0;
    if (key === "week") return r._t >= B.w0;
    if (key === "month") { var d = new Date(r._t); return d.getFullYear() === B.y && d.getMonth() === B.m; }
    return true;
  }
  function inRange(r, B) {
    if (st.from || st.to) {
      if (isNaN(r._t)) return false;
      if (st.from) { var f = new Date(st.from + "T00:00:00").getTime(); if (!isNaN(f) && r._t < f) return false; }
      if (st.to) { var t = new Date(st.to + "T23:59:59").getTime(); if (!isNaN(t) && r._t > t) return false; }
      return true;
    }
    return inRangeKey(r, st.range, B);
  }
  function filtered() {
    var B = bounds(), q = st.q.trim().toLowerCase();
    return baseRows().filter(function (r) {
      if (!inRange(r, B)) return false;
      if (st.status && r.status !== st.status) return false;
      if (st.wilaya && String(Number(r.wilaya)) !== String(Number(st.wilaya))) return false;
      if (q) {
        var hay = [r.name, r.phone, r.commune, r.product, r.tracking, wlabel(r.wilaya), r.notes, r.address, carrierName(r.carrier)].join(" ").toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }
  function sumTotal(rows) { var s = 0; for (var i = 0; i < rows.length; i++) if (rows[i].status !== "ملغى") s += Number(rows[i].total) || 0; return s; }

  function sortVal(col, r) {
    if (!col) return "";
    if (col.num) { var n = toNum(col.text ? col.text(r) : ""); return n === null ? -1e15 : n; }
    if (col.date) { if (col.k === "date") return isNaN(r._t) ? -1e15 : r._t; var t = Date.parse(String(col.text(r) || "").replace(" ", "T")); return isNaN(t) ? -1e15 : t; }
    return String(col.text ? col.text(r) : "").toLowerCase();
  }
  function sortRows(list) {
    var col = colByKey(st.sortK), dir = st.sortDir === "asc" ? 1 : -1;
    if (!col) return list;
    return list.slice().sort(function (a, b) {
      var x = sortVal(col, a), y = sortVal(col, b);
      if (x < y) return -dir;
      if (x > y) return dir;
      return (Number(a.row) || 0) - (Number(b.row) || 0);
    });
  }

  /* ───────── الهيكل ───────── */
  function titleOf() { return st.view === "track" ? "متابعة الطلبات" : "لوحة الطلبات"; }
  function shellHTML() {
    var ws = '<option value="">كل الولايات</option>' + WIL.map(function (w) { return '<option value="' + w[0] + '">' + w[0] + ' - ' + esc(w[1]) + '</option>'; }).join("");
    var ss = '<option value="">كل الحالات</option>' + STATUSES.map(function (s) { return '<option value="' + esc(s) + '">' + esc(s) + '</option>'; }).join("");
    return '' +
      '<div class="pn-top">' +
        '<div><h1>' + esc(titleOf()) + '</h1><div class="sub" id="pn-upd">—</div></div>' +
        '<div class="pn-topbtns">' +
          '<button type="button" class="btn primary" data-b="refresh">تحديث</button>' +
          (st.view === "orders" ? '<button type="button" class="btn" data-b="pushall">إرسال الطلبات الجديدة</button>' : '') +
        '</div>' +
      '</div>' +
      '<section class="kpis" id="pn-kpis" aria-label="إحصائيات الفترات"></section>' +
      '<div class="pn-chips" id="pn-chips" role="group" aria-label="تصفية بالحالة"></div>' +
      '<div class="pn-bar" role="search">' +
        '<label class="sr" for="pn-q">بحث</label><input id="pn-q" type="search" placeholder="بحث: اسم، هاتف، بلدية، منتوج، تتبع…" value="' + esc(st.q) + '">' +
        '<button type="button" class="btn pn-ftog" data-b="filters" id="pn-ftog" aria-expanded="false" aria-controls="pn-filters">⚙️ فلاتر<span id="pn-fcnt"></span></button>' +
        '<div class="pn-filters" id="pn-filters">' +
          '<label class="sr" for="pn-st">الحالة</label><select id="pn-st">' + ss + '</select>' +
          '<label class="sr" for="pn-w">الولاية</label><select id="pn-w">' + ws + '</select>' +
          '<label class="sr" for="pn-from">من تاريخ</label><input id="pn-from" type="date" aria-label="من تاريخ">' +
          '<label class="sr" for="pn-to">إلى تاريخ</label><input id="pn-to" type="date" aria-label="إلى تاريخ">' +
          '<button type="button" class="btn" data-b="reset">إعادة ضبط</button>' +
          '<button type="button" class="btn" data-b="csv">تصدير CSV</button>' +
          '<button type="button" class="btn" data-b="cols">⚙️ الأعمدة</button>' +
          '<button type="button" class="btn" data-b="trash">🗑️ المحذوفات <span id="pn-tcnt">0</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="pn-box" id="pn-cols" hidden></div>' +
      '<div class="pn-box" id="pn-trash" hidden></div>' +
      '<div class="card"><div class="tblwrap pn-tw"><table id="pn-tbl">' +
        '<thead><tr id="pn-head"></tr></thead>' +
        '<tbody id="pn-rows"></tbody>' +
      '</table></div><div class="pn-cards" id="pn-cards"></div></div>' +
      '<div class="pn-foot">' +
        '<div class="sub" id="pn-info" aria-live="polite"></div>' +
        '<div class="pn-pg">' +
          '<label class="sub" for="pn-size">في الصفحة</label>' +
          '<select id="pn-size"><option value="25">25</option><option value="50">50</option><option value="100">100</option></select>' +
          '<button type="button" class="btn mini" data-b="prev">السابق</button>' +
          '<span id="pn-pgno" class="sub"></span>' +
          '<button type="button" class="btn mini" data-b="next">التالي</button>' +
        '</div>' +
      '</div>';
  }

  /* ───────── الرسم ───────── */
  function el(id) { return document.getElementById(id); }

  function paintMeta() {
    var u = el("pn-upd"); if (!u) return;
    if (!st.updatedTs) { u.textContent = st.loading ? "جاري التحميل…" : (st.failed ? "تعذّر التحميل" : "—"); return; }
    u.textContent = "آخر تحديث: " + clock(st.updatedTs) + (st.cached ? " · محفوظ" : "") + (st.failed ? " · تعذّر التحديث" : "") + (st.loading ? " · جاري التحديث…" : "") + " · " + st.rows.length + " طلبات";
  }

  function paintKpis() {
    var fc = el("pn-fcnt");
    if (fc) { var nf = (st.status ? 1 : 0) + (st.wilaya ? 1 : 0) + ((st.from || st.to) ? 1 : 0); fc.textContent = nf ? " (" + nf + ")" : ""; }
    var box = el("pn-kpis"); if (!box) return;
    var B = bounds(), rows = baseRows();
    var defs = [["all", "الكل"], ["today", "اليوم"], ["yesterday", "أمس"], ["week", "الأسبوع"], ["month", "الشهر"]];
    var custom = !!(st.from || st.to);
    box.innerHTML = defs.map(function (d) {
      var list = rows.filter(function (r) { return inRangeKey(r, d[0], B); });
      var on = !custom && st.range === d[0];
      return '<button type="button" class="kpi kbtn' + (on ? " on" : "") + '" data-range="' + d[0] + '" aria-pressed="' + (on ? "true" : "false") + '">' +
        '<span class="k">' + d[1] + '</span><span class="v">' + list.length + '</span><span class="ks">' + num(sumTotal(list)) + ' دج</span></button>';
    }).join("");

    var chips = el("pn-chips");
    if (chips) {
      var per = rows.filter(function (r) { return inRange(r, B); });
      chips.innerHTML = STATUSES.map(function (s) {
        var n = 0; for (var i = 0; i < per.length; i++) if (per[i].status === s) n++;
        var on = st.status === s;
        return '<button type="button" class="chip' + (on ? " on" : "") + '" data-chip="' + esc(s) + '" aria-pressed="' + (on ? "true" : "false") + '">' +
          '<span class="dot" style="background:' + STATUS_COLOR[s] + '"></span>' + esc(s) + ' <b>' + n + '</b></button>';
      }).join("");
    }
  }

  /* ───────── كروت الهاتف (تحت 720px) — بدل جدول 23 عمود ───────── */
  function cardHTML(r) {
    var open = !!st.openCards[String(r.row)];
    var meta = [];
    if (r.product) meta.push(["المنتوج", r.product]);
    if (toNum(r.qty) !== null) meta.push(["الكمية", num(r.qty)]);
    if (r._price !== null) meta.push(["ثمن المنتوج", num(r._price) + " دج"]);
    if (r._del !== null) meta.push(["التوصيل", num(r._del) + " دج"]);
    if (r._dtype) meta.push(["نوع التوصيل", r._dtype === "office" ? "مكتب" : "للدار"]);
    if (r.commune) meta.push(["البلدية", r.commune]);
    if (r.address || r.notes) meta.push(["العنوان", r.address || r.notes]);
    if (r.tracking) meta.push(["رقم التتبع", r.tracking]);
    var cn = carrierName(r.carrier); if (cn) meta.push(["الشركة", cn]);
    if (r._resp && r._resp.text) meta.push(["رد الشركة", r._resp.text]);
    if (r._by) meta.push(["من أكّد", r._by + (r._at ? " · " + r._at : "")]);
    return '<article class="oc' + (open ? " open" : "") + '" data-card="' + esc(r.row) + '">' +
      '<div class="oc-head"><span class="oc-name">' + esc(r.name || "—") + '</span><span class="tag ' + stCls(r.status) + '">' + esc(r.status || "—") + '</span></div>' +
      '<div class="oc-mid"><span class="ph">' + esc(r.phone || "—") + '</span><span class="oc-sep">·</span><span>' + esc(wlabel(r.wilaya) || "—") + '</span></div>' +
      '<div class="oc-foot"><b class="oc-total">' + num(r.total) + ' <small>دج</small></b><span class="sub oc-date">' + esc(r.date || "") + '</span>' + actionsCell(r) + '</div>' +
      (open ? '<div class="oc-more">' + meta.map(function (x) {
        var ltr = (x[0] === "رقم التتبع" || x[0] === "رد الشركة");
        return '<div class="oc-r"><span>' + esc(x[0]) + '</span><b' + (ltr ? ' class="track"' : '') + '>' + esc(x[1]) + '</b></div>';
      }).join("") + '<button type="button" class="btn mini" data-menu="' + esc(r.row) + '" aria-haspopup="menu" aria-expanded="false">إجراءات الطلب ▼</button></div>' : '') +
    '</article>';
  }

  function skeletonRows(ncols) {
    var cells = ""; for (var i = 0; i < Math.min(ncols, 10); i++) cells += '<td><span class="sk"></span></td>';
    var out = ""; for (var j = 0; j < 6; j++) out += "<tr>" + cells + "</tr>";
    return out;
  }

  function paintTable() {
    var head = el("pn-head"), body = el("pn-rows");
    if (menu) closeMenu(false);
    if (!head || !body) return;
    var cols = visibleCols();
    head.innerHTML = cols.map(function (c) {
      if (c.fixed) return '<th scope="col">' + esc(c.l) + '</th>';
      var cur = st.sortK === c.k;
      var aria = cur ? (st.sortDir === "asc" ? "ascending" : "descending") : "none";
      var arrow = cur ? (st.sortDir === "asc" ? " ▲" : " ▼") : "";
      return '<th scope="col" aria-sort="' + aria + '"><button type="button" class="thb" data-sort="' + c.k + '" title="ترتيب حسب ' + esc(c.l) + '">' + esc(c.l) + arrow + '</button></th>';
    }).join("");

    if (!st.loaded) {
      body.innerHTML = skeletonRows(cols.length);
      var cs0 = el("pn-cards"); if (cs0) cs0.innerHTML = '<div class="oc skc"><span class="sk"></span><span class="sk"></span></div><div class="oc skc"><span class="sk"></span><span class="sk"></span></div><div class="oc skc"><span class="sk"></span><span class="sk"></span></div>';
      setFoot("", 0, 1);
      return;
    }
    if (st.failed && !st.rows.length) {
      body.innerHTML = '<tr><td colspan="' + cols.length + '" class="empty">تعذّر التحميل — تحقق من الاتصال و اضغط «تحديث»</td></tr>';
      var cs1 = el("pn-cards"); if (cs1) cs1.innerHTML = '<div class="empty">تعذّر التحميل — تحقق من الاتصال و اضغط «تحديث»</div>';
      setFoot("", 0, 1);
      return;
    }
    var list = sortRows(filtered());
    var total = list.length;
    var pc = Math.max(1, Math.ceil(total / st.size));
    if (st.page > pc) st.page = pc;
    if (st.page < 1) st.page = 1;
    var start = (st.page - 1) * st.size;
    var view = list.slice(start, start + st.size);
    if (!total) body.innerHTML = '<tr><td colspan="' + cols.length + '" class="empty">ما كاينش نتائج</td></tr>';
    else {
      body.innerHTML = view.map(function (r) {
        var h = "<tr>";
        for (var i = 0; i < cols.length; i++) {
          var c = cols[i];
          var v = c.cell(r);
          if (v === "—") v = '<span class="nil">—</span>';
          h += '<td' + (c.cls ? ' class="' + c.cls + '"' : "") + ">" + v + "</td>";
        }
        return h + "</tr>";
      }).join("");
    }
    var cards = el("pn-cards");
    if (cards) cards.innerHTML = view.length ? view.map(cardHTML).join("") : '<div class="empty">ما كاينش نتائج</div>';
    var info = total ? ("عرض " + (start + 1) + "–" + Math.min(start + st.size, total) + " من " + total) : "0 طلب";
    setFoot(info, total, pc);
    var sz = el("pn-size"); if (sz) sz.value = String(st.size);
  }

  function setFoot(info, total, pc) {
    var i = el("pn-info"); if (i) i.textContent = info;
    var p = el("pn-pgno"); if (p) p.textContent = total ? ("صفحة " + st.page + " / " + pc) : "";
    var prev = st.root && st.root.querySelector('[data-b="prev"]');
    var next = st.root && st.root.querySelector('[data-b="next"]');
    if (prev) prev.disabled = st.page <= 1;
    if (next) next.disabled = st.page >= pc;
    var tc = el("pn-tcnt"); if (tc) tc.textContent = st.trash.length ? String(st.trash.length) : "";
  }

  function paintCols() {
    var box = el("pn-cols"); if (!box) return;
    box.hidden = !st.openCols;
    if (!st.openCols) { box.innerHTML = ""; return; }
    box.innerHTML = '<div class="pn-boxh"><b>إعدادات الأعمدة</b><button type="button" class="btn mini" data-b="cols-close">إغلاق</button></div>' +
      '<div class="colsgrid">' + defCols().filter(function (c) { return !c.fixed; }).map(function (c) {
        return '<label class="chk"><input type="checkbox" data-col="' + c.k + '"' + (isOn(c) ? " checked" : "") + '> ' + esc(c.l) + '</label>';
      }).join("") + '</div>' +
      '<div class="pn-boxf"><button type="button" class="btn mini" data-b="cols-reset">استرجاع الافتراضي</button></div>';
  }

  function paintTrash() {
    var box = el("pn-trash"); if (!box) return;
    box.hidden = !st.openTrash;
    if (!st.openTrash) { box.innerHTML = ""; return; }
    var t = st.trash || [];
    if (!t.length) { box.innerHTML = '<div class="pn-boxh"><b>سلة المحذوفات</b><button type="button" class="btn mini" data-b="trash-close">إغلاق</button></div><div class="empty">سلة المحذوفات فارغة</div>'; return; }
    box.innerHTML = '<div class="pn-boxh"><b>سلة المحذوفات (' + t.length + ')</b><button type="button" class="btn mini" data-b="trash-close">إغلاق</button></div>' +
      '<div class="tblwrap"><table><thead><tr><th>#</th><th>الاسم</th><th>الهاتف</th><th>المجموع</th><th>التاريخ</th><th>حُذف</th><th></th></tr></thead><tbody>' +
      t.map(function (x) {
        return '<tr><td>' + esc(x.row) + '</td><td>' + esc(x.name || "") + '</td><td class="ph">' + esc(x.phone || "") + '</td><td class="num">' + num(x.total) + '</td><td class="sub">' + esc(x.date || "") + '</td><td class="sub">' + esc(x.at || "") + '</td>' +
          '<td><button type="button" class="btn mini ok" data-b="restore" data-row="' + esc(x.row) + '">استرجاع</button> <button type="button" class="btn mini bad" data-b="purge" data-row="' + esc(x.row) + '">حذف نهائي</button></td></tr>';
      }).join("") + '</tbody></table></div>';
  }

  function paintAll() { paintMeta(); paintKpis(); paintTable(); paintCols(); paintTrash(); }

  /* ───────── الإجراءات ───────── */
  function getRow(n) { for (var i = 0; i < st.rows.length; i++) if (String(st.rows[i].row) === String(n)) return st.rows[i]; return null; }

  function rememberConfirm(r) {
    st.log = st.log || {};
    st.log[logKey(r)] = { by: "المستخدم", at: stamp() };
    lsSet(K.log, st.log);
  }

  function doAction(act, n, btn) {
    var r = getRow(n);
    if (!r) return;
    if (act === "bord") { openBord(r); return; }
    if (act === "trash") { softDelete(r); return; }
    if (btn) btn.disabled = true;
    function done(msg) { if (msg) st.toast(msg); return load(true); }
    function fail(e) { if (btn) btn.disabled = false; st.toast("فشل: " + ((e && e.message) || "خطأ")); }

    if (act === "ok") {
      st.toast("جاري تأكيد الطلب…");
      C.jsonp({ setstatus: n, v: "مؤكد" }).then(function (d) {
        if (d && d.ok === false) { if (btn) btn.disabled = false; st.toast("فشل: " + (d.error || "خطأ")); return; }
        rememberConfirm(r);
        return done("تأكّد الطلب");
      }).catch(fail);
    } else if (act === "later") {
      st.toast("جاري التأجيل…");
      C.jsonp({ setstatus: n, v: "مؤجل" }).then(function (d) {
        if (d && d.ok === false) { if (btn) btn.disabled = false; st.toast("فشل: " + (d.error || "خطأ")); return; }
        return done("تأجّل الطلب");
      }).catch(fail);
    } else if (act === "send") {
      st.toast("جاري الإرسال للشركة…");
      C.jsonp({ pushone: n }).then(function (d) {
        if (d && d.ok) return done("تبعث " + (d.tracking || ""));
        if (btn) btn.disabled = false;
        st.toast("فشل: " + ((d && d.error) || "خطأ"));
      }).catch(fail);
    } else if (act === "cancel") {
      if (!confirm("تلغي الطلب تاع السطر " + n + "؟")) { if (btn) btn.disabled = false; return; }
      st.toast("جاري الإلغاء…");
      C.jsonp({ cancelone: n }).then(function (d) {
        if (d && d.ok) return done("تلغى الطلب");
        if (btn) btn.disabled = false;
        st.toast("فشل: " + ((d && d.error) || "خطأ"));
      }).catch(fail);
    } else if (btn) btn.disabled = false;
  }

  function openBord(r) {
    var label = r._resp && r._resp.label;
    var raw = String(r.resp || "");
    var m = raw.match(/https:\\?\/\\?\/guepex\.app[^"\\]+/);
    if (!label && m) label = m[0].replace(/\\\//g, "/");
    if (label) window.open(label, "_blank", "noopener");
    else st.toast("ما لقيتش رابط البورديرو");
  }

  function softDelete(r) {
    st.trash = st.trash || [];
    for (var i = 0; i < st.trash.length; i++) if (String(st.trash[i].row) === String(r.row)) return;
    st.trash.unshift({ row: r.row, name: r.name || "", phone: r.phone || "", total: r.total || 0, date: r.date || "", at: stamp() });
    lsSet(K.trash, st.trash);
    st.page = 1;
    paintKpis(); paintTable(); paintTrash();
    st.toast("تحذف من اللوحة — تقدر ترجّعو من «المحذوفات»");
  }

  function doButton(b, target) {
    if (b === "refresh") { load(true); return; }
    if (b === "pushall") {
      st.toast("جاري إرسال الطلبات الجديدة…");
      C.jsonp({ push: 1 }).then(function (d) {
        st.toast(d ? ("تبعث: " + (d.sent || 0) + " · فشل: " + (d.failed || 0)) : "تعذّر الإرسال");
        return load(true);
      }).catch(function (e) { st.toast("فشل: " + ((e && e.message) || "خطأ")); });
      return;
    }
    if (b === "reset") {
      st.q = ""; st.status = ""; st.wilaya = ""; st.from = ""; st.to = ""; st.range = "all"; st.page = 1;
      syncInputs(); paintKpis(); paintTable(); return;
    }
    if (b === "csv") { exportCsv(); return; }
    if (b === "filters") {
      st.openFilters = !st.openFilters;
      var fp = el("pn-filters"); if (fp) fp.classList.toggle("on", st.openFilters);
      var ft = el("pn-ftog"); if (ft) ft.setAttribute("aria-expanded", st.openFilters ? "true" : "false");
      return;
    }
    if (b === "cols") { st.openCols = !st.openCols; if (st.openCols) st.openTrash = false; paintCols(); paintTrash(); return; }
    if (b === "cols-close") { st.openCols = false; paintCols(); return; }
    if (b === "cols-reset") { st.vis = {}; lsSet(visKey(), {}); paintCols(); paintTable(); return; }
    if (b === "trash") { st.openTrash = !st.openTrash; if (st.openTrash) st.openCols = false; paintTrash(); paintCols(); return; }
    if (b === "trash-close") { st.openTrash = false; paintTrash(); return; }
    if (b === "restore" || b === "purge") {
      var row = target.getAttribute("data-row");
      if (b === "restore") st.trash = st.trash.filter(function (x) { return String(x.row) !== String(row); });
      else {
        if (!confirm("حذف نهائي؟ ما يقدرش يترجّع من اللوحة (الطلب يبقى فالشيت).")) return;
        st.trash = st.trash.filter(function (x) { return String(x.row) !== String(row); });
      }
      lsSet(K.trash, st.trash); paintKpis(); paintTable(); paintTrash(); return;
    }
    if (b === "prev") { if (st.page > 1) { st.page--; paintTable(); } return; }
    if (b === "next") { st.page++; paintTable(); return; }
  }

  function exportCsv() {
    var cols = visibleCols().filter(function (c) { return !c.noCsv; });
    var list = sortRows(filtered());
    var lines = [cols.map(function (c) { return csvCell(c.l); }).join(",")];
    for (var i = 0; i < list.length; i++) {
      var r = list[i], row = [];
      for (var j = 0; j < cols.length; j++) row.push(csvCell(cols[j].text ? cols[j].text(r) : ""));
      lines.push(row.join(","));
    }
    var blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    var d = new Date();
    var name = "cod-orders-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + pad(d.getHours()) + pad(d.getMinutes()) + ".csv";
    try {
      var url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = name; a.style.display = "none";
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} if (a.parentNode) a.parentNode.removeChild(a); }, 1200);
      st.toast("تصدير " + list.length + " طلب");
    } catch (e) { st.toast("تعذّر التصدير"); }
  }
  function csvCell(v) { var s = String(v == null ? "" : v); if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"'; return s; }

  /* ───────── ربط الأحداث ───────── */
  function syncInputs() {
    var e;
    e = el("pn-q"); if (e && e.value !== st.q) e.value = st.q;
    e = el("pn-st"); if (e) e.value = st.status;
    e = el("pn-w"); if (e) e.value = st.wilaya;
    e = el("pn-from"); if (e) e.value = st.from;
    e = el("pn-to"); if (e) e.value = st.to;
  }

  function bind() {
    var root = st.root;
    root.onclick = function (ev) {
      var t = ev.target;
      var n;
      n = t.closest ? t.closest("[data-sort]") : null;
      if (n) {
        var k = n.getAttribute("data-sort");
        if (st.sortK === k) st.sortDir = st.sortDir === "asc" ? "desc" : "asc";
        else { st.sortK = k; var c = colByKey(k); st.sortDir = (c && (c.num || c.date)) ? "desc" : "asc"; }
        paintTable(); return;
      }
      n = t.closest ? t.closest("[data-range]") : null;
      if (n) { st.range = n.getAttribute("data-range"); st.from = ""; st.to = ""; st.page = 1; syncInputs(); paintKpis(); paintTable(); return; }
      n = t.closest ? t.closest("[data-chip]") : null;
      if (n) { var s = n.getAttribute("data-chip"); st.status = st.status === s ? "" : s; st.page = 1; syncInputs(); paintKpis(); paintTable(); return; }
      n = t.closest ? t.closest("[data-menu]") : null;
      if (n) { ev.preventDefault(); openMenu(n); return; }
      n = t.closest ? t.closest("[data-card]") : null;
      if (n) {
        var cr = n.getAttribute("data-card");
        if (st.openCards[cr]) delete st.openCards[cr]; else st.openCards[cr] = true;
        paintTable(); return;
      }
      n = t.closest ? t.closest("[data-act]") : null;
      if (n) { doAction(n.getAttribute("data-act"), n.getAttribute("data-row"), n); return; }
      n = t.closest ? t.closest("[data-b]") : null;
      if (n) { doButton(n.getAttribute("data-b"), n); return; }
    };
    root.oninput = function (ev) {
      if (ev.target && ev.target.id === "pn-q") { st.q = ev.target.value; st.page = 1; paintTable(); }
    };
    root.onchange = function (ev) {
      var t = ev.target; if (!t) return;
      if (t.id === "pn-st") { st.status = t.value; st.page = 1; paintKpis(); paintTable(); return; }
      if (t.id === "pn-w") { st.wilaya = t.value; st.page = 1; paintKpis(); paintTable(); return; }
      if (t.id === "pn-from") { st.from = t.value; st.page = 1; paintKpis(); paintTable(); return; }
      if (t.id === "pn-to") { st.to = t.value; st.page = 1; paintKpis(); paintTable(); return; }
      if (t.id === "pn-size") { st.size = Number(t.value) || 25; st.page = 1; paintTable(); return; }
      if (t.getAttribute && t.getAttribute("data-col")) {
        st.vis = st.vis || {};
        st.vis[t.getAttribute("data-col")] = t.checked;
        lsSet(visKey(), st.vis);
        paintTable(); return;
      }
    };
  }

  /* ───────── mount ───────── */
  function mount(root, opt) {
    opt = opt || {};
    closeMenu(false);
    st.root = root;
    st.view = opt.view === "track" ? "track" : "orders";
    st.toast = opt.toast || function () {};
    st.vis = lsGet(visKey(), {}) || {};
    st.trash = lsGet(K.trash, []) || [];
    st.log = lsGet(K.log, {}) || {};
    if (!Array.isArray(st.trash)) st.trash = [];
    st.openCols = false; st.openTrash = false;
    st.openFilters = false; st.openCards = {};
    st.page = 1;
    root.innerHTML = shellHTML();
    syncInputs();
    bind();

    var c = readCache();
    if (c && c.rows && c.rows.length && !st.loaded) {
      st.rows = c.rows.map(enrich);
      st.loaded = true; st.cached = true;
      st.updatedTs = c.t || 0;
    }
    paintAll();
    notify();

    if (!st.loading && !(st.lastLoadAt && Date.now() - st.lastLoadAt < 1200)) load(false);

    // رجوع من bfcache: جدّد في الخلفية
    if (!window.__pnPageshow) {
      window.__pnPageshow = true;
      window.addEventListener("pageshow", function (e) {
        if (e.persisted && st.root) load(false);
      });
    }
  }

  window.PANEL = {
    mount: mount,
    ensure: ensure,
    load: load,
    getRows: function () { return st.rows; },
    updatedTs: function () { return st.updatedTs; },
    cached: function () { return st.cached; },
    loading: function () { return st.loading; },
    onChange: function (fn) { subs.push(fn); }
  };
})();
