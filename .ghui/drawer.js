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
    return '<div class="dwr-mask" data-dwr-close="1"></div>' +
      '<aside class="dwr" role="dialog" aria-modal="true" aria-labelledby="dwr-h">' +
        '<div class="dwr-h">' +
          (img ? '<img class="dwr-th" src="' + esc(img) + '" alt="">' : '<span class="dwr-th ph" aria-hidden="true">🖼</span>') +
          '<div class="dwr-ht"><b id="dwr-h">سطور صفحة المنتوج</b><small>' + esc(p.name || "") + '</small></div>' +
          '<button type="button" class="dwr-x" data-dwr-close="1" aria-label="إغلاق">✕</button>' +
        '</div>' +
        '<div class="dwr-tip">👁 يبان/يخفى · ↑ ↓ الترتيب · ✏️ تعديل · 🗑 حذف</div>' +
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

