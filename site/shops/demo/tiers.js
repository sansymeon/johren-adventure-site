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
    id: "light",
    preparing: true,
    label: {
      ja: "ライトプラン",
      en: "Light Plan"
    },
    price: {
      ja: "月額2,980円（税込）",
      en: "¥2,980 per month, tax included"
    },
    points: {
      ja: [
        "カタログ楽曲10曲",
        "BGM利用証明書",
        "ゴールドのターボスポットピン",
        "店舗紹介ページ",
        "店舗専用QRコード",
        "ランダムなコレクションスタンプ"
      ],
      en: [
        "10 catalogue tracks",
        "BGM Usage Certificate",
        "Gold Turbo Spot pin",
        "Dedicated business profile",
        "Dedicated merchant QR code",
        "Random collectible stamps"
      ]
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
    label: {
      ja: "シグネチャープラン",
      en: "Signature Plan"
    },
    price: {
      ja: "月額4,980円（税込）",
      en: "¥4,980 per month, tax included"
    },
    points: {
      ja: [
        "カタログ楽曲8曲",
        "お店に合わせたオリジナルソング2曲",
        "毎月1本の縦型プロモーション動画とキャプション案",
        "BGM利用証明書",
        "ゴールドのターボスポットピン",
        "充実した店舗紹介ページ",
        "お店専用のキャラクター",
        "オリジナルQRポスター",
        "店舗オリジナルのコレクションスタンプ",
        "月替わりカレンダー",
        "5ピースの応援パズル",
        "ウェブサイト・SNSへのリンク"
      ],
      en: [
        "8 catalogue tracks",
        "2 personalized songs",
        "One monthly vertical promotional video and suggested caption",
        "BGM Usage Certificate",
        "Gold Turbo Spot pin",
        "Enhanced business profile",
        "Your own Turbo character",
        "Custom QR poster",
        "Branded collectible stamps",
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
