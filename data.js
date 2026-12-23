// ゆげ町の住民とルールカード、デモモード用キーワード判定
const RESIDENTS = [
  { name: "源さん", emoji: "👴", job: "温泉宿の主人", trait: "保守的だが情に厚い", x: 12, y: 58 },
  { name: "ミユ", emoji: "👩", job: "カフェ店主", trait: "新しいもの好き", x: 30, y: 66 },
  { name: "タロウ", emoji: "🧑‍🌾", job: "農家", trait: "自然と早起きが命", x: 48, y: 56 },
  { name: "ハナ", emoji: "👧", job: "小学生", trait: "好奇心のかたまり", x: 62, y: 68 },
  { name: "ケン", emoji: "🧑‍💻", job: "移住してきたエンジニア", trait: "効率厨", x: 76, y: 58 },
  { name: "お梅さん", emoji: "👵", job: "駄菓子屋", trait: "町の噂は全部知っている", x: 22, y: 78 },
  { name: "ダイスケ", emoji: "🧑‍🍳", job: "食堂の料理人", trait: "食いしん坊で陽気", x: 56, y: 80 },
  { name: "シロ", emoji: "🐱", job: "町の猫（自称・副町長）", trait: "気まぐれ", x: 86, y: 76 },
];

const BUILDINGS = ["♨️", "🏠", "☕", "🏫", "🍜", "🏪", "🌸", "⛩️"];

const RULE_CARDS = [
  "全員、朝は温泉に入ってから仕事を始める",
  "町中どこでも猫をなでてよい。むしろ推奨",
  "金曜日は全員で歌いながら歩く",
  "観光客には必ず地元の言葉で挨拶する",
  "夜9時以降、町は静かにする",
  "余った野菜は無人販売所で無料で分ける",
  "月に一度、全員で川の掃除をする",
  "仕事は週4日。金曜は祭りの準備の日",
  "新しい店を開く人には町が家賃を半分出す",
  "子どもは宿題の代わりに町の手伝いをする",
  "全員、1日1回は誰かをほめる",
  "温泉たまごを町の通貨にする",
  "雨の日は全員傘を貸し借りする",
  "町に木を100本植える",
  "観光バスは町外れに止め、歩いて入る",
  "夕方5時に全員でラジオ体操をする",
  "困っている人がいたら、まずお茶を出す",
  "町のお金で足湯を3か所増やす",
];

// デモ判定: キーワードカテゴリ → メーター効果と住民の反応テンプレート
const RULE_EFFECTS = [
  { keys: ["猫", "ねこ", "犬", "動物"], effects: { happiness: 8, buzz: 4, money: -2, nature: 3, chaos: 5 },
    headline: "町中が猫カフェ状態に", lines: ["シロが副町長から町長に昇格した気でいる。", "観光客が猫目当てに増えた。", "魚屋だけが少し困っている。"] },
  { keys: ["温泉", "風呂", "足湯"], effects: { happiness: 9, buzz: 6, money: -3, nature: -1, chaos: 1 },
    headline: "湯けむりと笑顔が増えた", lines: ["朝風呂で全員つやつやだ。", "宿の予約が伸びている。", "仕事の開始が少し遅くなった。"] },
  { keys: ["歌", "音楽", "踊", "祭り", "まつり"], effects: { happiness: 8, buzz: 10, money: 3, nature: 0, chaos: 6 },
    headline: "町がちょっとしたフェス会場に", lines: ["商店街に歌声が響く。", "恥ずかしがり屋も3日で慣れた。", "昼寝中の人だけが被害者だ。"] },
  { keys: ["禁止", "ダメ", "だめ", "してはいけない", "罰"], effects: { happiness: -7, buzz: -4, money: 1, nature: 2, chaos: -5 },
    headline: "町は静かになったが、少し窮屈だ", lines: ["決まりは守られている。笑顔は減った。", "抜け道を探す若者が現れた。", "お梅さんの噂話が増えた。"] },
  { keys: ["無料", "タダ", "ただ", "分ける", "配る"], effects: { happiness: 7, buzz: 5, money: -8, nature: 1, chaos: 3 },
    headline: "分かち合いの輪が広がった", lines: ["無人販売所に行列ができた。", "町の財布は少し軽くなった。", "お礼の野菜が循環し始めた。"] },
  { keys: ["木", "自然", "川", "掃除", "花", "緑"], effects: { happiness: 5, buzz: 2, money: -4, nature: 11, chaos: -2 },
    headline: "町が緑に包まれていく", lines: ["川の水が澄んできた。", "鳥の声が増えた気がする。", "花粉症のケンが少し泣いている。"] },
  { keys: ["休み", "週4", "早く帰", "昼寝", "のんびり"], effects: { happiness: 9, buzz: 3, money: -5, nature: 2, chaos: -3 },
    headline: "みんなの顔色が良くなった", lines: ["夕方の足湯が満員だ。", "仕事の効率は意外と落ちていない。", "観光客ものんびりし始めた。"] },
  { keys: ["お金", "税", "通貨", "家賃", "値段", "売る"], effects: { happiness: -2, buzz: 6, money: 9, nature: -2, chaos: 4 },
    headline: "町のお金の流れが変わった", lines: ["商店街が活気づいた。", "計算が合わない店が出てきた。", "温泉たまごの両替所が繁盛している。"] },
  { keys: ["挨拶", "ほめる", "褒める", "ありがとう", "お茶"], effects: { happiness: 8, buzz: 3, money: 0, nature: 0, chaos: -2 },
    headline: "町の空気がやわらかくなった", lines: ["すれ違うたびに笑顔が増える。", "観光客が「いい町だね」と言う。", "ほめ言葉の在庫が足りない。"] },
  { keys: ["子ども", "子供", "学校", "宿題"], effects: { happiness: 6, buzz: 5, money: -2, nature: 2, chaos: 7 },
    headline: "子どもたちが町を走り回る", lines: ["ハナが町内パトロール隊長になった。", "大人は少し疲れている。", "町の将来は明るい。"] },
  { keys: ["夜", "静か", "9時"], effects: { happiness: 3, buzz: -5, money: -3, nature: 3, chaos: -6 },
    headline: "星空がよく見える町になった", lines: ["宿の客がぐっすり眠れる。", "夜の食堂は早じまいになった。", "フクロウが戻ってきた。"] },
  { keys: ["朝", "早起き", "体操", "運動", "走る"], effects: { happiness: 4, buzz: 4, money: 1, nature: 1, chaos: 2 },
    headline: "朝の町に活気が戻った", lines: ["ラジオ体操の輪が広がった。", "パン屋が早朝から繁盛している。", "夜型のケンだけが眠そうだ。"] },
  { keys: ["食べ", "食堂", "料理", "野菜", "たまご", "卵"], effects: { happiness: 7, buzz: 6, money: 4, nature: 0, chaos: 3 },
    headline: "町の胃袋が満たされた", lines: ["ダイスケの食堂に行列ができた。", "新しい名物が生まれそうだ。", "体重計が町中で売れている。"] },
  { keys: ["観光", "客", "バス", "歩く"], effects: { happiness: 2, buzz: 8, money: 7, nature: -3, chaos: 5 },
    headline: "観光客でにぎわう町に", lines: ["商店街は大繁盛だ。", "静けさを求める住民は少し疲れた。", "猫のシロが観光大使に任命された。"] },
];

const DEFAULT_EFFECT = {
  effects: { happiness: 2, buzz: 2, money: 0, nature: 0, chaos: 4 },
  headline: "新しいルールが町を揺らした",
  lines: ["住民たちは様子を見ながら従っている。", "思わぬところで副作用が出ている。", "お梅さんが「面白くなってきたね」と笑った。"],
};

const METERS = [
  { key: "happiness", label: "😊 幸福", color: "#f59e0b" },
  { key: "buzz", label: "🎉 にぎわい", color: "#ec4899" },
  { key: "money", label: "💰 町の財布", color: "#10b981" },
  { key: "nature", label: "🌿 自然", color: "#22c55e" },
  { key: "chaos", label: "🌀 カオス", color: "#8b5cf6" },
];

if (typeof module !== "undefined") module.exports = { RESIDENTS, BUILDINGS, RULE_CARDS, RULE_EFFECTS, DEFAULT_EFFECT, METERS };
