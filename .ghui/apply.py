# -*- coding: utf-8 -*-
"""Assemble store/products.js (new UI) from the old base + 3 UI block files.
Self-verifying: checks the base blob sha and the final blob sha."""
import sys, hashlib

EXPECT_BASE = "f915c2d09023abed8e23c9c5ad14aaa79e9fa78c"
EXPECT_OUT = "31db332710f64bc5f25834f33482903d6db379ec"

REPLACEMENTS = [
    ("publish",
     '''    var btn = el("pr-pub");
    if (btn) { btn.disabled = true; btn.textContent = "جاري النشر…"; }
    function resetBtn() { if (btn) { btn.disabled = false; btn.textContent = "حفظ و نشر"; } }''',
     '''    var btn = el("pr-pub"), topBtn = el("pr-pub-top");
    function pubBtn(txt, dis) {
      [btn, topBtn].forEach(function (b) { if (b) { b.textContent = txt; b.disabled = !!dis; } });
    }
    pubBtn("جاري النشر…", true);
    function resetBtn() { pubBtn("حفظ و نشر", !st.dirty); }'''),
    ("colors-input",
     '''    else if (id === "s-dhome" || id === "s-doffice" || id === "s-dfree") {
      st.dl = st.dl || {}; st.hasDl = true;
      if (id === "s-dhome") st.dl.home = toNum(t.value);
      if (id === "s-doffice") st.dl.office = toNum(t.value);
      if (id === "s-dfree") st.dl.freeFrom = toNum(t.value);
    } else return;''',
     '''    else if (id === "s-dhome" || id === "s-doffice" || id === "s-dfree") {
      st.dl = st.dl || {}; st.hasDl = true;
      if (id === "s-dhome") st.dl.home = toNum(t.value);
      if (id === "s-doffice") st.dl.office = toNum(t.value);
      if (id === "s-dfree") st.dl.freeFrom = toNum(t.value);
    }
    else if (id === "s-cbrand" || id === "s-caccent") {
      st.ui = st.ui || {}; st.ui.colors = st.ui.colors || {};
      if (id === "s-cbrand") st.ui.colors.brand = t.value;
      if (id === "s-caccent") st.ui.colors.accent = t.value;
    } else return;'''),
    ("onclick-branches",
     '''    if (!t || !t.closest) return;
    var n;
    n = t.closest("[data-tg]");''',
     '''    if (!t || !t.closest) return;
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
    n = t.closest("[data-tg]");'''),
    ("keydown-listeners",
     '''  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    var onP = !!(st.root && st.root.isConnected), onS = !!(st.setRoot && st.setRoot.isConnected);
    if (!onP && !onS) return;
    var tk = el("pr-tk");
    if (tk && tk.innerHTML) { closeToken(); return; }
    if (st.blk || st.addEl) { closeBox(); return; }
    if (st.edit) closeModal();
  });''',
     '''  document.addEventListener("click", function (ev) {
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
  });'''),
    ("mount-reset",
     '''  function mount(root, opt) {
    st.root = root;
    st.setRoot = null;''',
     '''  function mount(root, opt) {
    st.root = root;
    st.setRoot = null;
    st.openId = null; closeMenu();'''),
]


def blob_sha(b):
    return hashlib.sha1(b"blob %d\0" % len(b) + b).hexdigest()


def cut(s, start_marker, end_marker, repl, label):
    a = s.find(start_marker)
    if a < 0:
        raise SystemExit("start not found: " + label)
    b = s.find(end_marker, a)
    if b < 0:
        raise SystemExit("end not found: " + label)
    return s[:a] + repl + s[b:]


def rep(s, old, new, label):
    n = s.count(old)
    if n != 1:
        raise SystemExit("replace %s: expected 1 match, got %d" % (label, n))
    return s.replace(old, new)


def main():
    base_p, render_p, drawer_p, settings_p, out_p = sys.argv[1:6]
    bb = open(base_p, "rb").read()
    if blob_sha(bb) != EXPECT_BASE:
        raise SystemExit("base blob sha mismatch: %s (size %d)" % (blob_sha(bb), len(bb)))
    s = bb.decode("utf-8")
    render = open(render_p, encoding="utf-8").read()
    drawer = open(drawer_p, encoding="utf-8").read()
    settings = open(settings_p, encoding="utf-8").read()
    print("blocks sha: render=%s drawer=%s settings=%s" % (
        blob_sha(render.encode("utf-8")), blob_sha(drawer.encode("utf-8")), blob_sha(settings.encode("utf-8"))))

    s = cut(s, "  /* ───────── الرسم ───────── */", "  function dirtyLabel() {", render, "render")
    s = cut(s, "  function editorRowHTML(p, i) {", "  function toggleBlock(p, k) {", drawer, "drawer")
    s = cut(s, "  /* ───────── إعدادات الواجهة", "  function renderSettings() {", settings, "settings")
    for (label, old, new) in REPLACEMENTS:
        s = rep(s, old, new, label)

    ob = s.encode("utf-8")
    print("out size=%d sha=%s expected=%s" % (len(ob), blob_sha(ob), EXPECT_OUT))
    if blob_sha(ob) != EXPECT_OUT:
        raise SystemExit("OUT SHA MISMATCH")
    open(out_p, "wb").write(ob)
    print("OK written " + out_p)


main()
