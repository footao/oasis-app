// ===== おあしすっち オートパイロット（3連単＋単勝）=====
// レースは 9/12/15/18/21/23 時の定期開催。各レースの締切前に
//   レース発見 → 予測（装備・お守り込み） → 3連単と単勝の+EV点を抽出
//   → 買い目生成 → 通知 → 購入
// までを自動で行う。
//
// 認証について:
//   購入には Discord のBOTが発行したリンクの guild / user / token が要る。
//   リンクの自動発行はセルフボット＝Discord規約違反なので**行わない**。
//   リンクは人が発行して貼る。トークンはレースごとに失効するので、
//   **貼った時点で「次の1レースぶん」だけ自動購入を予約（アーム）する**。
//   そのレースが終わればアームは自動で解除され、次は貼り直しが要る。
//   これが「事前アームで全自動」の実体で、放置で走り続けることはない。
//
// 計算は Python の oasis_core と同じ（model.js が同じ式を持ち、
// parity_test.py で数値一致を検証している）。装備・お守りの倍率も同じ表を使う。
// 挙動のバージョン。autopilot.js を直したら上げること。
// **ビルド時刻のほうが当てになる**（model.json の trained_at ＝ build_autopilot.py を
// 回した時刻で、こちらは上げ忘れようがない）。両方をパネルに出す。
const AP_VER = '1.64.3';
(async () => {
'use strict';
// 2回押されたら古いパネルを消して作り直す（javascript: URL は同じスコープで動くため）
try {
  const prev = document.getElementById('oasis-autopilot-panel');
  if (prev) prev.remove();
  if (window.__oasisAutopilotTimer) clearInterval(window.__oasisAutopilotTimer);
  if (window.__oasisAutopilotClock) clearInterval(window.__oasisAutopilotClock);
} catch (e) {}
const CFG = {
  RACE_HOURS: [9, 11, 13, 15, 17, 19, 21, 23],   // 開催時刻（時）。12/11〜 2時間おき、12/19〜 第七・第八（21・23時）も毎日
  RACE_MINUTE: 0,
  // 締切の何秒前から解析・購入するか。遅いほど直前のオッズで買えるが、
  // 解析が締切をまたぐと買い逃す。実測の所要時間は購入まとめの「解析 N.Ns」で見る。
  // 2026/08/29 に 30→13、09/01 に 13→8、同日 8→13 に戻した。
  // 下限の目安は「解析秒数の**最悪値** + 3秒」。これを割ると、試し買いの金だけ入って
  // 本命の買い目が締切に間に合わない回が出る（一番損な負け方）。
  LEAD_SEC: 13,
  // 買い終わった後、締切この秒数前にオッズを取り直して購入まとめに残す（記録用・購入には使わない）。
  LATE_SEC: 5,
  // 口数は「EVが最大になる配分」を貪欲法で決める（Python の allocate_units_stable と同じ）。
  // 上限はゲームの上限そのまま（3連単20口・単勝100口）。下限は置かない。
  // 実際に何口入るかは分数ケリー・EDGE_MIN・希薄化が決める。
  TRI_MAX_UNITS: null,      // null = model.json の max_total_units（20口）
  // model.json の defaults.edge_min で上書きされる（Python が正）。ここは古い
  // model.json を掴んだときのフォールバック。両者は selftest P24 で一致を見る。
  EDGE_MIN: 0.01,
  MODEL_WEIGHT: 1.0,        // λ。model.json の defaults から上書きされる
  // 3連単の的中率下限。model.json の defaults.min_prob が正（単勝には掛からない）。
  // 実ベット52レースで「予測5〜15%」の帯が実測1.1%・回収率24%だったので切る。
  MIN_PROB: 0.15,           // 2026/11/21 0.10→0.15
  WIN_ON: true,             // 単勝も買う（NPCの初期金があるのでプールが常にある）
  // 単勝プールの実測（試し買い）。1口ずつ買って前後のオッズの動きから逆算する。
  // **これは実際の購入**なので、アーム中（＝人が購入を許可したレース）でしか走らせない。
  // 買う先はモデルの本命なので、どのみち買いたい馬＝試し買いは無駄にならない。
  WIN_PROBE: true,
  WIN_PROBE_MAX_UNITS: 5,   // 0 にすると実測しない（初期金を下限として使う）
  WIN_PROBE_TARGET_ERR: 0.04,
  // オッズ取得の上限リクエスト数。通常は「金が乗っている組を取り切った」時点で
  // 打ち切るのでここまで行かない（bm.js の実測で平均300件前後）。
  // 締切60秒前に走るので、最悪でも往復が終わる数に抑えておく。
  ODDS_MAX_REQ: 1200,
  // レースサイトとAPIのドメインが違うことがあるので候補を順に試す。
  // 先に成功したものを使い、以降はそれを覚える。
  API_BASES: ['https://api.oasis.red', null],   // null = レースページと同じオリジン
  IMMEDIATE: true,          // 開いた時に受付中のレースがあれば即座に解析する（iOS向け）
  N_SIM: 200000,
  // 予想に区間シミュレータ（model.json の sim）を使う。false で従来の Ridge に戻る。
  // どちらの場合も Ridge の予想はまとめの rw/rc に残る（比較用）。
  USE_SIM: true,
  // 1レースでゲーム上限まで買うと 3連単20口(200,000) + 単勝100口(100,000) = 300,000 rrc。
  // レース単位の上限をそこに置き、1日の上限は別に持つ（既定は6レース分）。
  // 1日の上限をレース1回分にすると、最初のレースで使い切って残りが全部見送りになる。
  RACE_BUDGET: 300000,      // 1レースの上限（rrc）
  // ケリーの元手の下限。残高が用事で減っても口数を絞らない（2026/10/14・tao の希望）。
  //   250万以上ならケリーはほぼ効かない（再生138R: 250万 +1,692万 / ケリーなし +1,693万）。0 にすると実残高だけで決める。
  KELLY_BANK_MIN: 3000000,
  DAILY_BUDGET: 1800000,    // 1日の上限（rrc）
  // 大きいエッジは**異常ではない**。プールが小さいほど初期プール金の占める割合が
  // 大きく、未成立組なら1口で実効21倍なので +300% は普通に出る。市場が薄い時期は
  // 自分の予想と周りの予想がそもそも噛み合わない。
  // 2026/08/26 まで「+300%超は計算ミスとみなしてレースごと中止」していたが、
  // それは**一番おいしい場面だけを捨てる**設定だった（R2120 で実際に捨てた）。
  // 今は止めずに黄色でログに出すだけ。バグは1レースごとの目視で拾う方針。
  // 1リクエストあたりの口数（購入画面の1回上限に合わせる）。
  // 3連単は10口まで（例: 20口 → 10＋10）。単勝は1回100口まで買えるので1回で送る。
  TRI_PER_REQ: 10,
  WIN_PER_REQ: 100,
  WARN_EDGE: 3.0,           // これを超えたらログで知らせる（購入は止めない）
  MAX_SANE_ODDS: 5000,      // 実効オッズの上限。プール20万なら21倍が天井なので実質無効
  // 3連単プールがこれ未満なら3連単は見送る。既定は model.json の初期プール金
  // （＝賭け0件の状態）。プールがちょうど初期金なら全組が未成立なので、
  // オッズは1件も取りに行かず「未成立スリーブ」として扱う（下の unformed）。
  UNFORMED_ON: true,        // 未成立組（誰も賭けていない組）にも置くか
  // 市場の一番人気の組を、EVとは別枠で薄く買う（安定枠）。**既定オフ**。
  // 起動しただけなら従来どおりの動作で、パネルのボタンで明示的に入れたときだけ効く。
  // 「見送りの筆頭＝市場の一番人気」が8レース連続で来ているのを測るための枠で、
  // EV最大化ではない。od が短い組は希薄化で元返しになるので下限を置く。
  MARKET_FAV: false,
  // 市場本命の的中率は **min(0.95, max(0.50, 1.3/od))**。モデルの確率は使わない。
  MARKET_FAV_P: 0.50,
  MARKET_FAV_RATIO: 1.3,
  MARKET_FAV_P_MAX: 0.95,
  MARKET_FAV_MAX_UNITS: 8,
  // 安牌モード。オンにすると**3連単だけ**「的中率がこの値以上」に絞る。
  // 単勝は対象外（較正が合っていて実績も出ているので触らない）。
  // 2026/09/15 から既定オン。52レースの精算で 両方オン 回収率149%/勝率69%/最大DD -261,540
  // に対し 両方オフ 123%/44%/-1,214,730。パネルの[安牌][市場本命]で切れる。
  SAFE_MODE: true,
  SAFE_P_MIN: 0,          // model.json の safe_p_min で上書きされる（2026/10/09〜 0 = 上乗せなし）
  MARKET_FAV_MIN_OD: 1.0,
  MARKET_FAV_UNITS: 1,
  UNFORMED_MAX_UNITS: null, // null = model.json の unformed_max_units
  // 的中率がこれ以上の組（1.63.0〜 未成立、1.64.3〜 成立組も）には、他を買った後の残り口数を全部入れる（合計 UNFORMED_BIG_UNITS まで）。
  UNFORMED_BIG_P: 0.90,
  UNFORMED_BIG_UNITS: 20,
  // 3連単の口数に分数ケリーを掛けるか（1.64.0〜 掛けない＝期待値が最大になるところまで、1レース20口まで）。
  // 10/01〜76R の試算（今のモデル）: ケリーあり・下限20% 実際+1,708万 → ケリーなし・下限10% +1,744万。単勝は今までどおりケリー。
  TRI_KELLY: false,
  MIN_TRAIN_RACES: 20,      // 学習レースがこれ未満のモデルでは賭けない（雛形のまま等）
  MODEL_URL: 'https://raw.githubusercontent.com/footao/oasis-app/main/model.json',
  MODEL_JSON: null,
};
let API = null;      // 実際に通じた API のベースURL
const LS = 'oasis_autopilot_v1', LSA = 'oasis_autopilot_auth', LSB = 'oasis_autopilot_api';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
// 表示用の数値整形。undefined/NaN でも落とさない（表示のために解析全体を落とさない）。
const fx = (v, d) => (Number.isFinite(+v) ? (+v).toFixed(d) : '—');
// GET は 4秒で諦める。応答が返らないリクエストが1本あると Promise.all が終わらず、busy のまま締切を過ぎて
// 何も買わず何も記録しない（R2864 10/27 9時・R3261 11/29 12時。どちらも「締切が近いのでオッズを取り直します」で止まった）
const jget = async (u, ms = 4000) => {
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(u, { signal: ac.signal }); if (!r.ok) return null; return await r.json(); }
  catch (e) { return null; } finally { clearTimeout(tm); }
};
const today = () => new Date().toLocaleDateString('sv-SE');

// ---- 認証情報（URL → 保存済み の順で拾う）----
function authFromUrl(str) {
  try {
    const u = new URL(str, location.href);
    const p = u.searchParams;
    const a = { guild: p.get('guild'), user: p.get('user'), token: p.get('token'),
                sid: parseInt(p.get('race') || p.get('schedule_id'), 10) };
    return (a.guild && a.token) ? a : null;
  } catch (e) { return null; }
}
function loadAuth() {
  const fromUrl = authFromUrl(location.href);
  if (fromUrl) { localStorage.setItem(LSA, JSON.stringify(fromUrl)); return fromUrl; }
  try { return JSON.parse(localStorage.getItem(LSA) || 'null'); } catch (e) { return null; }
}
const AUTH_FROM_URL = !!authFromUrl(location.href);   // 購入ページ上で開いたか
let AUTH = loadAuth();

// ---- 状態（1日の使用額・実行済み・ログ）----
function loadState() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) {}
  if (s.day !== today()) s = { day: today(), spent: 0, done: {}, log: [] };
  s.done = s.done || {}; s.log = s.log || []; s.spent = s.spent || 0;
  s.probed = s.probed || {};   // 試し買い済みのレース（[今すぐ解析]の連打で二重に買わない）
  return s;
}
const saveState = s => { try { localStorage.setItem(LS, JSON.stringify(s)); } catch (e) {} };
let ST = loadState();
// 市場本命枠のオン/オフ。既定オフ＝起動しただけなら従来どおり。
const LSM = 'oasisAutopilotMarketFav';
// localStorage に明示的な記録があればそれが優先。無ければ CFG の既定値（両方オン）。
let MFAV = (v => v === null ? !!CFG.MARKET_FAV : v === '1')(localStorage.getItem(LSM));
// 安牌モード。既定オフ＝起動しただけなら従来どおり。
const LSS = 'oasisAutopilotSafeMode';
let SAFE = (v => v === null ? !!CFG.SAFE_MODE : v === '1')(localStorage.getItem(LSS));
// model.json の設定値。トップレベル → defaults → CFG のフォールバック。
// ⚠ market_fav_min_od は defaults の下ではなくトップレベルに出ているのに
//   D.market_fav_min_od を見ていた。既定値と同じ 2.0 だったので気づけなかった。
const mNum = (k, d) => (M && M[k] != null ? +M[k]
                        : (M && M.defaults && M.defaults[k] != null ? +M.defaults[k] : d));
const safeP = () => mNum('safe_p_min', CFG.SAFE_P_MIN);
let PENDING = null;   // 承認待ちの買い目
let PRED = null;      // 下見で計算した予想（{key, winP, combo, …}）。窓の中で使い回す

// ---- アーム（自動購入の予約）----
// token はレースごとに失効するので、リンクを貼った時点で「次の1レースぶん」だけ
// 自動購入を許可する。ST.armFor はそのレースの締切時刻(ms)。
// レースが過ぎたら自動で外れるので、放置で走り続けることはない。
function isArmed() {
  return !!(ST.armFor && Date.now() < ST.armFor && nextRaceTime().getTime() === ST.armFor);
}
// 締切まで LEAD_SEC 以内か。**購入と試し買いはこの窓の中でしかやらない。**
// ブックマークレットを押した瞬間に解析する（IMMEDIATE）作りなので、
// これが無いと1時間前に開いただけで買ってしまう（2026/08/25 に実際にやった）。
// 1時間前のオッズ・プールで買っても、締切までに他人の金が入って前提が変わる。
function inBuyWindow() {
  const left = (nextRaceTime() - Date.now()) / 1000;
  return left > 0 && left <= CFG.LEAD_SEC;
}
function arm() {
  ST.armFor = nextRaceTime().getTime();
  saveState(ST);
  const t = new Date(ST.armFor).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
  log(`⏳ ${t} のレースを自動購入にアームしました（このレース限り）`, '#e2b96f');
  render();
}
function disarm(msg) {
  if (!ST.armFor) return;
  ST.armFor = null; saveState(ST);
  if (msg) log(msg, '#888');
  render();
}

// ---- 画面 ----
const ov = document.createElement('div');
ov.id = 'oasis-autopilot-panel';
// iOS Safari の下部ツールバーに隠れないよう safe-area を見る。狭い画面では全幅。
ov.style.cssText = 'position:fixed;z-index:99999;right:8px;left:auto;width:470px;'
  + 'max-width:calc(100vw - 16px);max-height:82vh;overflow-y:auto;'
  + 'bottom:calc(12px + env(safe-area-inset-bottom,0px));'
  + 'background:#12121f;border:2px solid #e2b96f;border-radius:10px;padding:.8rem;color:#eee;'
  + 'font-family:sans-serif;font-size:.85rem;box-shadow:0 6px 20px rgba(0,0,0,.5);'
  + '-webkit-overflow-scrolling:touch';
if (window.matchMedia && window.matchMedia('(max-width:640px)').matches) {
  ov.style.left = '8px'; ov.style.width = 'auto';    // スマホは全幅にする
}
ov.innerHTML = '<b style="color:#e2b96f">🛩 オートパイロット v' + AP_VER + '</b>'
  + '<span id=_build style="color:#666;font-size:.68rem"></span>'
  + '<span id=_auth style="float:right;font-size:.72rem"></span>'
  + '<div id=_stat style="margin:.45rem 0;font-size:.76rem;line-height:1.6"></div>'
  + '<label style="display:block;margin:.35rem 0;font-size:.76rem;cursor:pointer">'
  + '<input type=checkbox id=_arm> <b>次の1レースだけ自動購入する</b>'
  + '<span style="color:#888"> — 購入ページで開いたならチェックだけでOK</span></label>'
  + '<div id=_pick style="display:none;margin:.5rem 0;padding:.5rem;background:#0d1a0d;'
  + 'border:1px solid #2e7d32;border-radius:6px;font-size:.76rem"></div>'
  + '<details style="margin:.4rem 0"><summary style="cursor:pointer;font-size:.74rem;color:#aaa">'
  + '🔑 購入リンクを貼る（購入ページ以外で開いたとき用）</summary>'
  + '<textarea id=_link placeholder="BOTが発行した購入リンクを貼り付け" '
  + 'style="width:100%;height:46px;margin-top:.35rem;background:#0b0b14;color:#e2b96f;'
  + 'border:1px solid #444;border-radius:5px;padding:.35rem;font-size:.7rem"></textarea>'
  + '<button id=_save style="margin-top:.3rem;padding:.3rem .7rem;background:#e2b96f;color:#12121f;'
  + 'border:none;border-radius:5px;cursor:pointer;font-weight:700">保存</button></details>'
  + '<div id=_log style="max-height:200px;overflow-y:auto;font-size:.72rem;line-height:1.5;'
  + 'background:#0b0b14;border:1px solid #333;border-radius:6px;padding:.4rem"></div>'
  + '<div style="display:flex;gap:.4rem;margin-top:.5rem">'
  + '<button id=_now style="flex:1;padding:.6rem;background:#2e7d32;color:#fff;border:none;border-radius:5px;cursor:pointer">今すぐ解析</button>'
  + '<button id=_cp style="padding:.6rem .7rem;background:#3949ab;color:#fff;border:none;border-radius:5px;cursor:pointer">📋 まとめ</button>'
  + '<button id=_mf style="padding:.6rem .7rem;background:#444;color:#fff;border:none;border-radius:5px;cursor:pointer">市場本命 OFF</button>'
  + '<button id=_sf style="padding:.6rem .7rem;background:#444;color:#fff;border:none;border-radius:5px;cursor:pointer">安牌 OFF</button>'
  + '<button id=_clr style="padding:.6rem .7rem;background:#444;color:#fff;border:none;border-radius:5px;cursor:pointer">ログ消去</button>'
  + '<button id=_x style="padding:.6rem .7rem;background:#7a2222;color:#fff;border:none;border-radius:5px;cursor:pointer">停止</button></div>';
document.body.appendChild(ov);
const $ = i => document.getElementById(i);

function log(m, c) {
  ST.log.unshift({ m: `[${new Date().toLocaleTimeString('ja-JP')}] ${m}`, c: c || '' });
  ST.log = ST.log.slice(0, 300); saveState(ST); render();
}
// 残り時間だけを毎秒書き換える。render() ごと1秒で回すとログのHTMLも作り直して
// しまい、テキスト選択が切れるうえ無駄なので、カウントダウンだけ別にする。
function renderClock() {
  const el = document.getElementById('_cd');
  if (!el) return;
  const left = Math.max(0, Math.round((nextRaceTime() - Date.now()) / 1000));
  el.textContent = `${Math.floor(left / 60)}分${String(left % 60).padStart(2, '0')}秒`;
}
function render() {
  const next = nextRaceTime();
  const left = Math.max(0, Math.round((next - Date.now()) / 1000));
  $('_auth').innerHTML = AUTH
    ? `<span style="color:#81c784">🔑 ${esc(String(AUTH.user || '').slice(0, 8))}…</span>`
    : '<span style="color:#ef5350">🔑 未設定</span>';
  $('_stat').innerHTML =
    `次のレース <b>${next.toLocaleTimeString('ja-JP', {hour:'2-digit', minute:'2-digit'})}</b>`
    + `（あと <span id=_cd>${Math.floor(left/60)}分${String(left%60).padStart(2,'0')}秒</span>）<br>`
    + `本日 <b>${ST.spent.toLocaleString()}</b>/${CFG.DAILY_BUDGET.toLocaleString()} rrc`
    + `（1レース ${CFG.RACE_BUDGET.toLocaleString()} まで）`
    + `　解析済み ${Object.keys(ST.done).length} レース`;
  const ab = $('_arm');
  if (ab) ab.checked = isArmed();
  $('_stat').innerHTML += isArmed()
    ? '<br><span style="color:#e2b96f">⏳ このレースは自動で購入します</span>'
    : '<br><span style="color:#888">🛑 自動購入なし（買い目を出して止まります）</span>';
  $('_log').innerHTML = ST.log.map(x =>
    `<span style="color:${x.c || '#aaa'}">${esc(x.m)}</span>`).join('<br>')
    || '<span style="color:#666">（待機中）</span>';
}
function nextRaceTime() {
  const now = new Date();
  for (let d = 0; d < 2; d++) for (const h of CFG.RACE_HOURS) {
    const t = new Date(now); t.setDate(now.getDate() + d); t.setHours(h, CFG.RACE_MINUTE, 0, 0);
    if (t > now) return t;
  }
  return new Date(now.getTime() + 3600000);
}

// ---- API のベースURLを決める（サイトとAPIのドメインが違う場合に備える）----
async function resolveApi() {
  const saved = localStorage.getItem(LSB);
  const cands = [];
  if (saved) cands.push(saved);
  for (const b of CFG.API_BASES) {
    const u = (b === null) ? location.origin : b;
    if (!cands.includes(u)) cands.push(u);
  }
  for (const b of cands) {
    const r = await jget(`${b}/api/race/by-id/${AUTH.guild}/${AUTH.sid}?user=${AUTH.user}`);
    if (r && Array.isArray(r.pets)) {
      API = b; localStorage.setItem(LSB, b);
      log(`API: ${esc(b)}`, '#81c784');
      return b;
    }
  }
  throw new Error('APIに到達できません（レースページで実行しているか確認してください）');
}

// ---- モデル ----
let M = null;
async function loadModel() {
  // 優先順: 直接埋め込み > バンドルが置いた window.__OASIS_MODEL > 外部URL
  M = CFG.MODEL_JSON || window.__OASIS_MODEL || await jget(CFG.MODEL_URL);
  if (!M || !M.coef || !M.spec) throw new Error('model.json を読めません（MODEL_URL を確認）');
  // 雛形のまま／学習不足のモデルで賭けに行かせない。
  // build_autopilot.py を実ログで走らせると正しい model.json が入る。
  if (M.placeholder) {
    throw new Error('model.json が雛形のままです。build_autopilot.py で再生成してください');
  }
  if (!(M.n_races >= CFG.MIN_TRAIN_RACES)) {
    throw new Error(`学習レースが ${M.n_races} 件しかありません`
      + `（${CFG.MIN_TRAIN_RACES}件以上必要）。model.json を作り直してください`);
  }
  // 既定値は model.json（＝Python の DEFAULT_SETTINGS）から取る。
  // JS 側に数値を持たせると、Python を直したときに静かにズレる。
  const D = M.defaults || {};
  if (D.model_weight != null) CFG.MODEL_WEIGHT = +D.model_weight;
  if (D.edge_min != null) CFG.EDGE_MIN = +D.edge_min;
  // Streamlit と同じ値をそのまま使う。0.02 に切り上げていたので、
  // 小さい確率の組だけオートパイロットが取りこぼしていた。
  if (D.min_prob != null) CFG.MIN_PROB = +D.min_prob;
  if (CFG.UNFORMED_MAX_UNITS == null) CFG.UNFORMED_MAX_UNITS = +(D.unformed_max_units ?? 10);
  if (CFG.TRI_MAX_UNITS == null) CFG.TRI_MAX_UNITS = +(M.max_total_units || 20);
  // 「更新されたか分からない」を潰す。trained_at は build_autopilot.py を回した時刻
  // ＝ このバンドルが焼かれた時刻なので、押すたびにここが変われば新しいものを掴んでいる。
  const bt = String(M.trained_at || '').replace('T', ' ').slice(5, 16);
  const be = $('_build');
  if (be) be.textContent = ` core ${M.core_version} / build ${bt}`;
  log(`オートパイロット v${AP_VER} / core v${M.core_version} / build ${bt}`, '#e2b96f');
  log(`モデル読込 学習${M.n_races}レース`
      + ` / σ3連単 ${Number(M.tri_sigma).toFixed(4)} / σ単勝 ${Number(M.race_sigma).toFixed(4)}`,
      '#81c784');
}

// ---- 手元資金 ----
// Streamlit 側は貼り付けの `balance=` を BANKROLL に自動反映している。
// ここを固定値のままにすると**分数ケリーの上限だけが両者でズレる**。
let BANKROLL = null;
async function loadBalance() {
  try {
    const d = await jget(`${API}/api/balance?user=${AUTH.user}&guild=${AUTH.guild}`
      + `&race=${AUTH.sid || 0}&token=${encodeURIComponent(AUTH.token)}`);
    const v = d && (typeof d.balance === 'number' ? d.balance : Number(d.balance));
    if (Number.isFinite(v) && v > 0) {
      BANKROLL = v;
      log(`手元資金 ${v.toLocaleString()} rrc を反映しました`, '#888');
      return;
    }
  } catch (e) {}
  log('残高を取れないので既定の手元資金で計算します'
      + `（${((M.defaults || {}).bankroll || 1200000).toLocaleString()} rrc）`, '#ffb74d');
}
const bankroll = () => BANKROLL || (M.defaults || {}).bankroll || 1200000;
const kellyBank = () => Math.max(bankroll(), CFG.KELLY_BANK_MIN || 0);   // 口数の計算用（まとめの bank は実残高のまま）
// ---- キャリーオーバー（誰も3連単を当てずに繰り越された金）----
// 繰越金は**プールには入っているが誰も賭けていない金**。実際に賭けられた総額
// BASE = プール − 初期金 − CO で、ここを引かないとオッズ取得の打ち切りが
// 永久に効かず、全2,730組を舐めてしまう（締切30秒前には間に合わない）。
// キーは bm.js と同じ。購入ページは同一オリジンなので、どちらで測っても共有される。
const coKey = () => 'oasis_co_' + AUTH.guild;
const getCO = () => Math.max(0, Math.round(Number(localStorage.getItem(coKey())) || 0));
function setCO(v) {
  const n = Math.max(0, Math.round(v || 0));
  if (n) localStorage.setItem(coKey(), String(n)); else localStorage.removeItem(coKey());
}
// 1レースのリスク上限。Streamlit は「資金の10%」だが、オートパイロットは
// **所持金に関係なく RACE_BUDGET まで**（ゲーム上限の 3連単20口＋単勝100口 ＝ 30万）。
// 配分関数は max_risk_frac × bankroll でしか上限を受け取らないので、
// RACE_BUDGET / bankroll を渡して等価にする。資金が増えても賭け額は増えない。
const riskFrac = () => CFG.RACE_BUDGET / kellyBank();

// ---- 受付中のレースを探す ----
async function findRace() {
  const from = AUTH.sid || 0;
  for (let d = 0; d <= 10; d++) {
    const info = await jget(`${API}/api/race/by-id/${AUTH.guild}/${from + d}?user=${AUTH.user}`);
    if (info && Array.isArray(info.pets) && info.pets.length && info.phase === 'betting') {
      return { sid: from + d, info };
    }
  }
  return null;
}

// ---- 上位N点のオッズだけ取得 ----
// bm.js と同じ打ち切り規則。上位N組で止めると、Streamlit（貼り付けは全組そろう）と
// **候補集合も市場の正規化も変わってしまう**ので、金が乗っている組は取り切る。
//   取得済みの Σ(プール/オッズ) が実際の投票総額 BASE に届いたら、
//   未取得の組には1口も入っていない ＝ 残りは全部未成立。
// 賭け金は必ず1口の倍数なので、残りが1口未満になった時点で打ち切ってよい。
// PAR=20 は bm.js の実測（api.oasis.red のスループット上限）。上げても速くならない。
async function fetchOdds(sid, pets, combo, pool, unit, maxReq, stopAt = 0) {
  const out = new Map();
  // 取れなかった組（HTTP エラー・通信エラー）。「誰も賭けていない（オッズ無し）」と区別する。
  // 混ぜると、取り損ねた人気組が実効100倍超の未成立に見えて買ってしまう。
  out.failed = new Set();
  const SEED = (M.trifecta_pool_seed == null ? 200000 : M.trifecta_pool_seed);
  const CO = getCO();
  const BASE = Math.max(pool - SEED - CO, 0);
  const PAR = 20;
  const queue = combo.slice();
  let seenAmt = 0, cut = 0;
  while (queue.length) {
    const batch = queue.splice(0, PAR);
    const got = await Promise.all(batch.map(async c => {
      const d = await jget(`${API}/api/trifecta/odds?guild=${AUTH.guild}&schedule_id=${sid}`
        + `&first=${pets[c.i].pet_id}&second=${pets[c.j].pet_id}&third=${pets[c.k].pet_id}`);
      return { c, d, od: (d && typeof d.odds === 'number') ? d.odds : null };
    }));
    // 失敗した組は1回だけ取り直す（一時的な 429 / タイムアウト対策）
    for (const g of got) {
      if (g.d) continue;
      const c = g.c;
      const d2 = await jget(`${API}/api/trifecta/odds?guild=${AUTH.guild}&schedule_id=${sid}`
        + `&first=${pets[c.i].pet_id}&second=${pets[c.j].pet_id}&third=${pets[c.k].pet_id}`);
      g.d = d2; g.od = (d2 && typeof d2.odds === 'number') ? d2.odds : null;
      if (!d2) out.failed.add(`${c.i}-${c.j}-${c.k}`);
    }
    cut += batch.length;
    got.forEach(g => { if (g.od) out.set(`${g.c.i}-${g.c.j}-${g.c.k}`, g.od); });
    // 表示オッズは小数2桁に丸められているので、プール/オッズをそのまま足すと端数が出る。
    // 口数に丸め直すと端数が消えて打ち切りも正確になる（bm.js と同じ）。
    seenAmt = 0;
    for (const od of out.values()) seenAmt += Math.round(pool / od / unit) * unit;
    if (BASE > 0 && BASE - seenAmt < unit) break;
    // 下見は購入の窓の手前で切り上げる。起動が締切3分前になり（2026/10/16〜）、全組を舐める下見が
    // 窓をまたぐと busy のまま本番の tick が走れず買い逃す。途中で止めた回は queue が残るので CO は書かない。
    if (stopAt && Date.now() >= stopAt) {
      // 取りに行かなかった組は「誰も賭けていない」と区別できないので取り損ね扱い（未成立として買わない）
      for (const c of queue) out.failed.add(`${c.i}-${c.j}-${c.k}`);
      log(`R${sid}: オッズ取得を ${cut}組で止めました（${inBuyWindow() ? '締切直前のため・残りは取り損ね扱い' : '購入の窓に入るため'}）`,
          inBuyWindow() ? '#ffb74d' : '#888');
      break;
    }
    if (cut >= maxReq) {
      // BASE=0 の裏取り（上位20組だけ見る）では毎回ここに来るので、警告は本当に打ち切ったときだけ
      if (BASE > 0) {
        log(`R${sid}: オッズ ${cut}組で打ち切りました（残 ${Math.max(BASE - seenAmt, 0).toLocaleString()} rrc）`,
            '#ffb74d');
      }
      break;
    }
  }
  // 全組を舐め切ったのに残額がある ＝ その残りは賭け金ではない ＝ キャリーオーバー。
  // 覚えておけば次からは打ち切りが効く。下見の回は時間があるのでここまで来られる。
  // ⚠ オッズが1件も返らなかった・取り損ねた組があるスイープは「誰も賭けていない」証拠にならない
  //   （エンドポイントが落ちていても同じ見え方になる）。ここで CO を書くと、
  //   次のレース以降 BASE が 0 に落ちて**オッズ取得そのものが止まり**、
  //   全組が未成立＝実効100倍超に見える。2026/09/28 21時から実際にそうなった。
  if (!queue.length && out.size && !out.failed.size) {
    const found = Math.max(Math.round((pool - SEED - seenAmt) / unit) * unit, 0);
    if (found !== CO) {
      setCO(found);
      log(`R${sid}: 🎯 キャリーオーバーを ${found.toLocaleString()} rrc と確定しました`
          + `（全${cut}組を確認）。次からはここを引いて早く打ち切ります`, '#e2b96f');
    }
  }
  return out;
}

// ---- 解析して買い目を用意する（購入はここではしない）----
async function analyseRace(sid, info, canBuy) {
  const pets = info.pets, n = pets.length;
  const dist = info.distance || '', track = info.surface || '';
  if (!M.dist_list.includes(dist)) { log(`R${sid}: 距離「${esc(dist)}」が未知 → 見送り`, '#ffb74d'); return null; }

  // 装備・お守りの**加算**ぶん（SP+25 など）は API の speed に既に入っている。
  // ここで掛けるのは**倍率**だけ（Python: parse_unified と同じ切り分け）。
  // 予想（シミュレーション）はオッズに依らないので、下見で計算した結果を締切直前に使い回す。
  // 締切13秒前の窓ではオッズの取り直しと購入だけにする（12/16・12/17 に窓の中でページが止まって買い逃した）。
  const pkey = sid + '|' + JSON.stringify(pets, (k, v) => /odd|pool|bet|unit|amount|vote|rank|phase/i.test(k) ? undefined : v);
  const triOk = n >= (M.min_field_trifecta || 8);
  if (PRED && PRED.key === pkey) {
    log(`R${sid}: 予想は下見の計算を使います（再計算なし）`, '#888');
  } else {
    const t0 = Date.now();
    PRED = Object.assign({ key: pkey }, predictRace(sid, pets, dist, track, triOk));
    PRED.ms = Date.now() - t0;
  }
  const { winP, combo, model, ridgeWin, ridgeCombo } = PRED;
  // 比較用: 従来モデル（Ridge）の単勝上位5頭と3連単上位10組
  const nmOf = i => pets[i].display_name || pets[i].name;
  const rw = ridgeWin.map((p, i) => ({ n: nmOf(i), p: p })).sort((a, b) => b.p - a.p).slice(0, 5);
  const rc = ridgeCombo.slice(0, 10).map(c => ({ n: [nmOf(c.i), nmOf(c.j), nmOf(c.k)], p: c.p }));
  const winOn = CFG.WIN_ON || !triOk;
  return analyseBets(sid, pets, n, dist, track, canBuy, triOk, winP, combo, model, rw, rc, winOn);
}

// 予想（オッズに依らない部分）。analyseRace から呼び、結果は PRED に取っておく
function predictRace(sid, pets, dist, track, triOk) {
  const fxSkipped = [];
  const horses = OasisModel.racePets(pets, M, dist, track, fxSkipped);   // ダッシュボードと共通
  if (fxSkipped.length) {
    log(`R${sid}: 反映しなかった効果 ${esc([...new Set(fxSkipped)].join(' / '))}`, '#ffb74d');
  }
  let base = OasisModel.predictBase(horses, dist, track, M);
  // 先頭でだけ効く装備（首位の呪い）は、発動割合が馬によって桁違いに違う
  // （実測: 1着馬は72%の区間を先頭、8着以下は1%未満）。1パス目の1着確率から
  // duty を引き直してもう一度予測する。Python: lead_adjusted_base と同じ。
  const [base2, leadNotes] = OasisModel.leadAdjustedBase(
    horses, base, dist, track, M, M.race_sigma, 20000);
  base = base2;
  for (const nt of (leadNotes || [])) {
    log(`R${sid}: 🏁 ${esc(nt.name)} の「先頭の間だけ」効く装備を、`
      + `1着確率 ${fx(nt.p * 100, 0)}% から発動割合 ${fx(nt.d0 * 100, 1)}% → `
      + `${fx(nt.d1 * 100, 0)}% に引き直しました`, '#e2b96f');
  }
  // 単勝は race_sigma、3連単は tri_sigma。Python と同じ使い分け。
  const ridgeWin = OasisModel.simulateTrifecta(
    base, OasisModel.horseSigmas(horses, M.race_sigma, M), CFG.N_SIM, 42).win;
  // 7頭以下のレースに3連単は無い。組のシミュレーション自体を回さない
  // （Python の analyze も need_combo=tri_ok で同じことをしている）。
  // このレースで買えるのは単勝だけなので、WIN_ON を切っていても単勝は出す。
  const ridgeCombo = triOk ? OasisModel.simulateTrifecta(
    base, OasisModel.horseSigmas(horses, M.tri_sigma, M), CFG.N_SIM, 42).combo : [];
  // 2026/10/07〜 予想は区間シミュレータ（race_sim.py と同じ計算）。Ridge は比較用に記録だけ。
  // 前向き検証189レース: 単勝LL 0.567→0.523 / 上位3頭 75.3%→79.4% / 本命1着 84.7%→86.2%。
  let winP = ridgeWin, combo = ridgeCombo, model = 'ridge';
  if (CFG.USE_SIM && M.sim && M.sim.w && M.sim.w[dist]) {
    // 勝率と較正済みの3連単（ダッシュボードと共通。model.js の predictSim）
    const sr = OasisModel.predictSim(pets, horses, dist, track, M, sid);
    winP = sr.win; combo = triOk ? sr.combo : []; model = 'sim';
    const top = a => a.reduce((b, p, i) => (p > a[b] ? i : b), 0);
    const ts = top(winP), tr = top(ridgeWin), nm = i => esc(pets[i].display_name || pets[i].name);
    log(`R${sid}: 予想は区間シミュレータ（本命 ${nm(ts)} ${fx(winP[ts] * 100, 0)}%`
        + ` / 従来モデルの本命 ${nm(tr)} ${fx(ridgeWin[tr] * 100, 0)}%）`, '#888');
  }
  return { winP, combo, model, ridgeWin, ridgeCombo };
}

// オッズを取って買い目を決める（analyseRace の後半）
async function analyseBets(sid, pets, n, dist, track, canBuy, triOk, winP, combo, model, rw, rc, winOn) {
  const U_ = M.stake_unit || 10000;
  // 使える金額 = min(1レースの上限, 1日の残り)。3連単はそこから口数に直して渡す。
  const raceLeft = Math.max(0, Math.min(CFG.RACE_BUDGET, CFG.DAILY_BUDGET - ST.spent));
  if (raceLeft <= 0) { log(`R${sid}: 本日の予算を使い切りました`, '#ffb74d'); return null; }
  const triPicks = triOk
    ? await analyseTrifecta(sid, pets, combo, U_, Math.floor(raceLeft / U_), canBuy)
    : { picks: [], cost: 0 };
  if (!triOk) log(`R${sid}: ${n}頭 → 3連単なし（8頭未満）。単勝だけ出します`, '#888');
  // 単勝プールの実測はここで。試し買いでオッズが動くので、
  // **実測後の pets** をそのまま単勝の計算に使う（プールと同じ時点に揃える）。
  let wpets = pets, wpool = null, probe = null;
  if (winOn && CFG.WIN_PROBE && CFG.WIN_PROBE_MAX_UNITS > 0) {
    // 下限（win_min_prob）を超える馬がいなければ単勝は買わないので、試し買いも無駄（純粋な賭けになる）
    // 乖離（p × オッズ）で見送る馬だけなら試し買いもしない（R2568: 見送るべき馬に1口入れていた）
    const minP = mNum('win_min_prob', 0.50), sr = mNum('win_skip_ratio', 3.0);
    const fl = M.unbet_odds == null ? 1.5 : M.unbet_odds;
    const anyWin = winP.some((p, i) => {
      const od = +pets[i].odds;
      return p >= minP && !(sr > 0 && Number.isFinite(od) && od !== fl && p * od >= sr);
    });
    const pr = (canBuy && anyWin) ? await probeWinPool(sid, pets, winP) : null;
    if (pr) {
      // API が返す並びが変わっても、3連単・単勝の添字が元の pets とずれないよう pet_id で揃える
      const byId = new Map((pr.pets || []).map(h => [h.pet_id, h]));
      wpets = pets.map(h => byId.get(h.pet_id) || h);
      wpool = pr.pool; probe = pr.probe || null;
    }
  }
  const winPicks = winOn
    ? analyseWin(sid, wpets, winP, wpool,
                 raceLeft - (triPicks.cost || 0) - (probe ? probe.u * probe.unit : 0))
    : { picks: [], cost: 0 };
  const cost = (triPicks.cost || 0) + (winPicks.cost || 0);
  // 単勝の候補（予測上位5頭）。乖離・下限で見送った理由はオッズと p から後で再現できる。
  const wc = wpets.map((h, i) => ({ n: h.display_name || h.name, p: winP[i], od: +h.odds || null }))
    .sort((a, b) => b.p - a.p).slice(0, 5);
  const ctx = { sid, dist: dist, track: track, nField: n,
                poolTri: triPicks.pool || null, poolWin: wpool || null, bank: bankroll(),
                rej: triPicks.rej || [], cand: triPicks.cand || [], wc: wc, probe: probe,
                model: model, rw: rw, rc: rc };
  if (!cost) {
    // 買わなかったレースも、本番の窓の中ならまとめを1行出す（何を見て見送ったかを残す）
    if (canBuy) LAST_NOBET = ctx;
    return null;
  }
  // 念のための最後の関門。上の口数上限で既に収まっているはずだが、
  // 計算のどこかを間違えたときに黙って上限を超えないようにしておく。
  if (cost > raceLeft) { log(`R${sid}: 予算 ${raceLeft.toLocaleString()} rrc を超えるため見送り`, '#ffb74d'); return null; }
  return { sid, pets: wpets, picks: triPicks.picks, win: winPicks.picks, cost,
           rej: triPicks.rej || [], cand: ctx.cand, wc: wc, probe: probe,
           model: model, rw: rw, rc: rc,
           // まとめ（機械可読）に載せる文脈。後から実結果と突き合わせるときに要る。
           dist: dist, track: track, nField: n,
           poolTri: triPicks.pool || null, poolWin: wpool || null, bank: bankroll(),
           unit: U_, winUnit: M.win_stake_unit || 1000, canBuy: !!canBuy };
}

// ---- 3連単 ----
// 口数は Python の analyze と同じ手順で決める:
//   ① 成立組（オッズが付いている組）を allocate_units_stable で貪欲配分
//   ② 余った口数を未成立組（誰も賭けていない組）へ unformed_sleeve_picks で回す
// どちらも model.js が Python と同じ式を持ち、parity_test で数値一致を検証している。
// 1口ずつ均等に置く旧実装は「EV最大の配分」ではなかったので捨てた。
async function analyseTrifecta(sid, pets, combo, U_, unitsLeft, canBuy) {
  const none = { picks: [], cost: 0 };
  const n = pets.length;
  if (n < (M.min_field_trifecta || 8)) { log(`R${sid}: ${n}頭 → 3連単なし`, '#888'); return none; }
  if (unitsLeft < 1) { log(`R${sid}: 予算が残っておらず3連単は見送り`, '#ffb74d'); return none; }
  const poolJ = await jget(`${API}/api/trifecta/pool?guild=${AUTH.guild}&schedule_id=${sid}`);
  // 取得失敗を 0 と同じに扱うと BASE=0 → 下の裏取りで正しい CO を消してしまい、
  // 以降のスイープが締切に間に合わなくなる。プールが分からないなら3連単は見送る。
  if (!poolJ) { log(`R${sid}: 3連単プールを取得できません → 3連単は見送り`, '#ffb74d'); return none; }
  const pool0 = poolJ.pool || 0;
  const SEED = (M.trifecta_pool_seed == null ? 200000 : M.trifecta_pool_seed);
  const CO = getCO();
  const BASE = Math.max(pool0 - SEED - CO, 0);
  if (CO) log(`R${sid}: キャリーオーバー ${CO.toLocaleString()} rrc を差し引いて計算します`, '#888');
  // 表示が 0 でも初期プール金は実在する（1口入った瞬間に SEED+1口 に飛ぶ）。
  // 0 のまま計算すると未成立の実効オッズが 1.0 になり、一番おいしい場面を捨てる。
  const P = pool0 > 0 ? pool0 : SEED;

  // プールが初期金のまま ＝ 賭け0件 ＝ 全組が未成立。賭け金は必ず1口の倍数なので
  // BASE < 1口 なら誰も賭けていない。オッズは全部 null が返るだけなので取りに行かない。
  let oddsRaw = new Map();
  // 下見（締切まで時間がある回）は上限を外して全組舐める。そこで CO を確定させ、
  // 締切30秒前の本番では引いた BASE で早く打ち切れるようにする。
  const fullReq = canBuy ? CFG.ODDS_MAX_REQ : combo.length;
  // 本番（窓の中）も締切3秒前で打ち切って、取れた分で買う（取れなかった組は取り損ね扱い）
  const stopAt = canBuy ? nextRaceTime() - 3000 : nextRaceTime() - (CFG.LEAD_SEC + 3) * 1000;
  if (BASE >= U_) {
    oddsRaw = await fetchOdds(sid, pets, combo, P, U_, fullReq, stopAt);
  } else {
    // 「賭け0件」は CO を信じた結論にすぎない。CO は guild ごとに保存され続けるので、
    // 古い値が残っていると永久にオッズを取らなくなり、全組が未成立に見える（＝最も
    // 危険な向きに倒れる）。上位1バッチだけは必ず実測して裏を取る。
    oddsRaw = await fetchOdds(sid, pets, combo, P, U_, 20);
    if (oddsRaw.size) {
      setCO(0);
      log(`R${sid}: 賭け0件と判定していましたが実際にはオッズが付いています。`
          + `キャリーオーバー ${CO.toLocaleString()} rrc を破棄して取り直します`, '#ff8a80');
      oddsRaw = await fetchOdds(sid, pets, combo, P, U_, fullReq, stopAt);
    } else {
      log(`R${sid}: 賭け0件（プール ${pool0.toLocaleString()}・上位20組もオッズなし）`, '#888');
    }
  }

  let odds = oddsRaw;
  // かつてサイト側に「表示オッズが (プール総額 − 初期プール金) 基準」というバグがあり、
  // 払戻はプール総額から出るので x pool/(pool−SEED) の補正を掛けていた。
  // 2026/08/24 のアプデで修正されたことを race 2097 で確認済み（Σ(1/od)=(P−S)/P）。
  // **補正を掛けたままだとEVを 1.5倍ほど過大評価する**ので、Python の
  // TRIFECTA_SEED_BUG_ACTIVE を model.json 経由で見て、生きているときだけ掛ける。
  if (M.trifecta_seed_bug_active && pool0 > SEED) {
    const f = pool0 / (pool0 - SEED);
    const fixed = new Map();
    for (const [k, v] of odds) fixed.set(k, v * f);
    odds = fixed;
    log(`R${sid}: オッズを x${f.toFixed(3)} 補正（初期プール金 ${SEED.toLocaleString()} rrc）`, '#888');
  }
  // 市場の暗黙確率は**補正前**オッズで出し、Python と同じく 1.0 でクランプする。
  // 一部の組だけで正規化すると、その組の確率が強制的に合計1になり、
  // 実際には市場の一部しか持っていないのに q が膨らむ（12頭立てで約1.8倍、
  // エッジ +0.06 過大 = EDGE_MIN と同じ大きさ）。上の打ち切りで金の乗った組は
  // 取り切っているので、ここは Streamlit（全組そろい）と同じ値になる。
  let inv = 0; for (const od of oddsRaw.values()) inv += 1 / od;
  const norm = Math.max(inv, 1.0);
  const lam = CFG.MODEL_WEIGHT, D = M.defaults || {};
  const key3 = c => `${c.i}-${c.j}-${c.k}`;
  const nameOf = i => pets[i].display_name || pets[i].name;

  // --- ① 成立組 ---
  const byKey = new Map(), pOf = new Map(), cands = [];
  for (const c of combo) {
    const k = key3(c), od = odds.get(k);
    if (!od || od <= 1 || c.p < Math.max(CFG.MIN_PROB, SAFE ? safeP() : 0)) continue;
    const odRaw = oddsRaw.get(k) || od;
    const pBet = lam * c.p + (1 - lam) * ((1 / odRaw) / norm);
    const eff1 = (P + U_) / (P / od + U_);
    if (eff1 > CFG.MAX_SANE_ODDS) continue;
    const edge1 = pBet * eff1 - 1;
    // 止めない。プールが薄いと素で出る値なので、知らせるだけにする。
    if (edge1 > CFG.WARN_EDGE) {
      log(`R${sid}: エッジ +${(edge1 * 100).toFixed(0)}%（${[c.i, c.j, c.k].map(nameOf).join('→')}）`
          + '。プールが薄いと素で出ますが、桁がおかしければ計算を疑ってください', '#ffb74d');
    }
    byKey.set(k, c); pOf.set(k, pBet);
    // eff1/edge1 は「1口だけ入れたとき」の値。買わなかった理由を後から説明するために持つ。
    cands.push({ key: k, p: pBet, od: od, eff1: eff1, edge1: edge1,
                 names: [c.i, c.j, c.k].map(nameOf) });
  }
  // --- 2着と3着の順序：市場が同意しないときだけモデルの自信を抑える ---
  // 実測（8頭以上249レース。実際に1〜3着に入った3頭で、2・3着の順番を照合）:
  //   モデルの好み比 5倍以上: モデルは 92% と言うが実際は 80%（−3.7σ）
  //   好みに市場が同意しているときは、モデルの読みは当たる（87〜89%）。
  //   同意していないときは、モデルの自信に関係なく五分〜65%しか当たらない。
  // そこで「好み側の市場シェア < swap23_mkt_agree」のときだけ、好みを swap23_cap まで抑える。
  // 市場シェアは入れ替えた2組の**3連単オッズ**から出す（単勝オッズは1着以外の参考にならない）。
  // 接戦の組は触らない。旧版は全組を半々に揃えていて、人気側の p を下げて EV をマイナスにし、
  // 不人気側だけを買う「裏返し」になっていた（R2544: 着順どおりの組を捨てて外れ）。
  const mk = new Map();                        // key → その組の市場シェア（まとめに残す）
  if (mNum('swap23_on', 1)) {
    const swKey = c => `${c.i}-${c.k}-${c.j}`;
    const comboByKey = new Map(combo.map(c => [key3(c), c]));
    const cap = mNum('swap23_cap', 0.60), agree = mNum('swap23_mkt_agree', 0.55);
    const pRaw = new Map(), add = [], seenPair = new Set();
    for (const c of combo) {
      const k = key3(c);
      if (!byKey.has(k) || seenPair.has(k)) continue;
      const sk = swKey(c);
      seenPair.add(k); seenPair.add(sk);
      const partner = comboByKey.get(sk);
      if (!partner) continue;
      if (oddsRaw.failed && (oddsRaw.failed.has(k) || oddsRaw.failed.has(sk))) continue;  // 市場シェアが分からない
      const odA = odds.get(k), odB = odds.get(sk);
      const pA = pOf.get(k);
      const pB = pOf.has(sk) ? pOf.get(sk)
        : lam * partner.p + (1 - lam) * (odB ? (1 / (oddsRaw.get(sk) || odB)) / norm : 0);
      const sum = pA + pB;
      if (!(sum > 0)) continue;
      // オッズが付いていない組は誰も買っていない＝市場シェア0
      const qA = odA ? 1 / odA : 0, qB = odB ? 1 / odB : 0;
      const mA = (qA + qB) > 0 ? qA / (qA + qB) : 0.5;
      mk.set(k, mA); mk.set(sk, 1 - mA);
      const prefA = pA >= pB, sPref = Math.max(pA, pB) / sum;
      const mPref = prefA ? mA : 1 - mA;
      if (mPref >= agree || sPref <= cap) continue;   // 市場が同意 or もともと抑えた範囲内
      const nA = (prefA ? cap : 1 - cap) * sum, nB = sum - nA;
      pRaw.set(k, pA); pOf.set(k, nA);
      if (byKey.has(sk)) { pRaw.set(sk, pB); pOf.set(sk, nB); }
      else if (odB && odB > 1 && nB >= mNum('swap23_min_p', 0.05)) {
        // 相方が候補に無い（安牌の足切りなど）→ 補正後の確率で候補に足す。口数は配分が決める
        const eff1 = (P + U_) / (P / odB + U_);
        if (eff1 <= CFG.MAX_SANE_ODDS) {
          pRaw.set(sk, pB); pOf.set(sk, nB); byKey.set(sk, partner);
          add.push({ key: sk, p: nB, od: odB, eff1: eff1, edge1: nB * eff1 - 1, swap23: true,
                     names: [partner.i, partner.j, partner.k].map(nameOf) });
        }
      }
    }
    for (const c of cands) if (pRaw.has(c.key)) {
      c.pRaw = pRaw.get(c.key); c.p = pOf.get(c.key); c.edge1 = c.p * c.eff1 - 1; c.swap23 = true;
    }
    for (const x of add) { x.pRaw = pRaw.get(x.key); cands.push(x); }
    if (pRaw.size) {
      log(`R${sid}: 市場が同意しない2・3着の順番を ${Math.round(cap * 100)}:${Math.round((1 - cap) * 100)} まで抑えました`
          + `（${pRaw.size}組・うち${add.length}組を候補に追加）`, '#888');
    }
  }

  const budgetU = Math.min(CFG.TRI_MAX_UNITS, unitsLeft);
  const picks = [];
  let used = 0;
  // --- ② 未成立組（誰も賭けていない組）を**先に**確保する（1.64.2〜）---
  // 成立組の期待値最大が20口を使い切ると、未成立の候補が1口も買えなくなる（10/01〜76R で3レース。
  // R2649 は 116倍の的中を逃す計算）。先に未成立を取り、残りの口数で成立組を期待値最大にする:
  //   10/01〜76R 実際 +1,741万（後回しだと +1,621万・今まで +1,585万）。
  const oddsFailed = (oddsRaw.failed && oddsRaw.failed.size) || 0;
  if (oddsFailed && CFG.UNFORMED_ON) {
    log(`R${sid}: オッズを ${oddsFailed}組 取り損ねたので未成立枠は見送り（人気組を未成立と誤認しないため）`, '#ffb74d');
  }
  if (CFG.UNFORMED_ON && !oddsFailed && budgetU - used >= 1) {
    const disp = pets.map((h, i) => nameOf(i));
    const odByName = new Map();
    for (const c of combo) {
      const od = odds.get(key3(c));
      if (od) odByName.set([c.i, c.j, c.k].map(nameOf).join(' / '), od);
    }
    const odOf = names => odByName.get(names.join(' / ')) || null;
    const sleeve = OasisModel.unformedSleevePicks(
      combo.map(c => [[c.i, c.j, c.k], c.p]), disp, odOf, P,
      { pMin: D.unformed_p_min || 0.20, edgeMin: D.unformed_edge_min || 0.30,
        maxUnits: CFG.UNFORMED_MAX_UNITS, remainingBudget: budgetU - used,
        stakeUnit: U_, pScale: lam });
    const idxOf = new Map(disp.map((x, i) => [x, i]));
    for (const row of sleeve) {
      const names = row[0], p = row[1], effOd = row[2], k = row[3];
      const ids = names.map(x => idxOf.get(x));
      if (ids.some(x => x == null)) continue;
      picks.push({ c: { i: ids[0], j: ids[1], k: ids[2], p: p }, k: k, eff: effOd,
                   edge: p * effOd - 1, p: p, unformed: true, od: null, names: names });
      used += k;
    }
  }
  const alloc = OasisModel.allocateUnitsStable(
    cands, P, kellyBank(), CFG.TRI_KELLY ? (D.kelly_fraction || 0.25) : 1e9,
    riskFrac(), CFG.EDGE_MIN,
    { budget: budgetU - used, stakeUnit: U_, maxPerCombo: M.max_units || 20 });
  for (const [k, v] of alloc) {
    const c = byKey.get(k);
    if (!c || !v[0]) continue;
    const cand = cands.find(x => x.key === k);
    picks.push({ c: c, k: v[0], eff: v[2], edge: pOf.get(k) * v[2] - 1, p: pOf.get(k),
                 pRaw: cand && cand.pRaw != null ? cand.pRaw : null,
                 swap23: !!(cand && cand.swap23),
                 od: odds.get(k) || null,       // 買う前の表示オッズ
                 names: [c.i, c.j, c.k].map(nameOf) });
    used += v[0];
  }

  // 的中率の高い組には、他の組を買った後の残りの口数を全部入れる（1.64.3〜 成立組にも。ユーザー判断）。
  // 締切直前の駆け込みで、自分の組にも他の組にも金が入りプールが育つ。1口〜十数口だと取り分が薄まる
  // （R2747: 未成立・1口で見込み21倍 → 実際13倍 / R2758: 成立組・他人1口のところに13口で止まっていた）。
  // 誰も来なければ増やした分は当たればほぼそのまま戻る（損は外れたときだけ）。
  // 判定は画面の表示（小数1桁の%）と揃える。89.96% が「90.0%」と出ているのに対象外、を避ける
  const big = picks.filter(pk => Math.round(pk.p * 1000) / 1000 >= CFG.UNFORMED_BIG_P).sort((x, y) => y.p - x.p)[0];
  const add = big ? Math.min(budgetU - used, CFG.UNFORMED_BIG_UNITS - big.k) : 0;
  if (add > 0) {
    big.k += add; used += add;
    const A = big.od ? P / big.od : 0;                    // その組に入っている他人の金（未成立は0）
    big.eff = (P + used * U_) / (A + big.k * U_);         // 駆け込みが無い場合の実効オッズ
    big.edge = big.p * big.eff - 1;
    log(`R${sid}: ${big.unformed ? '未成立の' : ''}${big.names.join('→')}（的中${fx(big.p * 100, 1)}%）に`
        + `残りを入れて ${big.k}口にします（駆け込みで取り分が薄まるのを防ぐ）`, '#e2b96f');
  }

  const bought = new Set();
  for (const [k, v] of alloc) if (v[0]) bought.add(k);

  // --- ②' 市場の一番人気（EVとは別枠・安定枠）---
  // EV側が既にその組を買っていれば何もしない（2番人気に流さない）。
  if (MFAV && budgetU - used >= 1) {
    // ⚠ 市場の一番人気は**モデルで絞る前の全組**から選ぶ。以前は cands（モデル確率
    //   25%以上だけ）から選んでいたので、実態は「モデルが既に気に入っている組の中の
    //   一番人気」になっていた。モデルと市場が割れたレースほど市場側が見えず、
    //   R2436（2026/09/21、市場2番人気のすーちゃんが2着）でも枠が空振りした。
    //   odds には金の乗った組が全部入っている（fetchOdds はプールの残額が尽きるまで舐める）。
    const oddsMap = new Map(odds);
    const comboByKey = new Map(combo.map(c => [key3(c), c]));
    const fav = OasisModel.marketFavPick(
      oddsMap, mNum('market_fav_min_od', CFG.MARKET_FAV_MIN_OD),
      Math.min(mNum('market_fav_units', CFG.MARKET_FAV_UNITS), budgetU - used, M.max_units || 20),
      bought, mNum('market_fav_max_od', 1.5));
    if (fav && (byKey.has(fav[0]) || comboByKey.has(fav[0]))) {
      const c = byKey.get(fav[0]) || comboByKey.get(fav[0]), od = fav[1];
      // モデルの確率（比較用に残すだけ。口数には使わない）
      const pm = pOf.has(fav[0]) ? pOf.get(fav[0]) : (c && c.p != null ? c.p : null);
      // 口数はモデルの確率ではなく**実測の的中率**（market_fav_p）で決める。
      // モデルはこの組を平均19.3%と言うが、実測は57%（od2〜4なら69%）。
      // オッズが安いほど的中率は高い。一律50%だと od1.65 で 0.82 となり買えない。
      const fp = Math.min(mNum('market_fav_p_max', CFG.MARKET_FAV_P_MAX),
                          Math.max(mNum('market_fav_p', CFG.MARKET_FAV_P),
                                   mNum('market_fav_ratio', CFG.MARKET_FAV_RATIO) / od));
      const room = Math.min(budgetU - used, M.max_units || 20,
                            mNum('market_fav_max_units', CFG.MARKET_FAV_MAX_UNITS));
      const kEv = OasisModel.optimalUnitsEv(fp, od, P, U_, room)[0];
      // 資金が細いときに張り過ぎないよう、分数ケリーでも頭を押さえる
      const kKelly = Math.floor((D.kelly_fraction || 0.25) * ((fp * od - 1) / (od - 1))
                                * kellyBank() / U_);
      // 見積もりでEVが立たないなら買わない（「最低1口」の下駄で損を確定させない）
      const k = fp * od <= 1 ? 0 : (kEv > 0 ? Math.max(1, Math.min(kEv, Math.max(kKelly, 1), room)) : 0);
      const eff = (P + (used + k) * U_) / (P / od + k * U_);
      if (k > 0) {
      picks.push({ c: c, k: k, eff: eff, edge: fp * eff - 1, p: fp, od: od, favMkt: true,
                   pModel: pm, names: [c.i, c.j, c.k].map(nameOf) });
      used += k;
      bought.add(fav[0]); }
      log(`R${sid}: 市場本命枠 ${[c.i, c.j, c.k].map(nameOf).join('→')} od ${od.toFixed(2)} を ${k}口`
          + `（的中率は実測の ${(fp * 100) | 0}% で見積もり。モデルは ${pm == null ? '—' : (pm * 100).toFixed(1) + '%'}）`, '#888');
    }
  }

  // 賭け方を後から正確に再生できるように、モデル確率の上位20組を全部残す
  // （安牌で足切りした組・オッズの無い組も含む）。オッズはレース確定後に API から消える。
  const candLog = combo.slice(0, 20).map(c => {
    const k = key3(c), a = alloc.get(k);
    return { n: [c.i, c.j, c.k].map(nameOf), p: c.p, pa: pOf.has(k) ? pOf.get(k) : null,
             od: odds.get(k) || null, mk: mk.has(k) ? mk.get(k) : null,
             u: (a && a[0]) || 0 };
  });
  if (!picks.length) {
    log(`R${sid}: エッジ${(CFG.EDGE_MIN * 100) | 0}%以上の点なし → 3連単は見送り`, '#888');
    return { picks: [], cost: 0, cand: candLog, pool: P };
  }
  picks.sort((a, b) => b.edge - a.edge);
  // 買わなかった候補のうち**的中率が高い順**に3件だけ残す。
  // 「予測は合っていたのに、なぜその組を買わなかったのか」は買い目だけ見ても分からない。
  // オッズはレース確定後に API から消えるので、ここで残さないと永久に追えなくなる。
  const rej = cands.filter(c => !bought.has(c.key))
    .sort((a, b) => b.p - a.p).slice(0, 3)
    .map(c => ({ names: c.names, p: c.p, od: c.od, eff: c.eff1, edge: c.edge1,
                 why: c.edge1 < CFG.EDGE_MIN
                   ? `エッジ${(c.edge1 * 100).toFixed(0)}%<${(CFG.EDGE_MIN * 100) | 0}%`
                   : '予算・口数の上限' }));
  return { picks: picks, cost: used * U_, rej: rej, pool: P, cand: candLog };
}

// ---- 単勝プールの実測（試し買い）----
// 単勝は控除0%の純パリミュチュエルなので Σ(1/od)=1.000。つまり**オッズはシェアしか
// 表さず、プール総額の情報を含まない**。自分で少額入れて前後の動きから逆算するしかない。
//   od_j = P / P_j。自分が Δ 入れると P→P+Δ。**自分が買っていない**馬 j は P_j 不変なので
//   od_j後 / od_j前 = (P+Δ)/P = R（全馬共通）→ P = Δ/(R−1)
// オッズは小数2桁なので丸め誤差は od に反比例する。比 R は**重み od² の加重平均**で取る
// （分散最小）。1口ずつ買って目標精度に届いた時点で止める。
// bm.js の同じ処理と式を揃えてある（Python: oasis_core.estimate_win_pool）。
// 試し買いも実際の単勝購入なので、まとめに1行として残す（精算から漏らさない）。
// 1口なので希薄化は無視でき、払戻は確定オッズ×口数で精算できる（eff = 買う前のオッズ）。
function probeRow(tgt, ti, spent, WU, winP, before) {
  const od = before.get(tgt.pet_id);
  return { src: 'probe', names: [tgt.display_name || tgt.name], u: Math.round(spent / WU), unit: WU,
           uq: 0, p: winP[ti], pm: null, praw: null, od: od, eff: od };
}

async function probeWinPool(sid, pets, winP) {
  if (!isArmed() || !inBuyWindow()) {  // 試し買いは**実際の購入**。
    // 許可（アーム）が無いレース、締切60秒前より手前では走らせない。
    log(`R${sid}: ${isArmed() ? `締切${CFG.LEAD_SEC}秒前まで待ちます` : 'アームされていません'}`
        + ' → 単勝プールの実測はしません', '#888');
    return null;
  }
  // [今すぐ解析] を連打すると同じレースで何度も試し買いしてしまう。1レース1回に固定する。
  if (ST.probed[sid]) {
    log(`R${sid}: 単勝プールは実測済み（${(ST.probed[sid] || 0).toLocaleString()} rrc）`, '#888');
    const again = await jget(`${API}/api/race/by-id/${AUTH.guild}/${sid}?user=${AUTH.user}`);
    return { pets: (again && again.pets) || pets, pool: ST.probedPool && ST.probedPool[sid] };
  }
  const WU = M.win_stake_unit || 1000;
  const FLOOR = M.unbet_odds == null ? 1.5 : M.unbet_odds;
  const STEP = M.odds_step == null ? 0.01 : M.odds_step;
  const priced = pets.filter(h => Number.isFinite(+h.odds) && +h.odds > 0 && +h.odds !== FLOOR);
  if (priced.length < 3) { log(`R${sid}: オッズの出ている馬が少なく単勝プールを測れません`, '#888'); return null; }
  // 試し買い先はモデルの本命（オッズが出ている馬の中で）。どのみち買いたい馬。
  let ti = -1;
  pets.forEach((h, i) => {
    if (!priced.includes(h)) return;
    if (ti < 0 || winP[i] > winP[ti]) ti = i;
  });
  if (ti < 0) return null;
  const tgt = pets[ti];
  const maxU = Math.min(CFG.WIN_PROBE_MAX_UNITS,
                        Math.floor(Math.max(CFG.DAILY_BUDGET - ST.spent, 0) / WU));
  if (maxU < 1) { log(`R${sid}: 予算が残っておらず実測できません`, '#ffb74d'); return null; }
  const before = new Map(pets.map(h => [h.pet_id, +h.odds]));
  let spent = 0, cur = pets, wp = null;
  for (let k = 0; k < maxU; k++) {
    try {
      const r = await fetch(`${API}/api/bet`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: AUTH.user, guild: AUTH.guild, race: sid,
                               pet_id: tgt.pet_id, amount: WU, token: AUTH.token }) });
      if (!r.ok) { if (!spent) log(`R${sid}: 単勝の試し買いに失敗（実測なし）`, '#ffb74d'); break; }
      spent += WU; ST.spent += WU;
      ST.probed[sid] = spent;
      saveState(ST);
    } catch (e) { break; }
    const info2 = await jget(`${API}/api/race/by-id/${AUTH.guild}/${sid}?user=${AUTH.user}`);
    if (!info2 || !Array.isArray(info2.pets) || !info2.pets.length) break;
    cur = info2.pets;
    // 買った馬は P_j が動くので比に使えない。残りの馬で od² 加重平均を取る。
    let sw = 0, sr = 0, n = 0; const seenOd = new Map();
    for (const h of cur) {
      if (h.pet_id === tgt.pet_id) continue;
      const ob = before.get(h.pet_id), oa = +h.odds;
      if (!ob || !Number.isFinite(oa) || oa <= 0 || ob === FLOOR || oa === FLOOR) continue;
      const w = oa * oa; sw += w; sr += w * (oa / ob); n++;
      // 誤差の見積もりだけは**オッズが同じ馬をまとめて1つ**として数える。
      // 丸め誤差は「オッズの値」に対して決まるので、同値の馬を独立サンプル扱いすると
      // 1/√n ぶん精度を過大評価する（NPCが均等に賭けて全馬同オッズのとき実際に外した）。
      if (!seenOd.has(oa)) seenOd.set(oa, w);
    }
    if (sw <= 0 || n < 2) continue;
    const R = sr / sw;
    if (R <= 1) continue;
    let P = spent / (R - 1);
    // NPC の初期金だけでプールは win_pool_seed 以上ある。それを下回る推定は、試し買いの
    // 前後に他人の賭けが入って比 R が歪んだもの（R2531 で 17,000 と出た）。測り直す。
    if (P + spent < (M.win_pool_seed || 0)) continue;
    let swErr = 0; for (const w of seenOd.values()) swErr += w;
    const sdR = (STEP / Math.sqrt(12)) * Math.sqrt(2 / swErr);
    let rel = sdR * P / spent;
    const sdAbs = rel * P;
    let exact = false;
    if (sdAbs < WU) {                       // 1σ が1格子未満 → 1,000rrc単位に確定できる
      P = Math.round(P / WU) * WU;
      if (sdAbs < WU / 4) exact = true;
      // 格子に載せた以上、誤差は**半格子より小さくは名乗れない**（量子化の下限）
      rel = Math.max(rel, (WU / 2) / P);
    }
    wp = { pool: P + spent, delta: spent, n: n, err: rel, exact: exact };
    if (exact || rel <= CFG.WIN_PROBE_TARGET_ERR) break;
  }
  if (!wp) {
    if (spent) log(`R${sid}: 試し買い ${spent.toLocaleString()} rrc したが実測できず → 初期金で計算`, '#ffb74d');
    return spent ? { pets: cur, pool: null, probe: probeRow(tgt, ti, spent, WU, winP, before) } : null;
  }
  log(`R${sid}: ${wp.exact ? '✅ 単勝プールを確定' : '🔬 単勝プールを実測'} `
      + `${wp.pool.toLocaleString()} rrc`
      + `（試し買い ${wp.delta.toLocaleString()} rrc / ${wp.n}頭`
      + (wp.exact ? '' : ` / 精度 ±${(wp.err * 200).toFixed(0)}%`) + `）`, '#81c784');
  ST.probedPool = ST.probedPool || {}; ST.probedPool[sid] = wp.pool; saveState(ST);
  return { pets: cur, pool: wp.pool, probe: probeRow(tgt, ti, spent, WU, winP, before) };
}

// ---- 単勝（Python: analyze の単勝ブロックと同じ手順）----
function analyseWin(sid, pets, winP, measuredPool, budgetLeft) {
  const none = { picks: [], cost: 0 };
  const WU = M.win_stake_unit || 1000;
  const odds = pets.map(h => (typeof h.odds === 'number' ? h.odds : NaN));
  const mine = pets.map(h => +(h.my_amount || 0));
  const ownRrc = mine.reduce((a, b) => a + b, 0);
  const ownUnits = Math.floor(ownRrc / WU);
  const left = Math.max(0, (M.win_max_total_units || 100) - ownUnits);
  if (left <= 0) { log(`R${sid}: 単勝は既に上限 ${ownUnits}口 → 追加なし`, '#888'); return none; }

  const fl = OasisModel.diagnoseOddsFloor(odds, mine, M);
  for (const m of fl.messages) log(`R${sid}: ${esc(m)}`, '#ffb74d');
  // 市場確率は「未投票馬を除外し、下限に張り付いた本命は本当のオッズで」計算する
  const oddsMkt = fl.odds_eff.map((o, i) => (fl.unbet[i] ? NaN : o));
  const mktP = OasisModel.marketWinProb(oddsMkt, 1.0);
  if (!mktP) { log(`R${sid}: 単勝オッズを読めません → 単勝は見送り`, '#888'); return none; }

  // 実測できたらそれを使う。無ければ NPC の初期金を**下限として**使う
  // （実際のプールはこれ以上あるので希薄化を多めに見積もる＝買い控える方向で安全側）。
  const pool = measuredPool || M.win_pool_seed || 0;
  if (!measuredPool && (M.win_pool_seed || 0) > 0) {
    log(`R${sid}: 単勝プールは初期金 ${(M.win_pool_seed).toLocaleString()} rrc と仮定（控えめ）`, '#888');
  }
  if (pool <= 0) return none;
  const others = pool - ownRrc;
  if (others <= 0.15 * pool) {
    log(`R${sid}: 単勝プールの大半が自分の掛け金 → どう買っても期待値マイナス。単勝なし`, '#ffb74d');
    return none;
  }
  // 少頭数の上限は M.win_small_field_hours の時刻だけ（23時の上位レースが荒れる）。キーが無い古い model.json は全時刻。
  const sfHours = M.win_small_field_hours;
  const smallField = pets.length < (M.min_field_trifecta || 8)
    && mNum('win_small_field_max_units', 20) < (M.win_max_total_units || 100)   // 100 なら絞らない
    && (!Array.isArray(sfHours) || !sfHours.length || sfHours.includes(nextRaceTime().getHours()));
  const winTotalCap = smallField
    ? Math.min(M.win_max_total_units || 100, mNum('win_small_field_max_units', 20))
    : (M.win_max_total_units || 100);
  if (smallField) {
    log(`R${sid}: ${pets.length}頭の少頭数レース → 単勝は合計 ${winTotalCap}口までに絞ります`
        + '（少頭数は本命の的中率が落ちる）', '#ffb74d');
  }
  const lam = CFG.MODEL_WEIGHT;
  const pBet = winP.map((p, i) => lam * p + (1 - lam) * (Number.isFinite(mktP[i]) ? mktP[i] : p));
  const D = M.defaults || {};
  // 同名馬がいると name で引き戻せないので、一意キー「i:名前」を渡して後で剥がす。
  const key = pets.map((h, i) => `${i}:${h.display_name || h.name}`);
  // ⚠ 安牌モードは単勝には掛けない。単勝は予測80%以上の帯で 予測94.5% → 実測93.9% と
  //   較正が合っており、52レースでも 125%（σ差し戻し後は149%）と稼ぎ頭。絞る理由がない。
  const [picks] = OasisModel.winBetPicksPool(
    key, pBet, fl.odds_eff, pool,
    kellyBank(), D.kelly_fraction || 0.25, D.win_edge_min ?? 0.05,
    { stakeUnit: WU,
      // ⚠ totalUnits は「このレースの**合計**上限」であって残り枠ではない。
      //   winBetPicksPool は中で budget = min(totalUnits, riskUnits) - 購入済み を
      //   やるので、ここに残り枠（left）を渡すと購入済みを二重に引いてしまう。
      //   試し買いで1口入れると 100 → 99口 で止まっていたのはこれ（Python 側は
      //   WIN_MAX_TOTAL_UNITS をそのまま渡していて正しい）。
      //   金額の上限も同じ理由で購入済みぶんを足し戻してから渡す。
      // 少頭数（3連単が成立しない頭数）は本命の的中率が落ちるので合計上限を絞る。
      //   9月実測: 8頭以上の単勝 回収率121% / 8頭未満 56%。
      totalUnits: Math.min(winTotalCap,
                           ownUnits + Math.floor(Math.max(budgetLeft, 0) / WU)),
      maxUnits: M.win_max_units || 100, riskCapFrac: riskFrac(),
      minProb: mNum('win_min_prob', 0.50),
      skipP: mNum('win_skip_p', 0.90), skipOd: mNum('win_skip_od', 10.0), skipRatio: mNum('win_skip_ratio', 3.0),
      myUnits: mine.map(a => Math.floor(a / WU)), unbet: fl.unbet });
  if (!picks || !picks.length) { log(`R${sid}: 単勝に+EVの馬なし`, '#888'); return none; }
  const out = picks.map(r => {
    const i = parseInt(String(r.name).split(':')[0], 10);
    return { i, name: pets[i].display_name || pets[i].name,
             // ⚠ winBetPicksPool が返すキーは Python と同じ `eff_od`。
             //   `eff` にすると undefined になって .toFixed() で落ちる（実際に落とした）。
             units: r.units, eff: r.eff_od, edge: r.edge, p: r.p,
             od: r.unbet ? null : r.odds };   // 買う前の表示オッズ（未投票は null）
  }).filter(x => x.i >= 0 && pets[x.i]);
  return { picks: out, cost: out.reduce((a, x) => a + x.units * WU, 0) };
}

// ---- 買い目を画面に出す（アーム中ならそのまま購入する）----
function showPending(pl) {
  PENDING = pl;
  const WU = pl.winUnit;
  const rows = [];
  // od は「買う前の表示オッズ」、実効odは「自分の口数を入れて薄まったあと」。
  // パリミュチュエルなので必ず 実効od ≤ od になる。ここが縮むほど自分の金が
  // プールを押し上げている＝入れすぎ、の目安になる。
  const odCell = (od, eff, d) => (od == null
    ? `実効od <b>${fx(eff, d)}</b>（未成立）`
    : `od ${fx(od, d)} → 実効 <b>${fx(eff, d)}</b>`);
  for (const p of pl.picks) {
    rows.push(`　3連単 ${esc(p.names.join(' → '))} ${p.k || 1}口`
      + `　的中 ${fx(p.p * 100, 1)}%　${odCell(p.od, p.eff, 1)}`
      + `　<span style="color:#81c784">+${fx(p.edge * 100, 0)}%</span>`);
  }
  for (const w of (pl.win || [])) {
    rows.push(`　単勝 ${esc(w.name)} ${w.units}口`
      + `　的中 ${fx(w.p * 100, 1)}%　${odCell(w.od, w.eff, 2)}`
      + `　<span style="color:#81c784">+${fx(w.edge * 100, 0)}%</span>`);
  }
  const armed = isArmed() && pl.canBuy;
  $('_pick').style.display = 'block';
  $('_pick').innerHTML =
    `<b style="color:#81c784">R${pl.sid} 推奨 ${rows.length}件 / ${pl.cost.toLocaleString()} rrc</b><br>`
    + rows.join('<br>')
    + '<br><button id=_buy style="width:100%;margin-top:.5rem;padding:.7rem;background:#2e7d32;'
    + `color:#fff;border:none;border-radius:5px;font-weight:700;cursor:pointer">${armed ? '⏳ 自動購入します…' : '🛒 これを購入する'}</button>`;
  $('_buy').onclick = doBuy;
  try {
    if (Notification && Notification.permission === 'granted') {
      new Notification('おあしすっち 買い目を用意しました',
        { body: `R${pl.sid}　${rows.length}件 / ${pl.cost.toLocaleString()} rrc` });
    }
  } catch (e) {}
  // アーム済み（＝人がこのレースぶんのリンクを貼って自動購入を許可した）なら
  // ここでそのまま買う。アームは1レース限りで、買った時点で外れる。
  if (armed) { log(`R${pl.sid}: アーム中なので自動購入します`, '#e2b96f'); doBuy(); return; }
  if (isArmed() && !pl.canBuy) {
    const left = Math.round((nextRaceTime() - Date.now()) / 1000);
    log(`R${pl.sid}: これは下見です（締切まで ${Math.floor(left/60)}分）。`
        + `締切 ${CFG.LEAD_SEC}秒前にオッズを取り直して買います`, '#e2b96f');
  }
}

// ---- 購入 ----
// 3連単は /api/trifecta/buy（1回10口まで）、単勝は /api/bet（1回100口まで）。購入画面と同じ上限。
let buying = false;
async function doBuy() {
  if (buying || !PENDING) return;
  buying = true;
  const btn = $('_buy'); if (btn) { btn.disabled = true; btn.style.opacity = .5; btn.textContent = '購入中…'; }
  const pl = PENDING;
  let bought = 0;
  // 戻り値: 'ok'      = 買えた（APIが受理した）
  //         'unknown' = 通信エラー。届いたか不明。これ以上送らない（二重購入を避ける）
  //         'fail'    = APIに**拒否された**（金は動いていないので割って送り直してよい）
  // ⚠ 'unknown' を 'ok' と混ぜてはいけない。2026/09/05 21時に、まとめでは
  //   299,000rrc 買ったことになっているのに BOT に1件も届かない、という取り違えが起きた。
  const post = async (url, body, label, amount, quiet) => {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
                                   body: JSON.stringify(body) });
      let d = {}; try { d = await r.json(); } catch (e) {}
      if (!r.ok && r.status >= 500) {
        // 502/504 などは処理済みのことがある → 再送も分割もしない（二重購入を避ける）
        ST.spent += amount;
        log(`R${pl.sid} ⚠ ${label} HTTP ${r.status}（送信済みか不明・予算からは引きました）`, '#ffb74d');
        await sleep(400);
        return 'unknown';
      }
      if (r.ok && d.status !== 'error') {
        ST.spent += amount; bought++;
        log(`R${pl.sid} ✅ ${label}`, '#81c784');
        await sleep(400);
        return 'ok';
      }
      const msg = String(d.detail || d.message || ('HTTP ' + r.status));
      if (!quiet) {
        log(`R${pl.sid} ❌ ${label} ${esc(msg)}`, '#ef5350');
        if (/token|auth|unauthor|expire/i.test(msg)) {
          log('→ token が無効です。新しい購入リンクを貼り直してください。', '#ffb74d');
        }
      }
      await sleep(400);
      return 'fail';
    } catch (e) {
      // 届いているかもしれないので**予算は減らす**。減らさないと、実際には
      // 買えているのに残額が過大なまま1日分ずっとズレ続ける（安全側に倒す）。
      // 同じ理由で**再送もしない**（二重購入になりうる）。
      ST.spent += amount;
      log(`R${pl.sid} ⚠ ${label} 通信エラー（送信済みか不明・予算からは引きました）: `
          + esc(e.message), '#ffb74d');
      await sleep(400);
      return 'unknown';
    }
  };

  // chunk 口ずつ送る（購入画面の1回上限に合わせる）。口数の合計は変えない。
  const buyUnits = async (url, mkBody, label, units, unit, chunk) => {
    let leftU = units, sent = 0, unsure = 0;
    while (leftU > 0) {
      const u = Math.min(leftU, chunk);
      const r = await post(url, mkBody(u), `${label} ${u}口`, u * unit);
      if (r === 'ok') sent += u;
      else if (r === 'unknown') { sent += u; unsure += u; }
      leftU -= u;
    }
    return [sent, unsure];   // [計上した口数, そのうち届いたか不明な口数]
  };

  // 買えたぶんだけを積む（post が false ＝ APIに拒否された口数は入れない）。
  const done = [];
  for (const pk of pl.picks) {
    const [got, unsure] = await buyUnits(`${API}/api/trifecta/buy`,
      u => ({ user: AUTH.user, guild: AUTH.guild, race: pl.sid,
              first: pl.pets[pk.c.i].pet_id, second: pl.pets[pk.c.j].pet_id,
              third: pl.pets[pk.c.k].pet_id, amount: u * pl.unit, token: AUTH.token }),
      `3連単 ${pk.names.join('→')} 的中${fx(pk.p * 100, 1)}% `
      + `od${fx(pk.od, 1)}→${fx(pk.eff, 1)} +${fx(pk.edge * 100, 0)}%`,
      pk.k || 1, pl.unit, CFG.TRI_PER_REQ);
    if (got) done.push({ kind: pk.favMkt ? '市場本命' : '3連単',
                         src: pk.favMkt ? 'mfav' : (pk.unformed ? 'sleeve'
                                                   : (pk.swap23 ? 'ev23' : 'ev')),
                         names: pk.names, name: pk.names.join('→'), u: got,
                         uq: unsure, unit: pl.unit, p: pk.p, pm: pk.pModel == null ? null : pk.pModel,
                         // ならす前のモデル確率。後で「ならしが効いたか」を測るのに要る。
                         praw: pk.pRaw == null ? null : pk.pRaw,
                         od: pk.od, eff: pk.eff, edge: pk.edge });
  }
  for (const w of (pl.win || [])) {
    const [got, unsure] = await buyUnits(`${API}/api/bet`,
      u => ({ user: AUTH.user, guild: AUTH.guild, race: pl.sid,
              pet_id: pl.pets[w.i].pet_id, amount: u * pl.winUnit, token: AUTH.token }),
      `単勝 ${w.name} 的中${fx(w.p * 100, 1)}% `
      + `od${fx(w.od, 2)}→${fx(w.eff, 2)} +${fx(w.edge * 100, 0)}%`,
      w.units, pl.winUnit, CFG.WIN_PER_REQ);
    if (got) done.push({ kind: '単勝', src: 'win', names: [w.name], name: w.name, u: got,
                         uq: unsure, unit: pl.winUnit, p: w.p, pm: null,
                         od: w.od, eff: w.eff, edge: w.edge });
  }
  // ---- 購入まとめ。**人が読む用ではなく、後から機械で集計する用**。
  //      見出し1行＋JSON 1行。Discord に貼っても壊れない1行JSONにしてある。
  //      後から実結果（races.jsonl の着順）と突き合わせて、帯ごとの的中率・回収率・
  //      モード別の成績を出すのに必要な文脈（プール・所持金・モード・版）を全部載せる。
  //      ⚠ 時刻に半角コロンを使わない。Discord が `:59:` を絵文字として食う。
  // ⚠ ここは**購入が全部終わった後**に走る。ここで例外を投げると、金は動いたのに
  //   報告だけ消えて buying が true のまま固まる（2026/09/15 に実際に起きた：
  //   スコープに無い D を参照して ReferenceError）。だから丸ごと try で囲い、
  //   失敗しても購入フローは必ず最後まで進める。買い目ゼロでも1行は必ず出す。
  pl.late = await lateOdds(pl);
  emitSummary(pl, done, bought);
  // 送信不明も「買ったかもしれない」に数える。0 にすると、[今すぐ解析] や再注入で同じレースをもう一度買う。
  ST.done[pl.sid] = { t: Date.now(), n: bought + done.reduce((a, d) => a + (d.uq ? 1 : 0), 0) };
  disarm(`R${pl.sid} の購入が終わったのでアームを解除しました`);
  saveState(ST);
  PENDING = null; $('_pick').style.display = 'none'; buying = false; render();
}

// ---- 締切直前のオッズ（記録用）----
// 買った時点（締切13秒前）のオッズと、締切直前のオッズの差（駆け込みの他人の金・自分の買いの影響）を
// 後から測るためのもの。買い目には一切使わない。どんな失敗でも null を返し、まとめは必ず出す。
async function lateOdds(pl) {
  try {
    const left = (nextRaceTime() - Date.now()) / 1000;
    if (left <= 1 || left > CFG.LEAD_SEC + 5) return null;     // 締切済み・窓の外の手動購入は取らない
    if (left > CFG.LATE_SEC) await sleep((left - CFG.LATE_SEC) * 1000);
    const nm = h => h.display_name || h.name;
    const idx = new Map(pl.pets.map((h, i) => [nm(h), i]));
    // 3連単はオッズが付いていた候補（買った組を含む）を最大10組
    const tri = (pl.cand || []).filter(c => c.od || c.u).slice(0, 10)
      .map(c => ({ n: c.n, ix: c.n.map(x => idx.get(x)) })).filter(c => !c.ix.some(x => x == null));
    const at = (nextRaceTime() - Date.now()) / 1000;
    const grab = Promise.all([
      jget(`${API}/api/race/by-id/${AUTH.guild}/${pl.sid}?user=${AUTH.user}`),
      ...tri.map(c => jget(`${API}/api/trifecta/odds?guild=${AUTH.guild}&schedule_id=${pl.sid}`
        + `&first=${pl.pets[c.ix[0]].pet_id}&second=${pl.pets[c.ix[1]].pet_id}&third=${pl.pets[c.ix[2]].pet_id}`)),
    ]);
    const got = await Promise.race([grab, sleep(4000).then(() => null)]);
    if (!got) { log(`R${pl.sid}: 締切直前のオッズが4秒で取れませんでした（記録だけなので購入には影響なし）`, '#888'); return null; }
    const [info, ...tods] = got;
    const r3 = x => (x == null ? null : Math.round(x * 1000) / 1000);
    const late = {
      left: r3(at),
      w: ((info && info.pets) || []).map(h => ({ n: nm(h), od: typeof h.odds === 'number' ? r3(h.odds) : null })),
      t: tri.map((c, i) => ({ n: c.n, od: tods[i] && typeof tods[i].odds === 'number' ? r3(tods[i].odds) : null })),
    };
    log(`R${pl.sid}: 締切 ${at.toFixed(1)}秒前のオッズを記録しました（単勝${late.w.length}頭・3連単${late.t.length}組）`, '#888');
    return late;
  } catch (e) { return null; }
}

// ---- 購入まとめ（買わなかったレースでも出す）----
function emitSummary(pl, done, bought) {
  if (pl.probe) done = done.concat([pl.probe]);
  try {
    const stake = done.reduce((a, d) => a + d.u * d.unit, 0);
    const t = new Date();
    const stamp = `${t.getFullYear()}/${t.getMonth() + 1}/${t.getDate()} `
      + `${t.getHours()}時${String(t.getMinutes()).padStart(2, '0')}分`;
    const r3 = x => (x == null ? null : Math.round(x * 1000) / 1000);
    const rec = {
      v: AP_VER, c: M.core_version, sid: pl.sid, stamp: stamp,
      took: pl.took == null ? null : r3(pl.took),
      d: pl.dist, s: pl.track, nf: pl.nField,
      pool3: pl.poolTri == null ? null : Math.round(pl.poolTri),
      poolW: pl.poolWin == null ? null : Math.round(pl.poolWin),
      bank: Math.round(pl.bank || 0),
      sig: [M.race_sigma, M.tri_sigma],
      cfg: { safe: SAFE ? 1 : 0, mfav: MFAV ? 1 : 0,
             pmin: M.defaults ? M.defaults.min_prob : null,
             safep: SAFE ? safeP() : null, edge: CFG.EDGE_MIN,
             kelly: mNum('kelly_fraction', 0.25) },
      bets: done.map(d => ({ t: (d.src === 'win' || d.src === 'probe') ? 'win' : 'tri', src: d.src, n: d.names,
                             u: d.u, unit: d.unit, unsure: d.uq || 0,
                             p: r3(d.p), pm: r3(d.pm), pr: r3(d.praw),
                             od: r3(d.od), eff: r3(d.eff) })),
      rej: (pl.rej || []).map(r => ({ n: r.names, p: r3(r.p), od: r3(r.od), eff: r3(r.eff),
                                      edge: r3(r.edge), w: r.why })),
      // 賭け方の全記録: 3連単はモデル確率の上位20組（p=モデル, pa=補正後, mk=市場シェア, u=買った口数）、
      // 単勝は予測上位5頭。Discord 側は1900字で切れるが reports.txt には全文が残る。
      cand: (pl.cand || []).map(c => ({ n: c.n, p: r3(c.p), pa: r3(c.pa), od: r3(c.od),
                                        mk: r3(c.mk), u: c.u })),
      wc: (pl.wc || []).map(c => ({ n: c.n, p: r3(c.p), od: r3(c.od) })),
      // 予想に使ったモデル（sim＝区間シミュレータ / ridge＝従来）と、比較用の従来モデルの予想
      m: pl.model || 'ridge',
      rw: (pl.rw || []).map(c => ({ n: c.n, p: r3(c.p) })),
      rc: (pl.rc || []).map(c => ({ n: c.n, p: r3(c.p) })),
      // 締切直前（LATE_SEC 秒前）に取り直したオッズ（記録用）。取れなかったら null
      late: pl.late || null,
    };
    // 送信不明は見出しにも出す。JSON の unsure だけだと、貼られた人が気づけない。
    const unsureAll = done.reduce((a, d) => a + (d.uq || 0), 0);
    const lines = [`━━ R${pl.sid} ${stamp} ・ ${done.reduce((a, d) => a + d.u, 0)}口 ${stake.toLocaleString()}rrc`
                   + (unsureAll ? ` ・ ⚠送信不明 ${unsureAll}口（BOTの購入通知が無ければ買えていません）` : '') + ' ━━',
                   JSON.stringify(rec)];
    for (const l of lines) log(l, '#81c784');
    ST.sum = (ST.sum || []).concat([lines.join('\n')]).slice(-20);
    saveState(ST);
  } catch (e) {
    const l = `━━ R${pl.sid} まとめの組み立てに失敗 ━━\n`
      + JSON.stringify({ v: AP_VER, sid: pl.sid, err: String(e && e.message || e),
                         nbets: done.length, bought: bought });
    log(l, '#e57373');
    ST.sum = (ST.sum || []).concat([l]).slice(-20);
    try { saveState(ST); } catch (e2) {}
  }
}

// ---- メインループ ----
let busy = false, stopped = false, errors = 0;
let LAST_NOBET = null;   // 窓の中で買わなかったレースの文脈（まとめ用）
let NOFIND = null;       // 窓の中でレースが見つからなかったことを記録した締切時刻（1レース1回だけ出す）
async function tick(force) {
  if (stopped || busy) { render(); return; }
  // 🛒 を押さないまま締切を過ぎた買い目は捨てる。放置すると PENDING が残り続け、
  // 以降このセッションでは一切レースを解析しなくなる（画面は動いて見えるので気づけない）。
  if (PENDING && (nextRaceTime() - Date.now()) / 1000 <= 0) {
    log(`R${PENDING.sid}: 締切までに購入されなかったので破棄しました`, '#888');
    ST.done[PENDING.sid] = { t: Date.now(), n: 0 };
    saveState(ST);
    PENDING = null; $('_pick').style.display = 'none'; buying = false;
  }
  // 窓の外で作った買い目（下見）は、窓に入ったら捨てて取り直す。
  // 1時間前のオッズ・プールのまま買うと前提がズレている。
  if (PENDING && !PENDING.canBuy && inBuyWindow()) {
    log(`R${PENDING.sid}: 締切が近いのでオッズを取り直します`, '#e2b96f');
    PENDING = null; $('_pick').style.display = 'none';
  }
  if (PENDING) { render(); return; }
  if (!AUTH) { render(); return; }
  const left = (nextRaceTime() - Date.now()) / 1000;
  // 「締切まで LEAD_SEC 以内」かつ「まだ締切前」の窓でだけ動かす。
  if (!force && (left > CFG.LEAD_SEC || left <= 0)) { render(); return; }
  busy = true;
  window.__oasisHB = Date.now();               // 窓の中で tick が動いた時刻（自動購入の runner が読む）
  const tw = Date.now(), inWin = inBuyWindow();
  if (inWin && !force) log(`窓に入りました（締切まで ${left.toFixed(1)}s）`, '#888');
  try {
    const r = await findRace();
    if (inWin && !force) log(`レース確認 ${((Date.now() - tw) / 1000).toFixed(1)}s`, '#888');
    if (!r) {
      if (force) log('受付中のレースが見つかりません（締切済みかもしれません）', '#888');
      else if (NOFIND !== nextRaceTime()) {          // 窓の中なのに見つからない＝API が答えていない。黙って買い逃さない
        NOFIND = nextRaceTime();
        log('締切前なのに受付中のレースが見つかりません（API の応答なし？）。締切まで取り直します', '#ffb74d');
      }
    }
    // force（今すぐ解析）でも「購入済み」は上書きしない。ここを抜けると
    // 1レースの口数上限を何度でも回避できてしまう。
    else if (ST.done[r.sid] && ST.done[r.sid].n > 0) {
      if (force) log(`R${r.sid}: 購入済みです（1レースの上限を超えないため再解析しません）`, '#888');
    }
    else if (ST.done[r.sid] && !force) { /* 見送り済み */ }
    else {
      // 購入していいのは「締切 LEAD_SEC 前の窓の中」だけ。
      // 窓の外は下見（買い目を出すだけ・試し買いもしない）。
      const canBuy = inBuyWindow();
      const t0 = Date.now();
      const pl = await analyseRace(r.sid, r.info, canBuy);
      const took = (Date.now() - t0) / 1000;
      const leftNow = (nextRaceTime() - Date.now()) / 1000;
      if (canBuy) {
        log(`R${r.sid}: 解析 ${took.toFixed(1)}s / 締切まで残り ${leftNow.toFixed(1)}s`,
            leftNow < 5 ? '#ffb74d' : '#888');
      }
      // 下見で見送っても done にはしない（窓の中で取り直す機会を残す）。
      if (pl) pl.took = took;   // 購入まとめに出す（LEAD_SEC を詰めすぎていないかの実測）
      if (pl) showPending(pl);
      else if (canBuy) {
        ST.done[r.sid] = { t: Date.now(), n: 0 };
        if (LAST_NOBET && LAST_NOBET.sid === r.sid) { LAST_NOBET.took = took; emitSummary(LAST_NOBET, [], 0); }
        LAST_NOBET = null;
      }
      saveState(ST);
    }
    errors = 0;
  } catch (e) {
    errors++;
    log(`エラー(${errors}/3): ${esc(e.message)}`, '#ef5350');
    if (errors >= 3) { stopped = true; log('連続エラーのため停止しました', '#ef5350'); }
  } finally { busy = false; render(); }
}

$('_save').onclick = () => {
  const a = authFromUrl($('_link').value.trim());
  if (!a) { log('リンクを読めません（guild と token を含むURLを貼ってください）', '#ef5350'); return; }
  AUTH = a; localStorage.setItem(LSA, JSON.stringify(a));
  $('_link').value = ''; log('購入リンクを更新しました', '#81c784');
  arm();               // 貼った＝そのレースぶんの購入を人が許可した、とみなす
};
$('_arm').onchange = () => { if ($('_arm').checked) arm(); else disarm('自動購入を解除しました'); };
$('_x').onclick = () => {
  stopped = true;
  if (window.__oasisAutopilotTimer) clearInterval(window.__oasisAutopilotTimer);
  if (window.__oasisAutopilotClock) clearInterval(window.__oasisAutopilotClock);
  log('停止しました（監視・カウントダウンとも止めました）', '#ffb74d');
};
$('_clr').onclick = () => { ST.log = []; ST.sum = []; saveState(ST); render(); };
// コピーするのは**購入まとめだけ**（解析の途中経過は要らない）。古い順に並べる。
// 市場本命枠のトグル。日をまたいでも残るが、既定はオフ。
function renderMfav() {
  const b = $('_mf');
  if (!b) return;
  b.textContent = MFAV ? '市場本命 ON' : '市場本命 OFF';
  b.style.background = MFAV ? '#2e7d32' : '#444';
}
$('_mf').onclick = () => {
  MFAV = !MFAV;
  try { localStorage.setItem(LSM, MFAV ? '1' : '0'); } catch (e) {}
  renderMfav();
  log(MFAV
      ? `市場本命枠オン: 市場の一番人気の組を od ${mNum('market_fav_min_od', CFG.MARKET_FAV_MIN_OD)} 以上のとき ${mNum('market_fav_units', CFG.MARKET_FAV_UNITS)}口 買います（EVは見ません）`
      : '市場本命枠オフ: 従来どおり EV でのみ買います', '#4fc3f7');
};
renderMfav();

// 安牌モードのトグル。日をまたいでも残るが、既定はオフ。
function renderSafe() {
  const b = $('_sf');
  if (!b) return;
  b.textContent = SAFE ? '安牌 ON' : '安牌 OFF';
  b.style.background = SAFE ? '#2e7d32' : '#444';
}
$('_sf').onclick = () => {
  SAFE = !SAFE;
  try { localStorage.setItem(LSS, SAFE ? '1' : '0'); } catch (e) {}
  renderSafe();
  log(SAFE
      ? `安牌モード オン: 3連単は的中率 ${(safeP() * 100) | 0}% 以上だけ買います（単勝は従来どおり）`
      : '安牌モード オフ: 3連単の下限は既定値に戻ります', '#4fc3f7');
};
renderSafe();

$('_cp').onclick = async () => {
  const txt = (ST.sum || []).join('\n\n');
  if (!txt) { log('まだ購入まとめがありません', '#888'); return; }
  const b = $('_cp'), back = b.textContent;
  const ok = () => { b.textContent = '✅ コピー'; setTimeout(() => { b.textContent = back; }, 1500); };
  try { await navigator.clipboard.writeText(txt); ok(); return; } catch (e) {}
  // クリップボードAPIが使えない環境（非セキュアなど）の最後の手。
  const ta = document.createElement('textarea');
  Object.assign(ta.style, { position: 'fixed', left: '2%', top: '8%', width: '96%',
    height: '70%', zIndex: '99998', fontSize: '11px', fontFamily: 'monospace' });
  ta.value = txt; document.body.appendChild(ta); ta.focus(); ta.setSelectionRange(0, txt.length);
  let done = false; try { done = document.execCommand('copy'); } catch (e) {}
  if (done) { ta.remove(); ok(); }
  else { ta.title = '全選択済みです。Ctrl+C（スマホは長押し→コピー）'; }
};
$('_now').onclick = () => { log('手動で解析します', '#e2b96f'); tick(true); };

try {
  try { if (Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
  await loadModel();
  if (!AUTH) {
    log('購入リンクが未設定です。BOTが出したリンクを開いてから実行してください。', '#ffb74d');
    render(); return;
  }
  // 購入ページの URL に guild/user/token が入っているので、そこで開いたなら
  // 貼り付けは要らない。**アームだけ**が人の意思表示として残る。
  if (AUTH_FROM_URL) {
    log(`購入ページのリンクから認証を取り込みました（R${AUTH.sid || '?'}）。`
        + '自動購入をオンに設定しました。', '#81c784');
  } else {
    log('保存済みのリンクを使います。トークンが失効していたら'
        + '新しいリンクを開き直すか、下の欄に貼り直してください。', '#ffb74d');
  }
  await resolveApi();
  await loadBalance();
  // 起動＝人がこのレースのために開いた、とみなして自動でアームする。
  // token はレースごとに失効するので、アームが効くのは次の1レースぶんだけ。
  // 解除したいときは上のチェックを外す（disarm）。
  if (!isArmed()) { arm(); }
  render();
  window.__oasisAutopilotClock = setInterval(renderClock, 1000);
  // iOS はタブが背面に回るとタイマーが止まるので、定期監視には頼れない。
  // 「開いた時点で受付中のレースがあれば即解析」を基本動作にする。
  if (CFG.IMMEDIATE) {
    log('受付中のレースを確認します…', '#e2b96f');
    await tick(true);
  }
  const mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  if (mobile) {
    log('スマホでは定期監視は動きません（タブが止まるため）。'
      + 'レースごとにリンクを開いて実行してください。', '#ffb74d');
  } else {
    log(`監視開始。${CFG.RACE_HOURS.join('/')}時の発走${CFG.LEAD_SEC}秒前に解析します。`, '#e2b96f');
    // 窓の外では時計を見て return するだけでリクエストは投げないので、
    // 間隔を詰めても負荷は増えない。窓に入ってから最初の tick までの待ちが
    // そのまま解析時間の目減りになるので、LEAD_SEC=13 なら1秒間隔で見る。
    window.__oasisAutopilotTimer = setInterval(() => tick(false), 1000);
  }
  // ページ内のタイマーが止まっても買えるように、自動購入（clockautobuyy）が締切前に毎秒これを呼ぶ。
  // busy のあいだは何もしないので、タイマーと二重に動くことはない
  window.__oasisAutopilotTick = () => { if (!stopped) tick(false); };
} catch (e) { log('起動できません: ' + esc(e.message), '#ef5350'); }
})();
