/**
 * Public merchant showcase plans.
 * Internal premium ID retained for compatibility.
 */
window.TURBO_MERCHANT_TIERS = [
  {
    id: "free",
    label: { ja: "無料掲載", en: "Free listing" },
    price: { ja: "0円", en: "¥0" },
    points: {
      ja: [
        "青い発見ピン",
        "基本的な店舗情報と写真",
        "GPSチェックイン"
      ],
      en: [
        "Blue discovery pin",
        "Basic shop information and photo",
        "GPS check-in"
      ]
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
    id: "premium",
    preparing: true,
    label: {
      ja: "オリジナルBGM ＋ ターボ",
      en: "Original BGM + Turbo"
    },
    price: {
      ja: "月額4,980円（税込）",
      en: "¥4,980 per month, tax included"
    },
    points: {
      ja: [
        "毎月10曲のオリジナルBGM",
        "インストゥルメンタル8曲",
        "お店に合わせたオリジナルソング2曲",
        "ゴールドのターボスポットピン",
        "充実した店舗紹介ページ",
        "お店専用のキャラクター",
        "オリジナルQRポスター",
        "月替わりカレンダー",
        "5ピースの応援パズル",
        "ウェブサイト・SNSへのリンク"
      ],
      en: [
        "10 original music tracks every month",
        "8 instrumental tracks",
        "2 personalized songs",
        "Gold Turbo Spot pin",
        "Enhanced business profile",
        "Your own Turbo character",
        "Custom QR poster",
        "Monthly calendar",
        "Five-piece sponsored puzzle",
        "Website and social media links"
      ]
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
