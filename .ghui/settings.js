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
