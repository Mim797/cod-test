/* ════════════════════════════════════════════════════════
   إعدادات المتجر — بدّل غير هذا الملف
   زيد/حيّد منتوج، زيد/حيّد عرض، خفي ولاية ولا بدّل ثمن التوصيل.
   ════════════════════════════════════════════════════════ */
window.STORE = {
  brand: "اسم المتجر",
  endpoint: "https://script.google.com/macros/s/AKfycbzaaaYNe6MD1m_eBubEkzojuh8mK5c_4cOmPI7JLNpKj8pAtAaDCso-hVnN2R6iEUCg/exec",
  whatsapp: "213XXXXXXXXX",

  /* التوصيل: الثمن الافتراضي + استثناءات لكل ولاية
     بدّل الثمن:  byWilaya: { "16": { home: 500, office: 400 } }
     خفي ولاية:  byWilaya: { "33": { off: true } }
     توصيل مجاني من مبلغ:  freeFrom: 8000 */
  delivery: { home: 600, office: 450, freeFrom: 0, byWilaya: {} },

  /* المنتوجات — زيد سطر ولا حيّد سطر */
  products: [
    {
      id: "offer",
      name: "اسم المنتج",
      headline: "اسم المنتج — عنوان يشدّ الزبون",
      subtitle: "سطر ولا زوج: للمن؟ شنو الخدمة؟",
      price: 4900,
      oldPrice: 6500,
      currency: "دج",
      images: [
        "https://placehold.co/900x900/e8f5ee/0a7a55.jpg?text=PHOTO+1",
        "https://placehold.co/900x900/e8f5ee/0a7a55.jpg?text=PHOTO+2"
      ],
      bullets: [
        "✅ ميزة أولى — قصيرة و واضحة",
        "✅ ميزة ثانية — علاش يشري؟",
        "🚚 التوصيل 58 ولاية",
        "📦 الدفع عند الاستلام"
      ],
      description: "وصف المنتوج بالتفصيل…",
      sizes: [],
      colors: [],
      /* العروض — زيد/حيّد */
      offers: [
        { qty: 1, price: 4900, label: "قطعة واحدة", badge: "" },
        { qty: 2, price: 8900, label: "قطعتان", badge: "الأكثر مبيعاً" },
        { qty: 3, price: 11900, label: "3 قطع", badge: "أفضل صفقة" }
      ]
    }
    /* ,
    { id: "produit-2", name: "منتوج آخر", price: 2500, oldPrice: 0, images: [], bullets: [], offers: [] } */
  ]
};
