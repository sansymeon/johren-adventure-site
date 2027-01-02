/**
 * Renders TURBO_MERCHANT_DEMO with TURBO_MERCHANT_TIERS.
 * Switching tiers does not leave the page. Nothing here takes payment
 * or transfers a QR code.
 */
(function () {
  "use strict";
  var merchant = window.TURBO_MERCHANT_DEMO;
  var tiers = window.TURBO_MERCHANT_TIERS;
  var lang = (document.documentElement.lang || "ja").toLowerCase() === "en" ? "en" : "ja";
  var root = document.getElementById("merchant-showcase");
  if (!merchant || !tiers || !root) return;

  function t(bag) {
    return bag[lang] || bag.ja;
  }

  function copy() {
    return lang === "en" ? {
      demo: "Demo page",
      preparing: "In preparation",
      hours: "Opening hours",
      map: "Map and directions",
      line: "LINEでお問い合わせ",
      website: "Official Website",
      websiteNote: "A link to the shop’s own website. Not domain registration or hosting.",
      qrTitle: "Original QR poster",
      qrBody: "A cheerful illustrated QR poster for the counter or a table.",
      collectTitle: "Monthly collection",
      collectBody: "Guests can collect a character as a memento of their visit. The shop chooses which character to feature.",
      calendarTitle: "Monthly original calendar",
      calendarBody: "A calendar each month, combining a new illustration with a QR code. Use it in the shop, and as a reason for guests to come back.",
      puzzleTitle: "Original shop puzzle",
      puzzleBody: "An original five-piece puzzle for the shop. This Bistro Turbo example uses the Itoshima café illustration.",
      recruiting: "Service launch in preparation. Please contact us for details.",
      storyTitle: "Visit a shop and collect a digital sticker!",
      storyBody: "Turbo Adventures is a collection game about exploring the city and gathering characters and pictures.",
      storyVisit: "Visit a participating shop and scan its QR code to receive a digital sticker as a memento of your visit.",
      stepVisit: "Visit the shop",
      stepScan: "Scan the QR",
      stepSticker: "Receive a sticker",
      storyClose: "Guests leave with a memento, and a reason to come back.",
      storyEasy: "No app to install. No account to create.",
      offer: "Free basic listing",
      guaranteeTitle: "Early shops · 12-month price guarantee",
      guarantee: "From the day a paid service starts, an early shop keeps the introductory price for 12 months.",
      noLock: "No minimum term and no cancellation fee.",
      noCharge: "A basic map listing is free.",
      monthlyNote: "The same in-store QR code can reveal a new character and give guests a reason to come back.",
      later: "Any later price change will be announced in advance.",
      choose: "A free listing uses a blue discovery pin. Gold pins, in-store QR collections and other advanced features are optional examples, not part of the free listing.",
      studioTitle: "Music, video, artwork and social media content",
      studioBody: "Music, stories, artwork and social media content are produced by SanSymeon Productions. Ongoing SNS account management is not included.",
      fictional: "Bistro Turbo is a fictional demonstration shop.",
      showTitle: "What this page demonstrates",
      showItems: ["A free basic map listing", "The visit-and-collect experience for guests"],
      laterTitle: "Optional examples",
      laterItems: ["Gold merchant pin", "Choosing a character", "A custom QR poster, calendar and sponsored puzzle", "Promotional video and social media content from SanSymeon Productions"],
      optionalNote: "These are examples of future or optional opportunities. They are not included in the free listing.",
    } : {
      demo: "デモページ",
      preparing: "準備中",
      hours: "営業時間",
      map: "地図と行き方",
      line: "LINEでお問い合わせ",
      website: "公式ウェブサイト",
      websiteNote: "お店がすでにお持ちのウェブサイトへのリンクです。ドメインの取得や、ホームページの制作サービスではありません。",
      qrTitle: "オリジナルQRコードポスター",
      qrBody: "店頭やテーブルに設置できる、楽しいイラスト入りのQRコードポスターです。",
      collectTitle: "月替わりのコレクション",
      collectBody: "ご来店の記念に、キャラクターを集めて楽しめます。掲載するキャラクターはお店で選べます。",
      calendarTitle: "月替わりオリジナルカレンダー",
      calendarBody: "毎月新しいイラストとQRコードを組み合わせたカレンダーをご用意します。店頭でのご案内や、お客様の再来店のきっかけづくりにご活用いただけます。",
      puzzleTitle: "お店オリジナル応援パズル",
      puzzleBody: "お店の魅力を伝えるオリジナルの5ピースパズルです。ビストロ・ターボの見本は、糸島のカフェのイラストです。",
      recruiting: "サービス開始準備中。詳細はお気軽にお問い合わせください。",
      storyTitle: "お店を訪れて、デジタルステッカーを集めよう！",
      storyBody: "ターボ・アドベンチャーズは、街を探検しながらキャラクターや絵を集める、体験型コレクションゲームです。",
      storyVisit: "参加店舗を訪れ、お店のQRコードを読み取ることで、来店記念のデジタルステッカーを獲得できます。",
      stepVisit: "お店を訪問",
      stepScan: "QRを読み取る",
      stepSticker: "ステッカー獲得",
      storyClose: "お客様に、来店の記念と、また訪れたくなる楽しみを提供します。",
      storyEasy: "アプリのインストール・会員登録不要",
      offer: "無料の基本掲載",
      guaranteeTitle: "先行参加店舗限定・12か月間の価格保証",
      guarantee: "先行参加店舗は、有料サービスのご利用開始から12か月間、お試し価格でご利用いただけます。",
      noLock: "最低契約期間・解約金なし。",
      noCharge: "地図への基本掲載は無料です。",
      monthlyNote: "同じ店内QRコードで、毎月新しいキャラクターを楽しめる見本です。",
      later: "その後の価格変更は、事前にお知らせします。",
      choose: "無料掲載は青い発見ピンです。ゴールドの店舗ピン、店内QRのコレクション、そのほかの発展的な機能は任意の見本であり、無料掲載には含まれません。",
      studioTitle: "音楽、映像、アート、SNS向けコンテンツ",
      studioBody: "音楽、物語、アート、SNS向けコンテンツの制作はSanSymeon Productionsが担当します。SNSアカウントの継続運用は含みません。",
      fictional: "ビストロ・ターボは、架空の見本店です。",
      showTitle: "このページでご覧いただくこと",
      showItems: ["無料の基本掲載", "来店してステッカーを集める体験のご説明"],
      laterTitle: "任意の見本",
      laterItems: ["ゴールドの店舗ピン", "キャラクターの選択", "オリジナルQRポスター、カレンダー、応援パズル", "SanSymeon Productionsによるプロモーション映像とSNS向けコンテンツ"],
      optionalNote: "これらは今後の任意のご案内や見本です。無料掲載に含まれる特典ではありません。",
    };
  }

  var text = copy();
  var current = tiers[0].id;
  var cardMatch = (location.search || "").match(/[?&]card=(TA-\d{6})\b/);
  if (cardMatch) {
    try { sessionStorage.setItem("turbo.merchantCard", cardMatch[1]); } catch (error) { /* private mode */ }
  }
  var card = cardMatch ? cardMatch[1] : "";
  if (!card) {
    try { card = sessionStorage.getItem("turbo.merchantCard") || ""; } catch (error) { card = ""; }
  }
  if (!/^TA-\d{6}$/.test(card)) card = "";
  window.TURBO_MERCHANT_CARD = card;

  function tierById(id) {
    for (var i = 0; i < tiers.length; i++) if (tiers[i].id === id) return tiers[i];
    return tiers[0];
  }

  function stickerStrip(language) {
    var people = [
      ["turbo_confident_transparent.webp", "/media/turbo/poses/", "143", "ターボ", "Turbo"],
      ["captain_seagull_flying.webp", "/media/heroes/transparent/", "023", "キャプテン・シーガル", "Captain Seagull"],
      ["nibbles_dragon.webp", "/media/heroes/transparent/", "088", "ニブルズ", "Nibbles"],
      ["madame_lola_flamingo_moviestar.webp", "/media/heroes/transparent/", "072", "ローラ", "Lola"],
      ["sargeant_hooves_royalguard.webp", "/media/heroes/transparent/", "109", "フーズ軍曹", "Sergeant Hooves"],
      ["dame_henrietta_cluckington_chicken.webp", "/media/heroes/transparent/", "036", "アンリエッタ", "Henrietta"],
      ["bubbles_babydragon.webp", "/media/heroes/transparent/", "017", "バブルス", "Bubbles"],
      ["sir_humphrey_proboscis.webp", "/media/heroes/transparent/", "127", "ハンフリー", "Humphrey"]
    ];
    var html = "<section class=\"sticker-showcase\"><h2>" + (language === "en" ? "Look who you can collect!" : "こんなキャラクターが集められるよ！") + "</h2>";
    html += "<p>" + (language === "en" ? "Digital sticker rewards for a shop visit. They belong in the album, not on the page as decoration." : "来店のごほうびになるデジタルステッカーです。ページの飾りではなく、コレクション帳に入ります。") + "</p><ul class=\"sticker-row\">";
    people.forEach(function (person) {
      html += "<li><img src=\"" + person[1] + person[0] + "\" alt=\"\"><span>No. " + person[2] + "<br>" + (language === "en" ? person[4] : person[3]) + "</span></li>";
    });
    return html + "</ul></section>";
  }

  function block(title, body) {
    return "<section class=\"card\"><h2>" + title + "</h2>" + body + "</section>";
  }

  function musicStory(story) {
    var example = story.example;
    var image = "<img src=\"" + example.image + "\" width=\"" + example.width + "\" height=\"" + example.height + "\" alt=\"" + t(example.alt) + "\" loading=\"lazy\">";
    var media = "<span class=\"k-media\">" + image + "</span>";
    var link = "";
    if (example.videoId) {
      var url = "https://www.youtube.com/shorts/" + example.videoId;
      media = "<a class=\"k-media\" href=\"" + url + "\" target=\"_blank\" rel=\"noopener\" aria-label=\"" + t(example.watch) + "\">" + image + "<span class=\"k-play\" aria-hidden=\"true\">▶</span></a>";
      link = "<div class=\"k-links\"><a class=\"k-link\" href=\"" + url + "\" target=\"_blank\" rel=\"noopener\">" + t(example.watch) + "</a></div>";
    }
    return "<section class=\"kyushu-theme k-feature k-demo\" id=\"signature-story\">" + media +
      "<div class=\"k-body\"><div class=\"k-head\"><p class=\"k-series\">" + story.series + "</p><h2 class=\"k-title\">" + t(story.title) + "</h2></div>" +
      "<p class=\"k-example\">" + t(example.label) + "</p>" +
      "<p>" + t(story.body) + "</p><p>" + t(story.approach) + "</p>" + link +
      "<p class=\"k-disclaimer\">" + t(story.disclaimer) + "</p></div></section>";
  }

  function paint() {
    var tier = tierById("free");
    var f = tier.features;
    var html = "";
    html += "<p><span class=\"badge\">" + text.fictional + "</span></p>";
    html += "<section class=\"story\"><h2>" + text.storyTitle + "</h2><p>" + text.storyBody + "</p><p>" + text.storyVisit + "</p>";
    html += "<ol class=\"steps\"><li>" + text.stepVisit + "</li><li>" + text.stepScan + "</li><li>" + text.stepSticker + "</li></ol>";
    html += "<p>" + text.storyClose + "</p><p class=\"easy\">" + text.storyEasy + "</p></section>";
    html += stickerStrip(lang);
    html += "<p class=\"offer\">" + text.offer + "</p>";
    html += "<section class=\"plan is-on\"><h2>" + t(tier.label) + "</h2><p class=\"price\">" + t(tier.price) + "</p><ul>";
    t(tier.points).forEach(function (point) { html += "<li>" + point + "</li>"; });
    html += "</ul></section>";
    html += "<p class=\"choose\">" + text.choose + "</p>";
    html += "<section class=\"studio-note\"><h2>" + text.studioTitle + "</h2><p>" + text.studioBody + "</p><p><a href=\"" + (lang === "en" ? "https://sansymeon.com/en/shops/" : "https://sansymeon.com/shops/") + "\">SanSymeon Productions</a></p></section>";
    html += "<div class=\"shop-profile\"><article class=\"card\">";
    if (f.restaurant) html += "<img class=\"wide\" src=\"" + merchant.artwork.restaurant + "\" alt=\"\">";
    html += "<p class=\"eyebrow\">" + t(merchant.category) + "</p>";
    html += "<h1>" + t(merchant.name) + "</h1>";
    if (f.intro) html += "<p>" + t(merchant.intro) + "</p>";
    html += "<p>" + t(merchant.address) + "</p>";
    if (f.hours) html += "<p><strong>" + text.hours + "</strong><br>" + t(merchant.hours) + "</p>";
    html += "</article>";
    if (f.map || f.line) {
      html += "<div class=\"contact-row\">";
      if (f.map) html += "<a class=\"map-btn\" href=\"" + merchant.mapUrl + "\">" + text.map + "</a>";
      if (f.line) html += "<a class=\"line-btn\" href=\"" + merchant.lineUrl + "\">LINEでお問い合わせ</a>";
      html += "</div>";
    }
    html += "</div>";
    html += "<p class=\"choose\">" + text.optionalNote + "</p>";
    html += block(text.qrTitle, "<p>" + text.qrBody + "</p><img class=\"compact\" src=\"" + merchant.artwork.qrPoster + "\" alt=\"\">");
    html += block(text.collectTitle, "<p>" + text.collectBody + "</p><img class=\"compact\" src=\"" + merchant.artwork.collectible + "\" alt=\"\">");
    html += block(text.calendarTitle, "<p>" + text.calendarBody + "</p><img class=\"compact\" src=\"" + merchant.artwork.calendar + "\" alt=\"\">");
    html += block(text.puzzleTitle, "<p>" + text.puzzleBody + "</p><img class=\"natural\" src=\"" + merchant.artwork.puzzle + "\" alt=\"\"><p><a href=\"" + (lang === "en" ? "/en/guide/#puzzle" : "/guide/#puzzle") + "\">" + (lang === "en" ? "See how the 5, 10, 25 and 50 piece levels work" : "5・10・25・50ピースの進み方を見る") + "</a></p>");
    if (card) html += "<p class=\"status\">" + (lang === "en" ? "Card " : "カード ") + card + "</p>";
    html += "<section class=\"status\"><h2>" + text.showTitle + "</h2><ul>";
    text.showItems.forEach(function (item) { html += "<li>" + item + "</li>"; });
    html += "</ul><h2>" + text.laterTitle + "</h2><ul>";
    text.laterItems.forEach(function (item) { html += "<li>" + item + "</li>"; });
    html += "</ul><p>" + text.noCharge + "</p></section>";
    root.innerHTML = html;
  }

  paint();
})();
