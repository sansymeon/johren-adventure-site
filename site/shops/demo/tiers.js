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
    featuredPoint: {
      ja: "毎月1本の縦型プロモーション動画とキャプション案",
      en: "One monthly vertical promotional video and suggested caption"
    },
    musicStory: {
      series: "Our Kyushu Love Story — 九州をめぐる恋物語",
      title: {
        ja: "音楽と物語で、お店の魅力を発信。",
        en: "Share what makes your business special through music and story."
      },
      body: {
        ja: "お店の写真や魅力を活かした、音楽付きの縦型プロモーション動画を毎月1本制作。SNSでお店を知ってもらう新しいきっかけをつくります。",
        en: "Each month, we create one vertical promotional video with music, built around your photos and what makes your business special. It gives people a new way to discover you on social media."
      },
      approach: {
        ja: "Ji-Ho（ジホ）などのバーチャルアーティストが登場する演出も、制作の方向性のひとつとしてご相談いただけます。毎月お届けするのは短い縦型動画です。",
        en: "Featuring a virtual artist such as Ji-Ho is one possible creative approach, subject to consultation. Each monthly video is a short vertical clip."
      },
      disclaimer: {
        ja: "※バーチャルアーティストの物語は、実在の観光地をモチーフにしたフィクションです。登場する施設や店舗との公式な提携を示すものではありません。",
        en: "This virtual artist story is fictional and does not imply an official partnership with any featured establishment."
      },
      example: {
        // Production example. Leave videoId empty to show only the preview image.
        videoId: "Dvzjt7hzxCw",
        image: "/media/shops/kyushu-love-story/itoshima.webp",
        width: 720,
        height: 1279,
        label: {
          ja: "制作例：Ji-Ho（ジホ）in 糸島",
          en: "Production example: Ji-Ho in Itoshima"
        },
        alt: {
          ja: "糸島の海辺で自撮りするバーチャルアーティスト、ジホとユイ",
          en: "Virtual artists Ji-Ho and Yui taking a selfie by the sea in Itoshima"
        },
        watch: {
          ja: "YouTubeで制作例を見る",
          en: "Watch the example on YouTube"
        }
      }
    },
    features: {
      musicStory: true,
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
