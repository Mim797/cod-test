/* Store settings — edit this file (v2) */
window.STORE = {
  brand: "اسم المتجر",
  endpoint: "https://script.google.com/macros/s/AKfycbzaaaYNe6MD1m_eBubEkzojuh8mK5c_4cOmPI7JLNpKj8pAtAaDCso-hVnN2R6iEUCg/exec",
  whatsapp: "213XXXXXXXXX",
  delivery: { home: 600, office: 450, freeFrom: 0, byWilaya: {} },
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
      bullets: ["✅ ميزة أولى", "✅ ميزة ثانية", "🚚 التوصيل 58 ولاية", "📦 الدفع عند الاستلام"],
      description: "وصف المنتوج بالتفصيل…",
      sizes: [],
      colors: [],
      offers: [
        { qty: 1, price: 4900, label: "قطعة واحدة", badge: "" },
        { qty: 2, price: 8900, label: "قطعتان", badge: "الأكثر مبيعاً" },
        { qty: 3, price: 11900, label: "3 قطع", badge: "أفضل صفقة" }
      ]
    }
  ]
};
