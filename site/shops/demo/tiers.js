/**
 * Showcase tiers. Prices are proposed introductory amounts for display only.
 * Feature flags decide what the template shows. Pictures stay in merchant.js.
 */
window.TURBO_MERCHANT_TIERS = [
  {
    id: "free",
    label: { ja: "無料掲載", en: "Free" },
    price: { ja: "0円", en: "¥0" },
    points: {
      ja: ["青い発見ピン", "基本的な店舗情報と写真", "店内に入らなくても、近くでGPSチェックイン"],
      en: ["Blue discovery pin", "Basic shop information and a photo", "GPS discovery nearby, without going inside"]
    },
    features: {
      intro: true,
      hours: true,
      map: true,
      line: true,
      restaurant: true
    }
  },
  {
    id: "standard",
    preparing: true,
    label: { ja: "スタンダード", en: "Standard" },
    price: { ja: "月額500円（税込）", en: "¥500 per month, tax included" },
    points: {
      ja: ["ゴールドのターボスポットピン", "紹介ページの充実", "店内QRでキャラクターを集める"],
      en: ["Gold Turbo Spot pin", "A fuller shop introduction", "In-store QR character collection"]
    },
    highlight: {
      ja: "毎月1日に新キャラクター登場！",
      en: "A new character on the 1st of every month!"
    },
    features: {
      intro: true,
      enhanced: true,
      hours: true,
      map: true,
      line: true,
      restaurant: true,
      collectible: true
    }
  },
  {
    id: "premium",
    preparing: true,
    label: { ja: "プレミアム", en: "Premium" },
    price: { ja: "月額1,000円（税込）", en: "¥1,000 per month, tax included" },
    points: {
      ja: ["スタンダードの内容", "オリジナルQRポスター", "月替わりカレンダー", "5ピースの応援パズル", "パズル完成時の花火", "お店のウェブサイトへのリンク"],
      en: ["Everything in Standard", "An original QR poster", "A monthly calendar", "A five-piece sponsored puzzle", "A fireworks celebration when the puzzle is completed", "A link to the shop’s website"]
    },
    features: {
      intro: true,
      enhanced: true,
      hours: true,
      map: true,
      line: true,
      restaurant: true,
      website: true,
      qrPoster: true,
      collectible: true,
      calendar: true,
      puzzle: true
    }
  }
];
