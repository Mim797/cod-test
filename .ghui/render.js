  /* ───────── الرسم ───────── */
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

