# Pally: applies page-type + links + CSS overflow + SW v3 on top of base commit 53ea252f
import os, subprocess, sys

BASE = "53ea252fd2117913a0538892b28becaaae27cf26"

def base(path):
    d = os.environ.get("PATCH_BASE_DIR")
    if d:
        return open(os.path.join(d, path), encoding="utf-8").read()
    return subprocess.check_output(["git", "show", BASE + ":" + path]).decode("utf-8")

def rep(s, old, new, count=1):
    c = s.count(old)
    if c != count:
        raise SystemExit("patch mismatch (%d != %d): %r" % (c, count, old[:70]))
    return s.replace(old, new, count)

# ── store/products.js ──
s = base("store/products.js")
s = rep(s, '''  var ORDER = ["id", "name",''',
'''  var PAGE_LABEL = { landing: "لاندينغ", product: "بروداكت", both: "الزوج" };
  var PAGES = [["landing", "لاندينغ (صفحة هبوط)"], ["product", "بروداكت (صفحة منتج)"], ["both", "الزوج (بجوج)"]];
  function normPage(v) { v = String(v || ""); return (v === "landing" || v === "product" || v === "both") ? v : "both"; }
  var ORDER = ["id", "page", "name",''',
s = rep(s, '''    o.id = String(p.id || "").trim();
    o.name = String(p.name || "").trim();''',
'''    o.id = String(p.id || "").trim();
    o.page = normPage(p.page);
    o.name = String(p.name || "").trim();''',
s = rep(s, '''  function shell() {''',
'''  function storeBase() { var o = ""; try { o = (location.origin && location.origin.indexOf("http") === 0) ? location.origin : ""; } catch (e) {} return (o || "https://cod-test.pages.dev") + "/"; }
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

  function shell() {''',
s = rep(s, '''        '<div class="pr-meta"><code class="pr-id">' + esc(p.id || "") + '</code>' +
          (hc ? '<span class="bdg warn">' + num(hc) + ' خانات مخفية</span>' : "") + '</div></td>' +''',
'''        '<div class="pr-meta"><code class="pr-id">' + esc(p.id || "") + '</code>' +
          '<span class="bdg pg">' + esc(PAGE_LABEL[normPage(p.page)]) + '</span>' +
          (hc ? '<span class="bdg warn">' + num(hc) + ' خانات مخفية</span>' : "") + '</div></td>' +''',
s = rep(s, '''    var missing = BLOCKS.filter(function (b) { return L.indexOf(b.k) < 0; });
    var img = (p.images || [])[0] || "";''',
'''    var missing = BLOCKS.filter(function (b) { return L.indexOf(b.k) < 0; });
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
      '</div>';''',
s = rep(s, '''        '<div class="dwr-tip">👁 يبان/يخفى · ↑ ↓ الترتيب · ✏️ تعديل · 🗑 حذف</div>' +
        '<div class="dwr-body">' +''',
'''        '<div class="dwr-tip">👁 يبان/يخفى · ↑ ↓ الترتيب · ✏️ تعديل · 🗑 حذف</div>' +
        pgHtml +
        '<div class="dwr-body">' +''',
s = rep(s, '''      '<button type="button" class="acts-mi" role="menuitem" data-lines="' + i + '">📄 السطور</button>' +''',
'''      '<button type="button" class="acts-mi" role="menuitem" data-lines="' + i + '">📄 السطور</button>' +
      '<button type="button" class="acts-mi" role="menuitem" data-copy="' + esc((linksFor(p)[0] || {}).u || "") + '">🔗 نسخ رابط الصفحة</button>' +''',
s = rep(s, '''          inp("e-name", "اسم المنتوج *", p.name, { full: true }) +''',
'''          inp("e-name", "اسم المنتوج *", p.name, { full: true }) +
          '<div class="pr-f full"><label for="e-page">نوع الصفحة</label><select id="e-page">' + PAGES.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === normPage(p.page) ? " selected" : "") + '>' + o[1] + '</option>'; }).join("") + '</select></div>' +''',
s = rep(s, '''      ? { id: "", name: "", headline: "",''',
'''      ? { id: "", page: "both", name: "", headline: "",''',
s = rep(s, '''    e.name = val("e-name").trim();''',
'''    e.page = normPage(val("e-page"));
    e.name = val("e-name").trim();''',
s = rep(s, '''    n = t.closest("[data-b]"); if (n) { doBtn(n.getAttribute("data-b"), n); return; }''',
'''    n = t.closest("[data-copy]"); if (n) { copyTxt(n.getAttribute("data-copy")); return; }
    n = t.closest("[data-b]"); if (n) { doBtn(n.getAttribute("data-b"), n); return; }''',
s = rep(s, '''  function onClick(ev) {''',
'''  function onChange(ev) {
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

  function onClick(ev) {''',
s = rep(s, '''    root.innerHTML = shell();
    root.onclick = onClick;
    paint();
    if (st.dirty) st.toast("رجّعت التعديلات اللي ما تنشرتش");''',
'''    root.innerHTML = shell();
    root.onclick = onClick;
    root.onchange = onChange;
    paint();
    if (st.dirty) st.toast("رجّعت التعديلات اللي ما تنشرتش");''',
open("store/products.js", "w", encoding="utf-8").write(s)

# ── store/products.css ──
c = base("store/products.css")
c = rep(c, '''.pr-tbl th{background:#f8fafc;color:#475569;font-weight:700;font-size:11.5px;text-align:right;padding:10px 12px;border-bottom:1px solid var(--line);white-space:nowrap;position:sticky;top:0;z-index:1}''',
'''.pr-tbl th{background:#f8fafc;color:#475569;font-weight:700;font-size:11.5px;text-align:right;padding:10px 12px;border-bottom:1px solid var(--line);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;position:sticky;top:0;z-index:1}
.pr-tbl th.c-act{padding-inline:4px;text-align:center}''',
c = rep(c, '''.bdg.off{background:#e2e8f0;color:#334155;border-color:#cbd5e1}''',
'''.bdg.off{background:#e2e8f0;color:#334155;border-color:#cbd5e1}
.bdg.pg{background:#eef2ff;color:#3730a3;border-color:#c7d2fe}''',
c = rep(c, '''.dwr-body{flex:1;min-width:0;overflow-y:auto;''',
'''.dwr-pg{padding:10px 14px;border-bottom:1px solid var(--line);background:#f8fafc;display:grid;gap:7px;flex:none}
.dwr-pg>label{font-size:12px;font-weight:700;color:#334155}
.dwr-pg select{font-family:inherit;font-size:13px;padding:8px 10px;border:1px solid #94a3b8;border-radius:10px;background:#fff;color:var(--ink);width:100%;min-width:0}
.dwr-pg select:focus{outline:2px solid #0f766e;outline-offset:1px}
.dwr-links{display:grid;gap:6px}
.dwr-link{display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:#fff;border:1px solid var(--line);border-radius:10px;padding:6px 8px}
.dwr-link b{font-size:11.5px;color:#334155;flex:none}
.dwr-link code{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:#475569;background:#f1f5f9;padding:2px 6px;border-radius:6px}
.dwr-link .btn{min-height:28px;padding:4px 8px;font-size:11.5px;text-decoration:none;display:inline-flex;align-items:center}
.dwr-body{flex:1;min-width:0;overflow-y:auto;''',
open("store/products.css", "w", encoding="utf-8").write(c)

# ── store/sw.js ──
w = base("store/sw.js")
i = w.find("var VER"); j = w.find("];", i) + 2
w = w[:i] + '''var VER = "bhb-v3";
var SHELL = [
  "./",
  "index.html",
  "thanks.html",
  "app.html",
  "data.js",
  "panel.css", "panel.js", "products.css", "products.js",
  "manifest.json",
  "logo-bhb.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"
];''' + w[j:]
open("store/sw.js", "w", encoding="utf-8").write(w)

# ── store/index.html ──
h = base("store/index.html")
js = open(".ghui/index_script.js", encoding="utf-8").read()
start = h.find('<script src="data.js"></script>')
s2 = h.find('<script>', start + 10)
e2 = h.find('</script>', s2)
if start < 0 or s2 < 0 or e2 < 0:
    raise SystemExit("index.html script markers not found")
h = h[:s2 + len('<script>')] + "\n" + js + h[e2:]
open("store/index.html", "w", encoding="utf-8").write(h)
print("patched ok")
