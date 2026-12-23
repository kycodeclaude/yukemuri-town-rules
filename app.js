// 湯けむり町ルール帖 — ルールを決めるとAI住民が暮らし、町が変化する
const $ = (id) => document.getElementById(id);
const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));

const state = {
  day: 1, maxDays: 7,
  meters: { happiness: 55, buzz: 45, money: 50, nature: 60, chaos: 20 },
  rules: [], selected: null, apiKey: null, busy: false,
};

// ---------- デモモード判定（ローカル） ----------
function demoJudge(rule) {
  const scored = RULE_EFFECTS.map((e) => ({ e, n: e.keys.filter((k) => rule.includes(k)).length }))
    .filter((s) => s.n > 0).sort((a, b) => b.n - a.n);
  const hit = scored.length ? scored[0].e : DEFAULT_EFFECT;
  const jitter = () => Math.floor(Math.random() * 5) - 2;
  const effects = {};
  for (const m of METERS) effects[m.key] = (hit.effects[m.key] || 0) + jitter();
  const shuffled = [...RESIDENTS].sort(() => Math.random() - 0.5).slice(0, 4);
  const moods = ["😊", "🤔", "😲", "😌", "😅"];
  return {
    headline: hit.headline,
    sideEffect: hit.lines[hit.lines.length - 1],
    effects,
    reactions: shuffled.map((r, i) => ({
      name: r.name, emoji: r.emoji, mood: moods[i % moods.length],
      line: hit.lines[i % hit.lines.length],
    })),
  };
}

// ---------- ライブモード判定（Pollinations text model） ----------
async function aiJudge(rule) {
  const residents = RESIDENTS.map((r) => `${r.name}（${r.job}、${r.trait}）`).join("、");
  const prompt = `あなたは小さな温泉町「ゆげ町」のシミュレーションです。町長が新しいルール「${rule}」を施行しました。現在のルール: ${state.rules.join(" / ") || "なし"}。町の状態(0-100): 幸福${state.meters.happiness} にぎわい${state.meters.buzz} 財布${state.meters.money} 自然${state.meters.nature} カオス${state.meters.chaos}。住民: ${residents}。
ルールの良い面と、思わぬ副作用をユーモラスに描いてください。次のJSONだけを返してください:
{"headline":"その日の町の見出し(20字以内)","sideEffect":"思わぬ副作用を1文で","effects":{"happiness":-12から12の整数,"buzz":整数,"money":整数,"nature":整数,"chaos":整数},"reactions":[{"name":"住民名","mood":"絵文字1つ","line":"その住民らしい一言(40字以内)"}を4人分]}`;
  const res = await fetch("https://gen.pollinations.ai/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": `Bearer ${state.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "openai/gpt-5.4-nano",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 700,
    }),
  });
  if (!res.ok) throw new Error(`API ${res.status}`);
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || "";
  const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  json.reactions = (json.reactions || []).slice(0, 4).map((r) => {
    const known = RESIDENTS.find((x) => x.name === r.name);
    return { name: r.name, emoji: known ? known.emoji : "🧑", mood: r.mood || "🙂", line: r.line || "" };
  });
  if (!json.reactions.length) throw new Error("empty reactions");
  return json;
}

// ---------- 描画 ----------
function renderTown() {
  $("buildings").innerHTML = BUILDINGS.map((b, i) =>
    `<span class="building" style="left:${6 + i * 12}%">${b}</span>`).join("");
  $("residents").innerHTML = RESIDENTS.map((r, i) =>
    `<span class="resident" title="${r.name}（${r.job}）" style="left:${r.x}%;top:${r.y}%;animation-delay:${i * 0.35}s">${r.emoji}</span>`).join("");
  const fx = [];
  if (state.meters.nature >= 70) fx.push("🌸🌿🌸");
  if (state.meters.buzz >= 70) fx.push("🎏🏮🎏");
  if (state.meters.chaos >= 65) fx.push("💨🌀💨");
  if (state.meters.happiness >= 75) fx.push("✨💛✨");
  if (state.meters.money <= 25) fx.push("🍂");
  $("townFx").textContent = fx.join(" ");
  $("town").classList.toggle("chaotic", state.meters.chaos >= 65);
  $("dayLabel").textContent = `${Math.min(state.day, state.maxDays)}日目 / ${state.maxDays}日間`;
}

function renderMeters(delta = {}) {
  $("meters").innerHTML = METERS.map((m) => {
    const v = state.meters[m.key];
    const d = delta[m.key];
    const dText = d ? ` <span class="${d > 0 ? "up" : "down"}">${d > 0 ? "▲" : "▼"}${Math.abs(d)}</span>` : "";
    return `<div class="meter"><span class="meter-label">${m.label}${dText}</span>
      <div class="meter-bar"><div class="meter-fill" style="width:${v}%;background:${m.color}"></div></div>
      <span class="meter-val">${v}</span></div>`;
  }).join("");
}

function renderRules() {
  $("ruleList").innerHTML = state.rules.length
    ? state.rules.map((r, i) => `<li>${r} <button class="repeal" data-i="${i}" title="このルールを廃止">廃止</button></li>`).join("")
    : `<li class="empty">まだルールはありません。町長、最初のルールをどうぞ。</li>`;
  document.querySelectorAll(".repeal").forEach((b) => b.addEventListener("click", () => {
    const [gone] = state.rules.splice(Number(b.dataset.i), 1);
    addLog(`ルール「${gone}」を廃止した。町にほっとした空気が流れた。`);
    state.meters.chaos = clamp(state.meters.chaos - 4);
    state.meters.happiness = clamp(state.meters.happiness + 2);
    renderAll();
  }));
}

function addLog(text) {
  const li = document.createElement("li");
  li.textContent = `${Math.min(state.day, state.maxDays)}日目：${text}`;
  $("log").prepend(li);
}

function renderCards() {
  const pool = [...RULE_CARDS].filter((c) => !state.rules.includes(c));
  const cards = pool.sort(() => Math.random() - 0.5).slice(0, 3);
  state.selected = null;
  $("freeRule").value = "";
  $("enactBtn").disabled = true;
  $("ruleCards").innerHTML = cards.map((c) => `<button class="rule-card">🃏 ${c}</button>`).join("");
  document.querySelectorAll(".rule-card").forEach((btn, i) => btn.addEventListener("click", () => {
    document.querySelectorAll(".rule-card").forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    state.selected = cards[i];
    $("freeRule").value = "";
    $("enactBtn").disabled = false;
  }));
}

function renderAll(delta) { renderTown(); renderMeters(delta); renderRules(); }

// ---------- ゲーム進行 ----------
async function enact(rule) {
  if (state.busy) return;
  state.busy = true;
  $("loading").classList.remove("hidden");
  $("enactBtn").disabled = true;
  let result;
  try {
    result = state.apiKey ? await aiJudge(rule) : demoJudge(rule);
  } catch (e) {
    result = demoJudge(rule);
    addLog("（住民AIに接続できなかったので、町の声を直接聞いた）");
  }
  state.rules.push(rule);
  const delta = {};
  for (const m of METERS) {
    const d = Math.max(-15, Math.min(15, Number(result.effects?.[m.key]) || 0));
    delta[m.key] = d;
    state.meters[m.key] = clamp(state.meters[m.key] + d);
  }
  $("headline").textContent = `🗞️ ${result.headline}`;
  $("sideEffect").textContent = result.sideEffect ? `思わぬ副作用：${result.sideEffect}` : "";
  $("reactions").innerHTML = result.reactions.map((r) =>
    `<div class="reaction"><span class="r-emoji">${r.emoji}</span><div><strong>${r.name}</strong> ${r.mood}<br>${r.line}</div></div>`).join("");
  addLog(`「${rule}」を施行。${result.headline}。`);
  $("gameScreen").classList.add("hidden");
  $("resultScreen").classList.remove("hidden");
  $("nextBtn").textContent = state.day >= state.maxDays ? "7日間の評価を見る" : "次の日へ";
  renderAll(delta);
  state.busy = false;
  $("loading").classList.add("hidden");
}

function ending() {
  const m = state.meters;
  const score = m.happiness * 2 + m.buzz + m.money + m.nature - m.chaos;
  let title, text;
  if (m.chaos >= 85) { title = "🌀 カオス温泉郷"; text = "町は大混乱。でも住民はなぜか楽しそうだ。シロが町長に就任した。"; }
  else if (score >= 320) { title = "🏆 伝説の温泉町"; text = "幸福・にぎわい・自然がそろった理想の町。全国から移住希望者が殺到している。"; }
  else if (score >= 260) { title = "🌸 愛されるゆげ町"; text = "住民の笑顔が増えた7日間。あなたのルールは町に根づき始めた。"; }
  else if (score >= 200) { title = "♨️ まずまずの町政"; text = "良いルールも、微妙なルールもあった。それが町政というものだ。"; }
  else { title = "🍂 湯けむりの中の反省会"; text = "町は少し疲れている。でも温泉は今日も温かい。次はもっとうまくやれる。"; }
  $("endTitle").textContent = title;
  $("endText").textContent = text;
  $("endStats").innerHTML = METERS.map((x) => `<span>${x.label} ${m[x.key]}</span>`).join("") +
    `<span>📜 施行したルール ${state.rules.length}件</span>`;
  addLog(`7日間が終わった。評価：${title}`);
}

function nextDay() {
  $("resultScreen").classList.add("hidden");
  if (state.day >= state.maxDays) {
    ending();
    $("endScreen").classList.remove("hidden");
    return;
  }
  state.day += 1;
  const weathers = ["🌤️ 湯けむり日和", "☀️ 快晴、山が近い", "🌧️ しとしと雨、温泉日和", "🍃 川風が気持ちいい", "🌸 花びらが舞っている"];
  $("weather").textContent = weathers[Math.floor(Math.random() * weathers.length)];
  renderCards();
  renderAll();
  $("gameScreen").classList.remove("hidden");
}

function start() {
  state.day = 1;
  state.meters = { happiness: 55, buzz: 45, money: 50, nature: 60, chaos: 20 };
  state.rules = [];
  $("log").innerHTML = "";
  addLog("新しい町長が就任した。住民8人と猫1匹が見守っている。");
  $("startScreen").classList.add("hidden");
  $("endScreen").classList.add("hidden");
  $("resultScreen").classList.add("hidden");
  renderCards();
  renderAll();
  $("gameScreen").classList.remove("hidden");
}

// ---------- 初期化 ----------
if (typeof document !== "undefined") {
  $("startBtn").addEventListener("click", start);
  $("restartBtn").addEventListener("click", start);
  $("nextBtn").addEventListener("click", nextDay);
  $("enactBtn").addEventListener("click", () => {
    const rule = ($("freeRule").value.trim() || state.selected || "").trim();
    if (rule) enact(rule);
  });
  $("freeRule").addEventListener("input", (e) => {
    if (e.target.value.trim()) {
      state.selected = null;
      document.querySelectorAll(".rule-card").forEach((b) => b.classList.remove("selected"));
    }
    $("enactBtn").disabled = !e.target.value.trim() && !state.selected;
  });
  $("skipBtn").addEventListener("click", () => {
    addLog("今日はルールを変えなかった。町はいつもどおり回っている。");
    state.meters.happiness = clamp(state.meters.happiness + 1);
    $("gameScreen").classList.add("hidden");
    $("headline").textContent = "🗞️ 穏やかな一日";
    $("sideEffect").textContent = "";
    $("reactions").innerHTML = `<div class="reaction"><span class="r-emoji">🐱</span><div><strong>シロ</strong> 😌<br>（今日は昼寝日和だにゃ）</div></div>`;
    $("resultScreen").classList.remove("hidden");
    $("nextBtn").textContent = state.day >= state.maxDays ? "7日間の評価を見る" : "次の日へ";
    renderAll();
  });
  const connect = $("polliConnect");
  if (connect) connect.addEventListener("change", () => {
    state.apiKey = connect.apiKey || null;
    $("modeBadge").textContent = state.apiKey ? "ライブモード（AI住民）" : "デモモード（ローカル住民）";
    $("modeBadge").classList.toggle("live", !!state.apiKey);
  });
  renderAll();
}

if (typeof module !== "undefined") module.exports = { demoJudge, clamp };
