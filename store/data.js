/* Store settings — edit this file */
window.STORE = {
  brand: "bhb store",
  endpoint: "https://script.google.com/macros/s/AKfycbzaaaYNe6MD1m_eBubEkzojuh8mK5c_4cOmPI7JLNpKj8pAtAaDCso-hVnN2R6iEUCg/exec",
  whatsapp: "213699375796",

  delivery: { home: 600, office: 450, freeFrom: 0, byWilaya: {} },

  products: [
    {
      id: "chachiya",
      name: "قشابية رجالية فاخرة",
      headline: "قشابية رجالية — دفء و أناقة",
      subtitle: "صوف طبيعي، للشتاء، كل المقاسات",
      price: 8500,
      oldPrice: 10500,
      currency: "دج",
      images: [
        "https://placehold.co/900x900/e8f5ee/0a7a55.jpg?text=GACHABIYA+1",
        "https://placehold.co/900x900/e8f5ee/0a7a55.jpg?text=GACHABIYA+2"
      ],
      bullets: ["✅ صوف طبيعي 100%", "✅ مقاسات من 52 إلى 60", "🚚 التوصيل 58 ولاية", "📦 الدفع عند الاستلام"],
      description: "قشابية رجالية تقليدية مصنوعة من الصوف الطبيعي.\n\n• متوفرة بعدة ألوان (بني، رمادي، كحلي)\n• مقاسات من 52 إلى 60\n• دافئة و مريحة للشتاء",
      sizes: ["52", "54", "56", "58", "60"],
      colors: ["بني", "رمادي", "كحلي"],
      offers: [
        { qty: 1, price: 8500, label: "قشابية واحدة", badge: "" },
        { qty: 2, price: 16000, label: "قشابيتان", badge: "توفّر 1000 دج" }
      ]
    },
    {
      id: "sarouel",
      name: "سروال نصف الساق",
      headline: "سروال نصف الساق — ريحة و راحة",
      subtitle: "قطن مريح، للدار و الخروج",
      price: 3200,
      oldPrice: 4000,
      currency: "دج",
      images: [
        "https://placehold.co/900x900/e8f5ee/0a7a55.jpg?text=SAROUEL+1",
        "https://placehold.co/900x900/e8f5ee/0a7a55.jpg?text=SAROUEL+2"
      ],
      bullets: ["✅ قطن 100%", "✅ جيوب جانبية", "🚚 التوصيل 58 ولاية", "📦 الدفع عند الاستلام"],
      description: "سروال نصف الساق قطني، مريح و خفيف.\n\n• مقاسات من M إلى XXL\n• ألوان متعددة",
      sizes: ["M", "L", "XL", "XXL"],
      colors: ["أسود", "كحلي", "بيج"],
      offers: [
        { qty: 1, price: 3200, label: "سروال واحد", badge: "" },
        { qty: 2, price: 5900, label: "سروالان", badge: "توفّر 500 دج" },
        { qty: 3, price: 8500, label: "3 سراول", badge: "أفضل صفقة" }
      ]
    },
    {
      id: "socks-pack",
      name: "باك جوارب شتوية رجالية",
      headline: "باك جوارب شتوية — 10 أزواج",
      subtitle: "قطن دافئ، مقاس 40-45",
      price: 2500,
      oldPrice: 3200,
      currency: "دج",
      images: [
        "https://placehold.co/900x900/e8f5ee/0a7a55.jpg?text=SOCKS+1",
        "https://placehold.co/900x900/e8f5ee/0a7a55.jpg?text=SOCKS+2"
      ],
      bullets: ["✅ 10 أزواج فالپاك", "✅ قطن دافئ للشتاء", "🚚 التوصيل 58 ولاية", "📦 الدفع عند الاستلام"],
      description: "باك جوارب شتوية رجالية، 10 أزواج.\n\n• مقاس 40-45\n• ألوان متنوعة\n• قطن دافئ و مريح",
      sizes: [],
      colors: [],
      offers: [
        { qty: 1, price: 2500, label: "باك واحد (10 أزواج)", badge: "" },
        { qty: 2, price: 4500, label: "باكين", badge: "توفّر 500 دج" },
        { qty: 3, price: 6200, label: "3 باكات", badge: "أفضل صفقة" }
      ]
    }
  ]
};
