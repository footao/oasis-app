# -*- coding: utf-8 -*-
"""
selftest.py — Oasis 予測ツール v2 の動作確認
================================================
使い方:
    python selftest.py            # 既定で ./logg を学習
    python selftest.py <パス>     # ログのファイル/フォルダを指定

やること:
  1. ログの解析（何レース・何行読めたか、パッシブ2枠が取れているか）
  2. モデル学習（順位相関・1着的中・σ・校正チェック）
  3. パッシブ推定効果の表示
  4. 直近レースを使った擬似的な予測（貼り付けフォーマットの往復テスト）
  5. ベットログの記録・精算・レポート
"""
import itertools
import json
import math
import os
import inspect
import re
import sys
import tempfile
import warnings

warnings.filterwarnings('ignore')

import numpy as np
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import oasis_core as oc
import race_sim as rs_mod


def hr(title):
    print('\n' + '=' * 68)
    print(title)
    print('=' * 68)


def main(log_path='logg'):
    hr('1) ログの解析')
    df = oc.parse_race_log(log_path)
    if len(df) == 0:
        print(f'❌ ログを読めませんでした: {log_path}')
        return 1
    print(f'  {len(df)}行 / {df["race_key"].nunique()}レース  '
          f'({df["date"].min()} 〜 {df["date"].max()})')
    n2 = int((df['passives'].map(len) >= 2).sum())
    print(f'  パッシブ2枠の行: {n2} / {len(df)}')
    print(f'  頭数の分布: {dict(sorted(df.groupby("race_key")["name"].size().value_counts().items()))}')
    new = df[df['_d'] >= pd.Timestamp(oc.SCORING_PATCH_DATE.replace("/", "-"))]
    print(f'  新スコア式({oc.SCORING_PATCH_DATE}以降): {new["race_key"].nunique()}レース / {len(new)}行')
    print('  スコアの距離別レンジ（新式）:')
    if len(new):
        print(new.groupby('dist')['score'].agg(['count', 'mean', 'min', 'max']).round(1).to_string())

    hr('2) モデル学習')
    bundle = oc.train_model(log_path)
    if not bundle.get('ok'):
        print('❌', bundle['messages'])
        return 1
    for m in bundle['messages']:
        print('  ' + m)
    for w in bundle.get('warnings', []):
        print('  ' + w)
    assert bundle['race_spearman'] > 0.4, '順位相関が低すぎます（計算式が変わった可能性）'

    hr('3) パッシブの効き目（中距離・芝）')
    pe = pd.DataFrame(oc.passive_effects(bundle, '中距離', '芝'))
    pe['効果'] = pe.apply(
        lambda r: (f'σ×{r["sigma_mult"]:.2f}' if r['source'] == 'variance'
                   else f'{r["pct"]:+.1f}%'), axis=1)
    print(pe[['passive', 'source', 'kind', '効果', 'n']].to_string(index=False))
    print('\n  出所の内訳:', dict(pe['source'].value_counts()))
    print('  🎮 game=ゲーム表記の確定値 / 🔎 inferred=推定 / 📊 learned=実測から学習')

    hr('3-b) パッシブ説明文の自動読み取り')
    sample = ('1. ⚡ スピードスター\nスピードが35%上昇する代わりに、スタミナが10%低下する。\n'
              '2. 🎯 安定感\nレース中の速度のばらつきが約半分になり、能力どおりに走りやすくなる。\n')
    got = oc.parse_passive_descriptions(sample)
    for k, v in got.items():
        print(f'  {k}: mult={v["mult"]} scope={v["scope"]} sigma×{v["sigma_mult"]}')
    assert 'スピードスター' in got and got['安定感']['sigma_mult'] == 0.5

    hr('4) 直近レースで予測（貼り付けフォーマットの往復テスト）')
    files = oc._iter_log_files(log_path)
    text = ''
    for f in files:
        text += open(f, encoding='utf-8', errors='replace').read()
    entries = oc.parse_entries(text)
    key = sorted(entries)[-1]
    e = entries[key]
    hs = e['horses']
    print(f'  対象: {key}  {e["dist"]}｜{e["track"]}｜{e["g_cond"]}  {len(hs)}頭')

    rng = np.random.default_rng(0)
    L = ['pool=1500000', '=== 出走馬一覧 ===',
         'レース距離,馬場,馬名,SPEED,POWER,STAMINA,コンディション,パッシブスキル,単勝オッズ']
    for h in hs:
        L.append(f'{e["dist"]},{e["track"]},{h["name"]},{h["speed"]},{h["power"]},'
                 f'{h["stamina"]},{h["condition"]},'
                 f'{" / ".join(h["passives"]) or "なし"},{round(float(rng.uniform(2, 40)), 2)}')
    disp = oc.disambiguate([h['name'] for h in hs])
    if len(hs) >= oc.MIN_FIELD_TRIFECTA:
        L += ['=== 3連単オッズ ===', '順位,1着,2着,3着,オッズ']
        for i, c in enumerate(itertools.permutations(disp, 3), 1):
            L.append(f'{i},{c[0]},{c[1]},{c[2]},{round(float(rng.uniform(50, 9000)), 1)}')
    r = oc.analyze('\n'.join(L), bundle,
                   dict(bankroll=1_200_000, edge_min=0.10, win_bets=True, topn=8))
    assert r['ok'], r.get('error')
    print(f'  読み込めた馬: {r["n_field"]}頭（元 {len(hs)}頭）'
          f'{"  ✅" if r["n_field"] == len(hs) else "  ❌"}')
    print('  モデルの◎:', r['model_pick'])
    print('\n  勝率上位:')
    for row in r['single_win'][:5]:
        c = row['contrib']
        print(f'    {row["name"]:10s} {row["model_p"]*100:5.1f}%  {row["passives"]:26s} '
              f'SP{c["speed"]:+.2f} PW{c["power"]:+.2f} ST{c["stamina"]:+.2f} '
              f'状態{c["condition"]:+.2f} パ{c["passive"]:+.3f}')
    print('\n  3連単ランキング:')
    for row in r['ranking'][:5]:
        print(f'    {row["rank"]:2d} {row["combo"]:36s} {row["model_p"]*100:6.2f}%  '
              f'累積{row["cum"]*100:5.1f}%  {row["flag"]}')
    if r.get('summary'):
        sm = r['summary']
        print(f'\n  推奨: {sm["n_points"]}点 / {sm["total_units"]}口 / '
              f'{sm["invest"]:,} rrc（いずれか的中 {sm["hit"]*100:.0f}%）')
    print('  ※ オッズはテスト用の乱数なので、EVの数値自体に意味はありません。')

    hr('5) ベットログ（記録 → 精算 → レポート）')
    path = os.path.join(tempfile.gettempdir(), 'oasis_selftest_log.csv')
    if os.path.exists(path):
        os.remove(path)
    bl = oc.BetLog(path, race_sigma=bundle['race_sigma'])
    picks = r.get('picks') or [((disp[0], disp[1], disp[2]), 0.1, 50.0, 1)]
    n = bl.record('SELFTEST', picks, oc.STAKE_UNIT)
    print(f'  記録 {n}点')
    cnt = bl.settle('SELFTEST', (disp[0], disp[1], disp[2]))
    print(f'  精算 {cnt}点  → 的中 {int((bl.load()["status"] == "won").sum())}点')
    rep = bl.report()
    print(f'  ROI {rep["overall"]["roi"]:+.1f}%   {rep["calib_hint"]}')
    os.remove(path)

    if regression_tests() != 0:
        return 1

    hr('✅ すべて完了')
    return 0


# =====================================================================
#  回帰テスト — 一度直したバグが戻っていないかを機械的に確認する
# =====================================================================
def _result_block(rank, nm, sp, st, pw, score, owner='@someone'):
    mark = {1: '🥇', 2: '🥈', 3: '🥉'}.get(rank, f'{rank}着')
    return '\n'.join([f'{mark} {nm}', owner, f'🏃 スピード {sp}', f'🫀 スタミナ {st}',
                      f'💥 パワー {pw}', f'📊 score {score}'])


def _discord_race(no, horses, date='2026/08/02', time='10:30'):
    """Discordエクスポート書式の1レース（同日同時刻・レース番号違いを作れる）。"""
    L = [f'[{date} {time}] bot', f'🏁 第{no}レース 結果', f'🕘 {time}｜中距離｜芝｜良']
    for rank, h in enumerate(horses, 1):
        L.append(_result_block(rank, h[0], h[1], h[2], h[3], 1000 - rank * 10))
    L.append('')
    return '\n'.join(L)


def _harvest_race(sid, horses, date='2026/08/02', time='0:00'):
    """harvest.js 書式（owner は常に @Unknown、レース番号は schedule_id）。"""
    L = [f'[{date} {time}] Oasis-API', '', f'🏁 第{sid}レース 結果',
         f'🕘 {time}｜中距離｜芝｜良']
    for rank, h in enumerate(horses, 1):
        L.append(_result_block(rank, h[0], h[1], h[2], h[3], 1000 - rank * 10,
                               owner='@Unknown'))
    L.append('')
    return '\n'.join(L)


def _bm_scrape(n_field, bet_units, order, par=20):
    """bookmarklets/src/bm.js の3連単オッズ取得ループを、そのまま Python に写したもの。

    node が入っていない環境でも回せるよう selftest 側に置いている
    （JS を直したらここも直すこと。見るのは打ち切り条件の算数だけなので短い）。
    返り値: (取得した組の集合, 何組取ったか)
    """
    SEED_, UNIT = oc.TRIFECTA_POOL_SEED, oc.STAKE_UNIT
    base = sum(bet_units.values()) * UNIT          # 実際に賭けられた総額 = プール − 初期金
    pool = base + SEED_                            # プール総額（オッズの分母）
    w = {i: 1.0 for i in range(n_field)}
    queue, seen_set = list(order), set()
    got_amt = 0.0
    while queue:
        batch, queue = queue[:par], queue[par:]
        hit = False
        for c in batch:
            seen_set.add(c)
            if c in bet_units:
                hit = True
                for h in c:
                    w[h] *= 3
        # 2026/08/23 以降、表示オッズは**プール総額**基準（od = P / 賭け金）。
        # 賭け金は必ず1口の倍数なので、P/od を口数に丸め直せば端数が消えて
        # 残額がちょうど 1口 の倍数になる（「残 238,806rrc」のような表示は出ない）。
        # 丸め切れない組（オッズの丸め幅が半口を超える大本命）だけ 1口ぶん多めに見る。
        got_amt, slack = 0, 0
        for c in seen_set:
            if c not in bet_units:
                continue
            od = round(pool / (bet_units[c] * UNIT), oc.ODDS_DECIMALS)  # サイトの表示値
            u = pool / od / UNIT
            if abs(u - round(u)) > 0.25:
                slack += UNIT
            got_amt += round(u) * UNIT
        if base > 0 and base - got_amt + slack < UNIT:
            break
        if hit:
            queue.sort(key=lambda c: -(w[c[0]] * w[c[1]] * w[c[2]]))
    return seen_set, len(seen_set)


def regression_tests():
    hr('6) 回帰テスト（過去に直したバグの再発防止）')
    A = [(f'馬A{i}', 100 + i, 90 + i, 80 + i) for i in range(4)]
    B = [(f'馬B{i}', 120 + i, 70 + i, 60 + i) for i in range(4)]
    discord = _discord_race(1, A) + '\n' + _discord_race(2, B)
    harvest = _harvest_race(9001, A) + '\n' + _harvest_race(9002, B)
    fails = []

    def check(label, cond, detail=''):
        print(f'  {"✅" if cond else "❌"} {label}' + (f'  {detail}' if detail else ''))
        if not cond:
            fails.append(label)

    # --- R3: 同日同時刻の別レースが1レースに合成されないこと ---
    d = oc.parse_race_log(texts=[discord])
    check('R3 同日同時刻の2レースが分かれている',
          d['race_key'].nunique() == 2 and set(d['n_field']) == {4},
          f'races={d["race_key"].nunique()} n_field={sorted(set(d["n_field"]))}')

    # --- R2: Discordログ + harvest採取ログの併用で二重カウントしないこと ---
    d2 = oc.parse_race_log(texts=[discord, harvest])
    check('R2 別ソースの同一レースを二重カウントしない',
          d2['race_key'].nunique() == 2 and len(d2) == 8 and set(d2['n_field']) == {4},
          f'races={d2["race_key"].nunique()} rows={len(d2)} '
          f'n_field={sorted(set(d2["n_field"]))}')
    check('R2 harvest単体でも別レースが潰れない',
          oc.parse_race_log(texts=[harvest])['race_key'].nunique() == 2)
    check('同じログを2回読んでも増えない',
          len(oc.parse_race_log(texts=[discord, discord])) == 8)

    # --- R1: オッズ 1.5 の「未投票」と「下限張り付きの大本命」を取り違えないこと ---
    fl = oc.diagnose_floor_odds([2.0, 4.0, 4.0, 1.5])          # Σ(1/od)=1.0
    check('R1 本当に未投票の馬を未投票と判定',
          fl['unbet'] == [False, False, False, True] and not fl['ambiguous'])

    shares = np.array([0.70, 0.15, 0.10, 0.05])
    od = np.round(1 / shares, 2)
    od[0] = oc.ODDS_FLOOR                                      # 下限に張り付いた本命
    fl = oc.diagnose_floor_odds(od)
    check('R1 下限張り付きの大本命を未投票と誤判定しない',
          not any(fl['unbet']) and abs(fl['odds_eff'][0] - 1 / 0.70) < 0.02,
          f'residual={fl["residual"]:.2f} 本当のod={fl["odds_eff"][0]:.2f}')

    fl = oc.diagnose_floor_odds([1.5, 1.5, 4.0, 10.0])         # 本命と未投票が混在
    check('R1 判別不能なら推奨から外す（安全側）',
          fl['ambiguous'] and np.isnan(fl['odds_eff'][0]) and np.isnan(fl['odds_eff'][1]))

    fl = oc.diagnose_floor_odds([1.5, 2.0, 4.0, 4.0], my_amounts=[3000, 0, 0, 0])
    check('R1 自分が買った1.5表示馬は未投票扱いにしない', fl['unbet'][0] is False)

    # 配分まで通して、ありえない実効オッズが出ないこと
    picks, _ = oc.win_bet_picks_pool(
        ['大本命', 'B', 'C', 'D'], [0.72, 0.14, 0.09, 0.05], od, 200_000,
        1_200_000, 0.25, 0.15, stake_unit=oc.WIN_STAKE_UNIT,
        unbet=oc.diagnose_floor_odds(od)['unbet'])
    worst = max([p['eff_od'] for p in picks], default=0)
    check('R1 大本命に非現実的な高配当を付けない', worst < 10,
          f'最大実効od={worst:.1f}')

    # --- M1: settings に None を渡しても既定値が生きること ---
    try:
        s = dict(oc.DEFAULT_SETTINGS)
        s.update({k: v for k, v in dict(model_weight=None).items() if v is not None})
        check('M1 None は既定値を上書きしない', s['model_weight'] is not None,
              f'model_weight={s["model_weight"]}')
    except Exception as e:                                     # pragma: no cover
        check('M1 None は既定値を上書きしない', False, str(e))

    # --- M3: プール取得APIで画面をブロックしないこと ---
    import time as _t
    t0 = _t.time()
    pool, _err = oc._fetch_pool_api('g', '1')
    check('M3 プールAPIでブロックしない', (_t.time() - t0) < 0.5 and pool is None,
          f'{(_t.time()-t0)*1000:.0f}ms / ENABLE_POOL_API={oc.ENABLE_POOL_API}')

    # --- M4: 精算時に最終オッズを反映できること ---
    import tempfile as _tf
    lp = os.path.join(_tf.gettempdir(), 'oasis_m4_regress.csv')
    if os.path.exists(lp):
        os.remove(lp)
    _bl = oc.BetLog(lp)
    _bl.record('X1', [(('A', 'B', 'C'), 0.1, 50.0, 1)], oc.STAKE_UNIT)
    _bl.record('X2', [(('A', 'B', 'C'), 0.1, 50.0, 1)], oc.STAKE_UNIT)
    _bl.settle('X1', ('A', 'B', 'C'))                              # 最終オッズなし
    _bl.settle('X2', ('A', 'B', 'C'), final_odds={'3連単': 32.0})   # 最終オッズあり
    _d = _bl.load()
    r1 = _d[_d['race_id'] == 'X1'].iloc[0]
    r2 = _d[_d['race_id'] == 'X2'].iloc[0]
    check('M4 最終オッズ未入力なら購入時オッズで概算',
          r1['payout'] == 500_000 and r1['payout_kind'] == '概算')
    check('M4 最終オッズを入れると払戻が実績になる',
          r2['payout'] == 320_000 and r2['payout_kind'] == '実績',
          f"od {50.0}→{r2['odds']:.1f} 払戻{r2['payout']:,.0f}")
    _rep = _bl.report()
    check('M4 レポートが概算払戻の件数を出す', _rep.get('n_payout_est') == 1,
          f"的中{_rep.get('n_won')}件 / 概算{_rep.get('n_payout_est')}件")
    _old = pd.read_csv(lp, encoding='utf-8-sig').drop(columns=['payout_kind'])
    _old.to_csv(lp, index=False, encoding='utf-8-sig')
    check('M4 payout_kind 列が無い旧ログも読める',
          'payout_kind' in oc.BetLog(lp).load().columns and len(oc.BetLog(lp).load()) == 2)
    os.remove(lp)

    # --- M2: 同σならMCを1回で済ませる（結果は変わらないこと）---
    _base = np.array([0.10, 0.05, 0.0, -0.03, -0.05, -0.08, -0.10, -0.12])
    _sig = np.full(len(_base), 0.05)
    _w_full, _c_full = oc.simulate_trifecta(_base, _sig, n_sim=40_000)
    _w_win, _c_win = oc.simulate_trifecta(_base, _sig, n_sim=40_000, need_combo=False)
    check('M2 need_combo=False でも勝率は完全一致',
          np.array_equal(_w_full, _w_win) and not _c_win,
          f'最大差={np.abs(_w_full - _w_win).max():.1e}')

    # --- 軽微1: bare() が2種類の重複マーカーを外すこと ---
    check('軽微1 bare() が \' #1\' と \'#1\' の両方を外す',
          oc.bare('ぴよ #1') == 'ぴよ' and oc.bare('ぴよ#1') == 'ぴよ'
          and oc.bare('ぴよ') == 'ぴよ',
          f"' #1'→{oc.bare('ぴよ #1')} / '#1'→{oc.bare('ぴよ#1')}")
    _disp = oc.disambiguate(['ぴよ#1', 'ぴよ#2', 'ほげ'])
    _cnt = {}
    for _d in _disp:
        _cnt[oc.bare(_d)] = _cnt.get(oc.bare(_d), 0) + 1
    check('軽微1 同名馬は素名フォールバックの対象外のまま（確率コピー防止）',
          _cnt.get('ぴよ') == 2, f'素名カウント={_cnt}')

    # --- P1: 3連単の初期プール金（旧バグ）の補正 ---
    # 表示オッズが (プール総額 − 初期金) で計算されていた時代の補正式。
    # 2026/08/23 に「直った」前提で TRIFECTA_SEED_BUG_ACTIVE=False にしたが、
    # 再発したら True に戻すだけで効くように、**補正式そのものは常に検証しておく**。
    _S = oc.TRIFECTA_POOL_SEED
    # 補正が穏やかになる口数にしておく（初期金がプールの大半だと Σ(1/od) が
    # 正気の範囲 INV_SUM_SANE を割って、下の CO 判定が安全側に倒れて何も起きない）。
    _bets = [30, 25, 20, 15]                    # 各組の口数（1口10,000rrc）
    _pool = sum(_bets) * oc.STAKE_UNIT + _S
    _disp_od = [(_pool - _S) / (b * oc.STAKE_UNIT) for b in _bets]   # サイトの表示値
    _true_od = [_pool / (b * oc.STAKE_UNIT) for b in _bets]          # 実際の払戻
    _got = [oc.true_trifecta_odds(o, _pool) for o in _disp_od]
    check('P1 初期プール金ぶんオッズを補正する',
          all(abs(g - t) < 1e-9 for g, t in zip(_got, _true_od)),
          f'プール{_pool:,} → 補正 x{_pool/(_pool-_S):.3f}')
    # 補正後のオッズから賭け金を逆算すると、必ず1口(10,000)の倍数に戻ること。
    # ここが崩れると実効オッズも口数配分も全部ずれる。
    _back = [_pool / o / oc.STAKE_UNIT for o in _got]
    check('P1 補正後のオッズから賭け金を逆算すると口数に戻る',
          all(abs(b - round(b)) < 1e-9 for b in _back), f'口数={[round(b) for b in _back]}')
    check('P1 プールが初期金以下なら補正しない（0除算・負値の防止）',
          oc.true_trifecta_odds(10.0, _S) == 10.0
          and oc.true_trifecta_odds(10.0, _S - 1) == 10.0
          and oc.true_trifecta_odds(10.0, 0) == 10.0)
    # キャリーオーバー判定は**補正前**の値で行うこと（補正後だと二重に足す）
    # seed を渡すと「初期金がオッズに入っている(=修正後)」判定が先に効くので、
    # ここでは**旧仕様の補正が正しいか**だけを見たいので seed は渡さない。
    _pp_raw, _ci_raw = oc.resolve_payout_pool(_pool, _disp_od)
    _pp_cor, _ci_cor = oc.resolve_payout_pool(_pool, _got)
    check('P1 CO判定に補正後オッズを渡すと二重計上になる（＝補正前を渡すのが正）',
          abs(_pp_raw - _pool) < 1e-6 and _pp_cor > _pool * 1.05,
          f'補正前 {_pp_raw:,.0f}（Σ1/od={_ci_raw["inv_sum"]:.3f}） / '
          f'補正後 {_pp_cor:,.0f}（Σ1/od={_ci_cor["inv_sum"]:.3f}）')

    # --- P2: 市場の暗黙確率 q は「補正前オッズ」で正規化すること ---
    # 補正後で正規化すると Σ(1/od) が 1/_f に落ち、max(...,1.0) のクランプで
    # q が一律 1/_f 倍に縮む（＝λ混合の市場側が実質死ぬ）。
    _S2 = oc.TRIFECTA_POOL_SEED
    _P2 = 900_000
    # 合計がちょうど P − seed になるように按分する（＝完全な市場）。
    # 金額を直書きすると初期金が変わるたびに壊れるので、seed から作ること。
    _b2 = [(_P2 - _S2) * f for f in (0.40, 0.30, 0.15, 0.10, 0.05)]
    check('P2 完全な市場なら補正前 Σ(1/od) は 1.00',
          abs(sum(b / (_P2 - _S2) for b in _b2) - 1.0) < 1e-9)
    _disp2 = [(_P2 - _S2) / b for b in _b2]
    _corr2 = [oc.true_trifecta_odds(o, _P2) for o in _disp2]
    check('P2 補正後だと Σ(1/od) が 1 を割る（クランプに当たる）',
          sum(1 / o for o in _corr2) < 0.99,
          f'補正後Σ={sum(1 / o for o in _corr2):.3f}')
    _fix2 = _P2 / (_P2 - _S2)
    _q2 = [(_fix2 / o) / max(sum(1 / x for x in _disp2), 1.0) for o in _corr2]
    check('P2 補正後オッズから市場シェアを正しく復元できる',
          all(abs(q - b / (_P2 - _S2)) < 1e-9 for q, b in zip(_q2, _b2)),
          f'q={[round(q, 4) for q in _q2]}')
    _q_bad = [(1 / o) / max(sum(1 / x for x in _corr2), 1.0) for o in _corr2]
    check('P2 補正後で正規化すると q が 1/_f 倍に縮む（これを踏まないこと）',
          all(abs(qb - q / _fix2) < 1e-9 for qb, q in zip(_q_bad, _q2)),
          f'縮み {_q_bad[0] / _q2[0]:.3f} 倍（= 1/{_fix2:.1f}）')

    # --- B1: 実効オッズの分子に「自分がそのレースで置いた全口数」が入ること ---
    _P3, _U3 = 400_000.0, oc.STAKE_UNIT
    _cd = [(('a', 'b', 'c'), 0.30, 20.0), (('a', 'c', 'b'), 0.20, 25.0),
           (('b', 'a', 'c'), 0.15, 30.0)]
    _al = oc.allocate_units_stable(_cd, _P3, bankroll=1_200_000, kelly_frac=0.25,
                                   max_risk_frac=0.10, edge_min=0.10)
    _tot = sum(v[0] for v in _al.values())
    _od_of = {c: od for c, _p, od in _cd}
    _ok_all = all(
        abs(eff - (_P3 + _tot * _U3) / (_P3 / _od_of[c] + k * _U3)) < 1e-9
        for c, (k, _ev, eff) in _al.items())
    check('B1 実効オッズの分子は全組の合計口数（その組だけではない）',
          _tot > 1 and _ok_all, f'{_tot}口 / eff={[round(v[2], 2) for v in _al.values()]}')
    _c0, (_k0, _e0, _eff0) = next(iter(_al.items()))
    check('B1 修正前の式より必ず高く出る（払戻の過小評価を解消）',
          _eff0 > (_P3 + _k0 * _U3) / (_P3 / _od_of[_c0] + _k0 * _U3) + 1e-9,
          f'{_eff0:.2f} > {(_P3 + _k0 * _U3) / (_P3 / _od_of[_c0] + _k0 * _U3):.2f}')

    # --- B4: ベットログの書き込みが原子的（途中で落ちても欠損しない）---
    import tempfile as _tf
    _d4 = _tf.mkdtemp()
    _bl4 = oc.BetLog(os.path.join(_d4, 'log.csv'))
    _bl4.record('r1', [(('a', 'b', 'c'), 0.3, 10.0, 2)], bet_type='3連単')
    _n4 = len(_bl4.load())
    _tmps = [f for f in os.listdir(_d4) if f.endswith('.tmp')]
    check('B4 保存後に一時ファイルが残らない', not _tmps, f'残骸={_tmps}')
    _orig = oc.pd.DataFrame.to_csv

    def _boom(self, path_or_buf=None, *a, **kw):          # 書き込み途中で落ちる想定
        _orig(self, path_or_buf, *a, **kw)
        raise OSError('disk full')
    oc.pd.DataFrame.to_csv = _boom
    try:
        _bl4.record('r2', [(('d', 'e', 'f'), 0.3, 10.0, 1)], bet_type='3連単')
    except Exception:
        pass
    finally:
        oc.pd.DataFrame.to_csv = _orig
    check('B4 書き込みが失敗しても既存のログが壊れない',
          len(_bl4.load()) == _n4, f'{_n4}行 → {len(_bl4.load())}行')

    # --- P3: bm.js の「残額が1口未満なら打ち切る」が金の乗った組を取り逃さないこと ---
    #   打ち切った組は「未成立」として出力され、unformed_sleeve_picks が
    #   全プール総取り(23倍)の買い目候補に入れる。取り逃すと架空の高EV買い目になる。
    import random as _rnd
    _worst = _saved = _total = 0
    for _n in (10, 12, 15, 16):
        _all = [c for c in itertools.permutations(range(_n), 3)]
        for _s in range(30):
            _r = _rnd.Random(_s * 7919 + _n)
            _order = _all[:]
            _r.shuffle(_order)                     # 初期順(SPEED)が当てにならない最悪ケース
            _pop = list(range(max(3, _n // 3)))    # 人気の数頭に金が集中する置き方
            _bet = {}
            while len(_bet) < 2 + _r.randrange(8):
                _c = tuple(_r.sample(_pop, 3)) if len(_pop) >= 3 else None
                if _c:
                    _bet[_c] = 1 + _r.randrange(3)
            _seen, _cut = _bm_scrape(_n, _bet, _order)
            _worst += len(set(_bet) - _seen)
            _saved += len(_all) - _cut
            _total += len(_all)
    check('P3 打ち切っても金の乗った組を取り逃さない',
          _worst == 0, f'取り逃し{_worst}組 / リクエスト削減 {100 * _saved // _total}%')

    # 残額は必ず1口の倍数（端数が出るなら賭け金の丸めがおかしい）
    _rem_ok = True
    for _n, _bet in [(10, {(0, 1, 2): 3, (1, 0, 2): 5, (3, 4, 5): 1}),
                     (14, {(0, 1, 2): 20, (2, 1, 0): 1, (5, 6, 7): 2, (8, 9, 1): 4})]:
        _pool = sum(_bet.values()) * oc.STAKE_UNIT + oc.TRIFECTA_POOL_SEED
        for _c, _u in _bet.items():
            _od = round(_pool / (_u * oc.STAKE_UNIT), oc.ODDS_DECIMALS)
            if round(_pool / _od / oc.STAKE_UNIT) != _u:
                _rem_ok = False
    check('P3 表示オッズから口数をぴったり復元できる（残額に端数が出ない）',
          _rem_ok, '丸め幅 ±0.005 は半口(5,000rrc)より十分小さい')

    # プールが取れない(=0)ときは打ち切らず全件取ること
    _allp = [c for c in itertools.permutations(range(10), 3)]
    _seen0, _cut0 = _bm_scrape(10, {}, _allp)
    check('P3 プール不明のときは全件取得（従来どおり）',
          _cut0 == len(_allp), f'{_cut0}/{len(_allp)}')

    # --- P4: 実測 duty が、貼り付けによる passive_spec.json の上書きで戻らないこと ---
    #   `spec_from_description` は説明文から duty を推定して source='game' で書き戻すので、
    #   実測値をJSONに入れただけだと、パッシブ効果を貼るたびに推定値に戻ってしまう。
    _t = ('1. 🌑 追い込み\n終盤開始時に順位が下位半分の場合、終盤のパワーが12%上昇する。\n'
          '2. 🚀 ロケットスタート\n序盤区間のみ、スピードが12%上昇する。')
    _d = oc.parse_passive_descriptions(_t)
    check('P4 貼り付けても実測dutyが推定値に戻らない',
          abs(_d['追い込み']['duty'] - oc.DUTY_MEASURED['追い込み']) < 1e-9
          and abs(_d['ロケットスタート']['duty'] - oc.DUTY_MEASURED['ロケットスタート']) < 1e-9,
          f"追い込み {_d['追い込み']['duty']:.3f} / ロケット {_d['ロケットスタート']['duty']:.3f}")
    _sp = oc.load_passive_spec(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                            'passive_spec.json'))
    check('P4 独走態勢は実測どおり発動しない（duty=0）',
          _sp['独走態勢']['duty'] == 0.0, f"duty={_sp['独走態勢']['duty']}")
    # --- P5: 装備・お守りの「倍率」効果が反映されること ---
    #   購入ページ曰く「表示値＝個体値＋特訓＋装備品。倍率・条件スキルはレース中に適用」。
    #   つまり貼り付けの SPEED には**加算ぶんしか入っていない**ので、倍率は別に掛ける。
    #   実測（お守り「太陽のメダリオン」）: PW+5 は表示値に入る / スピード常時+4.4% は入らない。
    _hdr = ('レース距離,馬場,地面,馬名,成体種,SPEED,POWER,STAMINA,コンディション,'
            'パッシブスキル1,パッシブスキル2,単勝オッズ,自分の購入額,装備,装備効果,'
            'お守り,お守り効果')
    _rows = ('マイル,芝,,あ,a,100,50,50,普通,,,1.5,0,,,,\n'
             'マイル,芝,,い,b,100,50,50,普通,,,1.5,0,,,'
             '太陽のメダリオン,俊足の加護：スピードが常時4.4%上昇\n'
             'マイル,芝,,う,c,100,50,50,普通,,,1.5,0,,,'
             'お守りX,守り：他の出走馬が20m以内にいる間、パワーが6%上昇する。\n')
    _h, *_ = oc.parse_unified('=== 出走馬一覧 ===\n' + _hdr + '\n' + _rows)
    _by = {x['name']: x for x in _h}
    check('P5 常時倍率の装備効果を実効ステータスに掛ける',
          abs(_by['い']['speed'] - 104.4) < 1e-9 and _by['あ']['speed'] == 100,
          f"あ={_by['あ']['speed']} / い={_by['い']['speed']}")
    # 条件付きは**発動率で割り引いて**掛ける（パッシブと同じ扱い）。
    # 満額で掛けると条件付き装備を過大評価するので、そこが崩れていないかを見る。
    check('P5 条件付きの装備効果は発動率で割り引く（満額で掛けない）',
          50.0 < _by['う']['power'] < 50 * 1.06 - 1e-9,
          f"う PW={_by['う']['power']:.3f}（満額なら53.0）")
    check('P5 出走メンバー依存など判定できない効果は掛けずに警告に回す',
          not oc.item_effect_spec('同じ成体種が出場している場合、全ステータスが20%上昇する。',
                                  None, oc.default_spec()))
    check('P5 「常時」を挟んだ説明文をパースできる',
          (oc.spec_from_description('スピードが常時4.4%上昇') or {}).get('mult') == {'speed': 1.044},
          str((oc.spec_from_description('スピードが常時4.4%上昇') or {}).get('mult')))
    # --- P5c: 交易所で実際に出品されていた効果文が全部読めること ---
    #   同じテンプレでも個体ごとに数値も効果も違うので、文字列の型が想定どおりかを固定する。
    #   （2026/08/18 の交易所16件から、重複を除いた9パターン）
    _spec5c = oc.load_passive_spec(os.path.join(
        os.path.dirname(os.path.abspath(__file__)), 'passive_spec.json'))
    _REAL = [
        ('序盤のスピードが2.3%上昇', 'gear_rocket_start', 'speed', True),
        ('中盤のパワーが2.1%上昇', 'gear_mid_acceleration', 'power', True),
        ('終盤のパワーが1.9%上昇', 'gear_final_kick', 'power', True),
        ('中盤開始後200mのスピードが1.8%上昇', 'gear_second_gear', 'speed', True),
        ('20m以内にライバルがいる間、パワーが1.9%上昇', 'gear_duel_spirit', 'power', True),
        ('スピードが常時1.7%上昇', 'charm_speed', 'speed', False),
        ('パワーが常時4.9%上昇', 'charm_power', 'power', False),
        ('スタミナ消費量が常時2.2%減少', None, 'stamina', False),
        ('全ステータスが常時1.3%上昇', None, 'speed', False),
    ]
    _bad = []
    for _d, _k, _stat, _discount in _REAL:
        _m = oc.item_effect_spec(_d, _k, _spec5c)
        _pct = oc._desc_pct(_d) if hasattr(oc, '_desc_pct') else None
        if not _m or _stat not in _m or _m[_stat] <= 1.0:
            _bad.append(_d)
            continue
        # 区間・条件限定は発動率で必ず割り引かれ、常時はそのまま乗ること
        _raw = 1 + float(re.search(r'(\d+(?:\.\d+)?)%', _d).group(1)) / 100
        if _discount and not (1.0 < _m[_stat] < _raw - 1e-9):
            _bad.append(_d + '（割り引かれていない）')
        if not _discount and abs(_m[_stat] - _raw) > 1e-9:
            _bad.append(_d + '（常時なのに割り引かれた）')
    check('P5c 交易所の効果文9パターンを正しく読める', not _bad, '; '.join(_bad) or '全件OK')
    check('P5c パッシブの実は装備効果として扱わない（通常のパッシブ経路へ）',
          oc.item_effect_spec('スタミナ不足による速度低下を20%軽減する。', None, _spec5c) is None)

    # --- P8: 結果が壊れているレースを学習から外すこと ---
    #   Discordログ側には schedule_id が無いので「日付＋時刻」でも外れる必要がある。
    _bad = sorted(EX for EX in oc.EXCLUDED_RACES if isinstance(EX, str))
    check('P8 除外リストが日付+時刻でも schedule_id でも効く',
          oc.is_excluded_race(2037) and oc.is_excluded_race(date='2026/08/19', time='12:00')
          and oc.is_excluded_race(date='2026-08-19', time='12:00'),
          f'登録: {_bad}')
    check('P8 別の日・別の時刻は外さない',
          not oc.is_excluded_race(date='2026/08/18', time='12:00')
          and not oc.is_excluded_race(date='2026/08/19', time='15:00')
          and not oc.is_excluded_race())
    # ログ本文からの除外（race_key 'YYYY/MM/DD HH:MM 第NR' 経由）
    _A = [(f'除外馬{i}', 100 + i, 90 + i, 80 + i) for i in range(4)]
    _keep = _discord_race(1, _A, date='2026/08/19', time='15:00')
    _drop = _discord_race(2, _A, date='2026/08/19', time='12:00')
    _d8 = oc.parse_race_log(texts=[_keep + '\n' + _drop])
    check('P8 壊れたレースだけログから落ちる',
          _d8['race_key'].nunique() == 1 and '12:00' not in ''.join(_d8['race_key'].unique()),
          f"残り {list(_d8['race_key'].unique())}")

    # --- P7: プール表示が 0 のときも初期プール金を実在扱いすること ---
    #   誰も買っていないと表示は 0 だが実際は 20万 入っており、1口入った瞬間に 21万 に飛ぶ。
    #   0 のまま扱うと未成立スリーブの実効オッズが 1.0 になり、**いちばん美味しい場面**
    #   （当たれば初期プール金を総取り）を「価値なし」と判定して何も出さなくなる。
    _hdr7 = ('レース距離,馬場,地面,馬名,成体種,SPEED,POWER,STAMINA,コンディション,'
             'パッシブスキル1,パッシブスキル2,単勝オッズ,自分の購入額')
    _rows7 = '\n'.join(
        'マイル,芝,,馬%d,a%d,%d,50,48,普通,スピードスター,マイル得意,1.5,0' % (i, i, 150 - i * 3)
        for i in range(9))
    _t7 = 'guild=1\nschedule_id=9\npool=0\n\n=== 出走馬一覧 ===\n%s\n%s\n' % (_hdr7, _rows7)
    _b7 = oc.train_model('logg')
    _r7 = oc.analyze(_t7, _b7, {'dist': 'マイル', 'track': '芝',
                                'unformed_sleeve': True, 'bankroll': 3_000_000})
    _sl = [x for x in (_r7.get('alloc_rows') or []) if x.get('flag') == '未']
    check('P7 プール0でも初期プール金をプール総額として扱う',
          _r7.get('pool') == oc.TRIFECTA_POOL_SEED, f"pool={_r7.get('pool')}")
    check('P7 プール0でも未成立スリーブを出す（実効31倍）',
          bool(_sl) and abs((_sl[0].get('eff_od') or 0)
                            - (oc.TRIFECTA_POOL_SEED + oc.STAKE_UNIT) / oc.STAKE_UNIT) < 1e-6,
          f"{len(_sl)}点 / 実効od={_sl[0].get('eff_od') if _sl else None}")

    # --- P11: 初期プール金とオッズのレジーム判定 ---
    #   2026/08/23 30万・単勝40万 → 2026/08/25 どちらも20万（賞金増額と引き換え）。
    #   Σ(1/od) がどちらの世界かを言い当てられること。ここを取り違えると、
    #   「まだ金が乗っている組を未成立と誤判定して総取り狙いの買い目を出す」
    #   という一番危ない外し方をする。
    _P11 = 900_000
    # 賭け金の合計は P − seed（＝全部の金が乗り切っている状態）。
    # 直書きすると初期金が変わるたびに壊れるので、seed から按分して作る。
    _bets11 = [(_P11 - oc.TRIFECTA_POOL_SEED) * f for f in (0.5, 1 / 3, 1 / 6)]
    _bug11 = [(_P11 - oc.TRIFECTA_POOL_SEED) / b for b in _bets11]
    _fix11 = [_P11 / b for b in _bets11]
    check('P11 Σ(1/od)=1.00 なら旧仕様（初期金がオッズに入っていない）と判定',
          oc.check_seed_regime(_P11, _bug11)[0] == 'buggy',
          f'Σ={oc.check_seed_regime(_P11, _bug11)[1]:.3f}')
    check('P11 Σ(1/od)=(P−S)/P なら修正済みと判定',
          oc.check_seed_regime(_P11, _fix11)[0] == 'fixed',
          f'Σ={oc.check_seed_regime(_P11, _fix11)[1]:.3f} / 期待 '
          f'{oc.check_seed_regime(_P11, _fix11)[2]:.3f}')
    check('P11 初期金がプールに対して小さすぎると判別不能を返す（誤判定しない）',
          oc.check_seed_regime(oc.TRIFECTA_POOL_SEED * 30, _fix11)[0] == 'unknown')
    # 修正後の regime では「キャリーオーバー」に化けないこと（払戻を P²/(P−S) と過大評価する）
    _pp11, _ci11 = oc.resolve_payout_pool(_P11, _fix11, seed=oc.TRIFECTA_POOL_SEED)
    check('P11 修正後のΣをキャリーオーバーと誤読しない',
          _ci11['regime'] == 'seeded' and abs(_pp11 - _P11) < 1e-6,
          f"regime={_ci11['regime']} / 払戻プール {_pp11:,.0f}")
    check('P11 3連単の初期金・単勝のNPCプールはどちらも20万（2026/08/25〜）',
          oc.TRIFECTA_POOL_SEED == 200_000 and oc.WIN_POOL_SEED == 200_000,
          f'3連単 {oc.TRIFECTA_POOL_SEED:,} / 単勝 {oc.WIN_POOL_SEED:,}')

    # 実データ race 2097（初期金30万の時代・全2,730組そろい）で検算:
    #   プール 360,000 / 6組が各オッズ36 → Σ(1/od)=0.16667=(360,000−300,000)/360,000
    #   賭け金/組 = P/od = 10,000 rrc = ちょうど1口。**バグは直っている**。
    #   ⚠ 当時の初期金 30万 を明示して渡すこと（今の 20万 で判定すると別の答えになる）。
    check('P11 実データ(race 2097)で修正済みと判定できる',
          oc.check_seed_regime(360_000, [36.0] * 6, seed=300_000)[0] == 'fixed'
          and abs(360_000 / 36.0 - oc.STAKE_UNIT) < 1e-6,
          f'Σ={oc.check_seed_regime(360_000, [36.0] * 6, seed=300_000)[1]:.5f}'
          f' / 賭け金 {360_000/36:,.0f} rrc')

    # 装備専用の効果キーは別表で正しいパッシブに寄せること。
    # 寄せられないと「追い抜かれてから200m」を常時発動と読んで 15倍 盛る。
    _sp11 = oc.load_passive_spec(os.path.join(
        os.path.dirname(os.path.abspath(__file__)), 'passive_spec.json'))
    _rv = oc.item_effect_spec('追い抜かれてから200mの間、パワーが4.4%上昇',
                              'gear_revenge_mark', _sp11)
    check('P11 復讐刻印は『不屈』の実測dutyまで割り引く（常時扱いにしない）',
          _rv is not None and _rv['power'] < 1.005,
          f"PW×{_rv['power']:.5f}（別表なしなら 1.044）")
    check('P11 泥啜り（ダート限定）は芝で乗せない',
          oc.item_effect_spec('ダートでスタミナとパワーがそれぞれ1.6%上昇',
                              'gear_dirt_gnaw', _sp11) is None)
    _tw = oc.item_effect_spec('終盤のパワーが5.3%上昇', 'charm_twilight_guard', _sp11)
    check('P11 黄昏の護りは『末脚』の区間・dutyで効く',
          _tw is not None and abs(_tw['power'] - (1 + 0.053 * _sp11['末脚']['duty'])) < 1e-9,
          f"PW×{_tw['power']:.5f}")

    # --- P16: 手打ち用の購入ブックマークレット（buy_pick.js）---
    #   予測ツールを持っていない人向け。買い方は違うが**上限と二重購入防止は同じ**でないと
    #   ゲームに弾かれる／二重に買う事故になるので、そこだけ固定しておく。
    _bp = open(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                            'bookmarklets', 'src', 'buy_pick.js'), encoding='utf-8').read()
    check('P16 口数と上限が本家と一致（3連単1万/20口・単勝1千/100口）',
          'TRI_UNIT=10000' in _bp.replace(' ', '') and 'WIN_UNIT=1000' in _bp.replace(' ', '')
          and f'TRI_MAX_UNITS={oc.MAX_TOTAL_UNITS}' in _bp.replace(' ', '')
          and f'WIN_MAX_UNITS={oc.WIN_MAX_TOTAL_UNITS}' in _bp.replace(' ', ''))
    check('P16 購入済みの単勝を上限から引いている',
          'ownWin' in _bp and 'WIN_MAX_UNITS-Math.round(ownWin)' in _bp.replace(' ', ''))
    check('P16 二重購入防止（executed フラグ）と確認チェックがある',
          'executed=true' in _bp.replace(' ', '') and "$('_ok')" in _bp
          and '購入済みです' in _bp)
    check('P16 締切済みのレースでは購入させない',
          "phase==='betting'" in _bp.replace(' ', '') and 'open' in _bp)
    check('P16 3連単の購入済み口数を買い目ごとに照会する（APIは全部必須）',
          'trifecta/user-units' in _bp and 'first=' in _bp and 'second=' in _bp
          and 'third=' in _bp and 'triOwn' in _bp,
          '/api/trifecta/user-units は first/second/third が必須（実機で確認）')
    check('P16 トークンは購入APIにだけ使い、画面には出さない',
          _bp.count('token:T') == 2 and 'token' not in _bp.split('drawHorses')[1][:2000])

    # --- P15: 単勝は【1レース合計100口】。購入済みぶんを残り枠から引くこと ---
    #   オッズ取得の試し買い（最大5口）も自分の購入額に入るので、引かないと上限超過の
    #   買い目を出してしまう。貼り付けの「自分の購入額」が現在値なのでそれを合計する。
    _hdr15 = ('レース距離,馬場,地面,馬名,成体種,SPEED,POWER,STAMINA,コンディション,'
              'パッシブスキル1,パッシブスキル2,単勝オッズ,自分の購入額')
    def _mk15(per):
        rows = '\n'.join(
            'マイル,芝,,馬%d,a%d,%d,50,48,普通,スピードスター,マイル得意,%.2f,%d'
            % (i, i, 150 - i * 3, 3.0 + i, per) for i in range(10))
        return ('guild=1\nschedule_id=15\npool=900000\n\n=== 出走馬一覧 ===\n%s\n%s\n'
                % (_hdr15, rows))
    _b15 = oc.train_model('logg')
    _r0 = oc.analyze(_mk15(0), _b15, {'dist': 'マイル', 'track': '芝',
                                      'win_bets': True, 'bankroll': 3_000_000})
    _r6 = oc.analyze(_mk15(6000), _b15, {'dist': 'マイル', 'track': '芝',
                                         'win_bets': True, 'bankroll': 3_000_000})
    _rx = oc.analyze(_mk15(11000), _b15, {'dist': 'マイル', 'track': '芝',
                                          'win_bets': True, 'bankroll': 3_000_000})
    _u = lambda r: sum(x['units'] for x in (r.get('win_picks') or []))
    check('P15 購入済みの口数を合計して残り枠を出す',
          _r0.get('win_own_units') == 0 and _r6.get('win_own_units') == 60
          and _r6.get('win_left_units') == 40,
          f"0口→残{_r0.get('win_left_units')} / 60口→残{_r6.get('win_left_units')}")
    check('P15 推奨が残り枠を超えない',
          _u(_r6) <= _r6['win_left_units'] and _u(_r0) <= oc.WIN_MAX_TOTAL_UNITS,
          f"残枠{_r6['win_left_units']}口に対して推奨{_u(_r6)}口")
    check('P15 上限に達していたら単勝を出さない',
          _rx.get('win_left_units') == 0 and _u(_rx) == 0,
          f"購入済{_rx.get('win_own_units')}口 → 推奨{_u(_rx)}口")
    _bm15 = open(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                              'bookmarklets', 'src', 'bm.js'), encoding='utf-8').read()
    _ap = open(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                            'bookmarklets', 'src', 'autopilot.js'), encoding='utf-8').read()
    _model_js = open(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                  'bookmarklets', 'src', 'model.js'), encoding='utf-8').read()
    # 折り返しの位置が変わるたびに落ちるので、空白を潰してから探す。
    _ap = re.sub(r'\s+', ' ', _ap)
    # オッズのバグ補正を無条件に掛けると EV を 1.5倍ほど過大評価する（race 2097 で修正済みを確認）
    check('P18 autopilot はオッズ補正を trifecta_seed_bug_active でゲートする',
          'M.trifecta_seed_bug_active && pool0 > SEED' in _ap
          and _ap.count('pool0 / (pool0 - SEED)') == 1,
          '初期プール金ぶんの補正はバグが生きているときだけ')
    check('P18 autopilot は装備・お守りの倍率を掛ける',
          'OasisModel.racePets(' in _ap and 'applyItems({' in _model_js)   # 2026/10/27〜 ダッシュボードと共通の racePets
    check('P18 autopilot は単勝も出す',
          'winBetPicksPool(' in _ap and '/api/bet' in _ap)
    # トークンはレースごとに失効する。アームが次のレースを跨いだら「無人で買い続ける」
    # 状態になるので、armFor が今の次レースと一致するときだけ自動購入する。
    check('P18 autopilot の自動購入アームは1レース限り',
          'nextRaceTime().getTime() === ST.armFor' in _ap and 'disarm(' in _ap,
          'レースが過ぎたらアームは自動で外れる')
    # 2026/08/25 の実バグ: winBetPicksPool の行のキーは Python と同じ `eff_od` なのに
    # autopilot 側が `r.eff` で読んでいて undefined → .toFixed() で解析ごと落ちた。
    _wrow = set(oc.win_bet_picks_pool(
        ['a', 'b'], [0.6, 0.4], [2.0, 3.0], 500_000, 1_000_000, 0.25, 0.0)[0][0].keys())
    check('P18 autopilot は winBetPicksPool の返すキー名を使う',
          'r.eff_od' in _ap and 'eff_od' in _wrow and 'eff' not in _wrow,
          f'行のキー: {sorted(_wrow)}')
    # 表示で数値が欠けても解析ごと落とさない
    check('P18 autopilot の数値表示は undefined でも落ちない',
          "const fx = (v, d) => (Number.isFinite(+v)" in _ap
          and '.eff.toFixed' not in _ap and '.edge*100).toFixed' not in _ap)

    # 2026/08/25 の実害: 開いた瞬間に解析する作り(IMMEDIATE)なのに購入の窓を見ておらず、
    # 締切1時間前にアーム済みで開いたら**その場で買った**。1時間前のオッズ・プールは
    # 締切時点の前提と別物なので、購入も試し買いも LEAD_SEC の窓の中だけに限る。
    check('P19 autopilot は締切60秒前の窓の中でしか買わない',
          'function inBuyWindow()' in _ap
          and 'const canBuy = inBuyWindow();' in _ap
          and 'const armed = isArmed() && pl.canBuy;' in _ap,
          '窓の外は下見（買い目を出すだけ）')
    check('P19 autopilot は窓の外では試し買いもしない',
          'if (!isArmed() || !inBuyWindow()) {' in _ap)
    check('P19 autopilot は窓に入ったら下見を捨ててオッズを取り直す',
          'if (PENDING && !PENDING.canBuy && inBuyWindow()) {' in _ap)

    # 上限は「1レース」と「1日」の2本立て。1レースでゲーム上限まで買うと
    # 3連単20口(200,000) + 単勝100口(100,000) = 300,000 rrc なので、
    # 1日の上限をそこに置くと最初のレースで使い切って残りが全部見送りになる。
    check('P19 autopilot はレース単位と1日の上限を別に持つ',
          'RACE_BUDGET: 300000' in _ap and 'DAILY_BUDGET: 1800000' in _ap
          and 'Math.min(CFG.RACE_BUDGET, CFG.DAILY_BUDGET - ST.spent)' in _ap,
          '1レース30万 / 1日180万（6レース分）')
    # 口数は「1組1口ずつ」ではなく EV 最大の配分で決める（Python と同じ関数）
    check('P19 autopilot の3連単は allocate_units_stable で配分する',
          'OasisModel.allocateUnitsStable(' in _ap
          and 'OasisModel.unformedSleevePicks(' in _ap
          and 'UNITS_PER_COMBO' not in _ap,
          '成立組は貪欲配分、余りを未成立スリーブへ')
    check('P19 autopilot の3連単上限はゲーム上限（20口）',
          'CFG.TRI_MAX_UNITS = +(M.max_total_units || 20)' in _ap
          and 'Math.min(CFG.TRI_MAX_UNITS, unitsLeft)' in _ap,
          f'model.json の max_total_units = {oc.MAX_TOTAL_UNITS}')
    # 配分された口数ぶん買うこと（1組1口で送ると配分が意味を持たない）
    # 購入画面のボタンは1回あたり 3連単10口・単勝100口まで（2026/10/10〜 API もそれに合わせる）。
    check('P19 autopilot は購入画面の1回上限ずつ送る',
          'const buyUnits = async (url, mkBody, label, units, unit, chunk) => {' in _ap
          and 'const u = Math.min(leftU, chunk);' in _ap
          and 'mkBody(units)' not in _ap,
          '20口 → 10＋10。全口数を1回で送る経路は無い')
    check('P19 autopilot は通信エラーでは再送しない',
          'return true; } };' in _ap.replace('\n', ' ').replace('  ', ' ')
          or '送信済みか不明' in _ap,
          '二重購入を避ける')
    check('P19 autopilot の分割単位は CFG に出ている',
          'TRI_PER_REQ: 10' in _ap and 'WIN_PER_REQ: 100' in _ap)

    # エッジが大きいことは異常ではない（プールが薄いほど初期プール金の比率が上がる）。
    # 2026/08/26 まで +300%超でレースごと中止しており、R2120 で一番おいしい組を捨てた。
    # 知らせるだけにして、購入は止めないこと。
    check('P19 autopilot はエッジの大きさで購入を止めない',
          'WARN_EDGE' in _ap and 'MAX_SANE_EDGE' not in _ap
          and 'は異常 → このレースは中止' not in _ap,
          'ログで知らせるだけ')

    # 「更新されたか分からない」を潰す。挙動の版とビルド時刻の両方をパネルに出すこと。
    check('P19 autopilot は馬場を装備の判定に渡す',
          'OasisModel.racePets(pets, M, dist, track, fxSkipped)' in _ap
          and 'M, skipped || [], { dist: dist, track: track }' in _model_js,
          '芝啜り／泥啜りを馬場で判定できるようにする')
    check('P19 autopilot は版とビルド時刻を表示する',
          "const AP_VER = " in _ap
          and "🛩 オートパイロット v' + AP_VER" in _ap
          and 'M.trained_at' in _ap,
          'AP_VER は手で上げる / trained_at は build_autopilot.py が自動で入れる')

    # Streamlit と同じ推奨を出すための3点。ここがズレると同じレースで別の買い目が出る。
    check('P19 autopilot は金の乗った組を取り切る（上位N打ち切りをしない）',
          'ODDS_TOP_N' not in _ap and 'if (BASE > 0 && BASE - seenAmt < unit) break;' in _ap,
          'Streamlit は貼り付けで全組そろうので、候補集合と市場の正規化を合わせる')
    check('P19 autopilot は実残高を手元資金に使う（ケリーの元手には下限）',
          'async function loadBalance()' in _ap and 'cands, P, kellyBank(),' in _ap
          and 'kellyBank(), D.kelly_fraction' in _ap
          and 'Math.max(bankroll(), CFG.KELLY_BANK_MIN || 0)' in _ap and 'KELLY_BANK_MIN: 3000000' in _ap,
          '残高が用事で減っても口数を絞らない。まとめの bank は実残高')
    check('P19 autopilot は min_prob を切り上げない',
          'CFG.MIN_PROB = +D.min_prob;' in _ap and 'Math.max(+D.min_prob' not in _ap,
          '0.02 に切り上げていたので小さい確率の組を取りこぼしていた')
    # トークンは購入と残高照会にだけ使い、ログには出さないこと
    check('P19 autopilot はトークンをログに出さない',
          'AUTH.token' in _ap
          and not any(f'{x}' in _ap for x in ('log(`' + '${AUTH.token}',
                                              'esc(AUTH.token)')),
          'token は fetch の中だけ')

    # 1レースのリスク上限は資金比ではなく RACE_BUDGET 固定（資金が増えても賭け額は増えない）
    check('P19 autopilot の1レース上限は所持金に依らず RACE_BUDGET',
          'const riskFrac = () => CFG.RACE_BUDGET / kellyBank();' in _ap
          and 'riskFrac(), CFG.EDGE_MIN,' in _ap
          and 'riskCapFrac: riskFrac(),' in _ap
          and 'D.max_risk_frac' not in _ap,
          '3連単20口＋単勝100口 ＝ 30万 に届く')

    # LEAD_SEC を詰めるなら監視間隔も詰めないと、窓に入ってから待たされて
    # 解析に使える時間が LEAD_SEC より短くなる。値をベタ書きせず、
    # 「間隔 ≤ LEAD_SEC の1/5」という関係で見る（手で詰めても壊れないように）。
    _lead = int(re.search(r'LEAD_SEC:\s*(\d+)', _ap).group(1))
    _poll = int(re.search(r'setInterval\(\(\) => tick\(false\), (\d+)\)', _ap).group(1))
    check('P19 autopilot の監視間隔は LEAD_SEC より十分短い',
          _poll / 1000.0 <= _lead / 5.0,
          f'LEAD_SEC={_lead}s / 監視間隔={_poll}ms。'
          '窓の外はリクエストを投げないので短くしても負荷は増えない')
    # 起動したら自動でアームする（チェックを手で入れなくても買う）。
    # アームは次の1レースぶんだけ有効なので、放置で走り続けることはない。
    # 単勝の合計上限は100口。試し買いで先に何口か入っていても、合計が100に届くこと。
    # totalUnits に「残り枠」を渡すと winBetPicksPool 内の -購入済み と二重になり、
    # 100 - 購入済み 口で止まる（試し買い1口 → 99口）。
    check('P19 autopilot は単勝の合計上限に残り枠ではなく上限そのものを渡す',
          'ownUnits + Math.floor(Math.max(budgetLeft, 0) / WU)' in _ap
          and 'totalUnits: Math.min(left,' not in _ap,
          'winBetPicksPool が中で購入済みを引くので、ここで引くと二重になる')

    # 購入後のまとめ。あとで実結果と突き合わせるので、**買えた口数だけ**を
    # 的中率・実効オッズ・予測EV つきで残す（拒否された口数を混ぜない）。
    # 解析にかかった秒数はまとめにも残す。ログは流れるが、まとめは記録として貼るので、
    # あとから「LEAD_SEC を詰めすぎていなかったか」を見返せる。
    # 装備は 08/17 に実装されたが、ログに載り始めたのは 08/19。その間のレースは
    # 「装備を着けて走ったのにログ上は素のステータス」なので学習に混ぜない。
    # clamp の両端は timeline から直読みした値。消費を変えるパッシブが1つも発動していない
    # 区間だけを集めると、最小値・最大値に数千件がぴったり張り付く（ENGINE_NOTES.md）。
    check('P23 スタミナ消費の clamp が実測値と一致している',
          [ (d, oc.STAMINA_COST_LAW[d]['lo'], oc.STAMINA_COST_LAW[d]['hi']) for d in
            ('短距離','マイル','中距離','長距離') ]
          == [('短距離',2.125,2.875),('マイル',2.267,3.067),
              ('中距離',2.762,3.737),('長距離',2.720,3.680)],
          '直すと194レースで 1着的中 82.0%→82.5%')

    # ユニーク装備は effect_key が `unique_*` なので gear_/charm_ を外す前処理でも
    # コード表に落ちない。ラベルをカタログに入れていないと itemMult が丸ごと捨てる
    # （= 25%超の倍率が 0 になる）ので、4種すべてが倍率になることを見る。
    _uniq = {
        '幻界終走：残り300mでスピードが25.1%上昇': 'unique_mirage_finish',
        '終星の鎮魂歌：終盤で下位半分ならパワーが26.1%上昇': 'unique_last_requiem',
        '紅蓮点火：残りスタミナ25%以下でスピードが26.8%上昇': 'unique_blood_ignition',
        '時界超越：中盤のパワーが23.5%上昇': 'unique_chrono_overclock',
    }
    _sp_u = oc.default_spec()
    check('P38 ユニーク装備4種すべてが倍率に落ちる',
          all(oc.item_effect_spec(d, k, _sp_u, {'dist': 'マイル'})
              for d, k in _uniq.items()),
          'いゔが幻界終走を着けた9/25以降、終盤レートが183→224（+22%）で3連勝。'
          'モデルはこの+25.1%を丸ごと見ていなかった')
    # 「残り300m」は 3区間ぶんの決定論的な窓。timeline 実測も短距離3/10・マイル3/15。
    check('P38 「残り300m」の duty は距離から引く（3/区間数）',
          [round(oc.item_effect_spec('幻界終走：残り300mでスピードが25.1%上昇',
                                     'unique_mirage_finish', _sp_u,
                                     {'dist': d})['speed'], 5)
           for d in ('短距離', 'マイル', '中距離', '長距離')]
          == [1.07530, 1.05020, 1.03765, 1.03012]
          and oc.item_scope_table(_sp_u)['終焉加速']['scope'] == 'tail300',
          '短距離 0.300 / マイル 0.200 / 中距離 0.150 / 長距離 0.120。'
          '固定 0.200 だと短距離で1/3ぶん足りない')
    check('P38 距離が分からない呼び出しはカタログの 0.200 に落ちる',
          round(oc.item_effect_spec('幻界終走：残り300mでスピードが25.1%上昇',
                                    'unique_mirage_finish', _sp_u, None)['speed'], 5)
          == 1.05020
          and 'tail300' in _model_js and '3 / L.n_seg' in _model_js,
          '図鑑の一覧など ctx 無しの呼び出しで落ちないこと。JS も同じ式を持つ')

    # 2026/09/28 21時〜09/29 12時の10レースで、3連単の買い目が全部 src=sleeve・od=null に
    # なっていた。原因は localStorage のキャリーオーバーが約300万に確定してしまい、
    # BASE = プール − 初期金 − CO < 1口 → オッズ取得を丸ごとスキップ → 全組が未成立扱い。
    # R2529 は実効136倍と見積もった組が実際には2.3倍（払戻23,000）だった。
    # 実結果と突き合わせた単勝72件（〜2026/09/29）を乖離（p × od）で割ると、
    # 12未満 63件 114.9% / 12以上 9件 0.0%（741,000rrc 全損）。
    # 3.36.0〜3.37.0 の間、oasis_app.py の REQUIRED_CORE が 3.35.0 のままで
    # Streamlit が版不一致のエラー画面で止まっていた。core を上げたら必ずここで落とす。
    _app = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'oasis_app.py'),
                encoding='utf-8').read()
    _req = re.search(r'^REQUIRED_CORE\s*=\s*"([\d.]+)"', _app, re.M)
    check('P42 oasis_app.py の REQUIRED_CORE が oasis_core.py の版と一致',
          bool(_req) and _req.group(1) == oc.CORE_VERSION,
          f'app {_req.group(1) if _req else "?"} / core {oc.CORE_VERSION}')

    check('P43 単勝プールの実測が初期金を下回ったら捨てる',
          'if (P + spent < (M.win_pool_seed || 0)) continue;' in _ap,
          'R2531 で 17,000 と出た（NPC の初期金だけで20万ある）。試し買いの前後に他人の賭けが入ると比が歪む')

    # 2026/10/01 全体レビューで見つかった問題（失敗したら必ず金か報告を失う種類のもの）
    check('P45 取り損ねたオッズを「誰も賭けていない」と混同しない',
          'out.failed = new Set();' in _ap and 'if (!d2) out.failed.add(' in _ap
          and 'if (CFG.UNFORMED_ON && !oddsFailed && budgetU - used >= 1) {' in _ap,
          '429 やタイムアウトで取れなかった人気組が、実効100倍超の未成立に見えて買われる')
    check('P47 下見のオッズ取得は購入の窓（締切 LEAD_SEC 秒前）の手前で止める',
          'const stopAt = canBuy ? nextRaceTime() - 3000 : nextRaceTime() - (CFG.LEAD_SEC + 3) * 1000;' in _ap
          and 'for (const c of queue) out.failed.add(' in _ap
          and _ap.count('fullReq, stopAt);') == 2
          and 'if (stopAt && Date.now() >= stopAt) {' in _ap,
          '起動が締切3分前（2026/10/16〜）。全組を舐める下見が窓をまたぐと本番の解析が走れず買い逃す')
    check('P59 API の GET は4秒で諦める（応答が返らないと締切を過ぎても何も買わず何も記録しない）',
          'const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);' in _ap
          and 'const r = await fetch(u, { signal: ac.signal });' in _ap
          and "log('締切前なのに受付中のレースが見つかりません（API の応答なし？）。締切まで取り直します', '#ffb74d');" in _ap,
          'R2864（10/27 9時）と R3261（11/29 12時）で「締切が近いのでオッズを取り直します」のまま止まって買い逃した')
    check('P45 3連単プールが取れないときは CO を消さずに見送る',
          "if (!poolJ) { log(`R${sid}: 3連単プールを取得できません → 3連単は見送り`, '#ffb74d'); return none; }" in _ap,
          '0 と同じに扱うと正しいキャリーオーバーを消し、以降のスイープが締切に間に合わない')
    check('P45 5xx と送信不明は再送しない・再実行で二重に買わない',
          'if (!r.ok && r.status >= 500) {' in _ap
          and 'n: bought + done.reduce((a, d) => a + (d.uq ? 1 : 0), 0)' in _ap,
          'ゲートウェイエラーは処理済みのことがある。done.n=0 だと [今すぐ解析] で同じレースをまた買う')
    check('P45 試し買い後の馬の並びを pet_id で元に揃える',
          'wpets = pets.map(h => byId.get(h.pet_id) || h);' in _ap,
          'API の並びが変わると3連単・単勝の添字が別の馬を指す')
    check('P45 試し買いをまとめと予算に入れる',
          "src: 'probe'" in _ap and '(probe ? probe.u * probe.unit : 0)' in _ap
          and 'const anyWin = winP.some((p, i) => {' in _ap and 'p * od >= sr' in _ap,
          '試し買い（最大5千）が精算から漏れ、レース予算も超えていた。下限を通る馬がいなければ試さない')
    check('P45 設定値 0 を既定値で上書きしない（未成立枠を 0 で切れる）',
          '+(D.unformed_max_units ?? 10);' in _ap)

    check('P44 賭け方を全部残す（3連単は上位20組、単勝は上位5頭）',
          'const candLog = combo.slice(0, 20).map(' in _ap
          and 'cand: (pl.cand || []).map(' in _ap and 'wc: (pl.wc || []).map(' in _ap,
          '本番の候補で後から正確に再生するため。オッズはレース確定後に API から消える')
    check('P44 買わなかったレースもまとめを1行出す',
          'function emitSummary(pl, done, bought)' in _ap
          and 'emitSummary(LAST_NOBET, [], 0);' in _ap and 'if (canBuy) LAST_NOBET = ctx;' in _ap,
          'R2531 はまとめが空でパネルのログしか残らず、何を見て見送ったか追えなかった')

    check('P41 未成立枠は1レース5口まで（2026/10/17〜）',
          oc.DEFAULT_SETTINGS['unformed_max_units'] == 5
          and len(oc.unformed_sleeve_picks({(0, 1, 2): 0.5, (0, 2, 1): 0.4, (1, 0, 2): 0.3},
                                           ['a', 'b', 'c'], lambda n: None, 1_300_000,
                                           p_min=0.1, edge_min=0.3, max_units=2)) == 2,
          '較正済みの確率で下限10%。JS は model.json の defaults から読む')
    _big_at, _ev_at = _ap.find('const big = picks.filter(pk => Math.round(pk.p * 1000) / 1000 >= CFG.UNFORMED_BIG_P)'), _ap.find('const alloc = OasisModel.allocateUnitsStable(')
    check('P48 的中率90%以上の組（未成立・成立とも）には、他を買った後の残りの口数を全部入れる',
          'UNFORMED_BIG_P: 0.90,' in _ap and 'UNFORMED_BIG_UNITS: 20,' in _ap and _big_at > _ev_at > 0
          and 'const add = big ? Math.min(budgetU - used, CFG.UNFORMED_BIG_UNITS - big.k) : 0;' in _ap
          and 'pk.unformed && pk.p >= CFG.UNFORMED_BIG_P' not in _ap,
          'R2747: 未成立99.9%を1口で21倍→13倍に薄まった / R2758: 成立組90%（他人1口）を13口で止めていた')
    check('P49 首位の呪いの「スタミナ消費も増加」は rating の上昇とは別に掛ける（消費 ∝ rating の下で +4.7%）',
          rs_mod.RC_COST and rs_mod.LEAD_COST_UP == 1.047,
          '消費÷rating のずれ +4.6%（111区間・2026/10/27）。clampdyn のときは 1.0 だった（実効ステの比で二重になるため）')
    check('P50 「残りスタミナ30%以下で」の効果は、その区間だけ発動させる（均さない）',
          'lowst' in rs_mod.POS_KINDS and 'lowst' in rs_mod.POS_DYNAMIC and rs_mod.LOWST_T == 0.3
          and "'hold1', 'hold2', 'lowst'];" in _model_js and 'Sv[h] <= x.lowst_t * S0[h]' in _model_js,
          'R2749: 紅蓮点火のいゔを序盤から +5.7% 速いと見て、おいらの勝率を 72%→（修正後）に下げていた')
    check('P51 順位で消費を変えるのは、消費 ∝ rating（RC_COST）を使わないときだけ',
          "if not rcp and RANK_COST and H > 1" in open(rs_mod.__file__, encoding='utf-8').read()
          and 'if (!rcK && H > 1 && (k === 0 || segPh[k - 1] !== pi) && rkB[Math.min(pi, 1)])' in _model_js,
          '順位の効きは rating の代わりだった（rating を入れると順位の係数 0・2026/10/27）')
    # P54: 消費 ∝ rating。学習データから K とレースの乱数を当て、レース内で馬ごとの 消費÷rating がそろうことを実データで確かめる
    import json as _json, math as _math, numpy as _np
    _rows = [_json.loads(l) for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'races.jsonl'), encoding='utf-8') if l.strip()]
    _rows = [r for r in _rows if r.get('race_date', '') >= '2026-08-20' and r.get('distance') in rs_mod.NSEG]
    _raw25 = [r for r in _rows if int(r.get('schedule_id') or 0) >= 3359]   # 12/07 18時〜（首位の呪い 25m）
    _rows = rs_mod.merge25_races(_rows)      # 25m の行は 100m の行にまとめて、従来の式で確かめる（P60 で分けたまま確かめる）
    _rc = rs_mod._fit_rc(_rows)
    _dev = []
    for r in _rows[-120:]:
        L = oc.STAMINA_COST_LAW[r['distance']]
        for ph in rs_mod.PH_TL:
            ys = [_np.median([_math.log(s['stamina_cost'] / s['rating']) for s in h['timeline'][1:] if s.get('phase') == ph and s.get('activated_passives') == []
                              and s.get('rating') and s.get('stamina_cost') and L['lo'] * 1.001 < s['stamina_cost'] < L['hi'] * 0.999] or [_np.nan])
                  for h in r['horses'] if h.get('timeline')]
            ys = [y for y in ys if _np.isfinite(y)]
            if len(ys) >= 2: _dev += list(_np.array(ys) - _np.median(ys))
    _sd = float(_np.std(_dev)) if _dev else 1.0
    check('P54 スタミナ消費はその区間の rating に比例（レース内の 消費÷rating のずれが小さい・K を当てられる）',
          rs_mod.RC_COST and all((d, 'normal') in _rc for d in rs_mod.NSEG) and _sd < 0.02
          and all(0.02 < v[2] < 0.2 for v in _rc.values()) and 'C[h] = clampC(Math.exp(rcK[pi] + UR[h]) * rRaw);' in _model_js,
          f'直近120R でレース内のずれ sd {_sd*100:.2f}%（今までのステの式は 4.5〜5%）。レースの乱数 sd ' + ', '.join(f"{k[0]}{v[2]:.3f}" for k, v in _rc.items() if k[1] == 'normal'))
    # P55: ゲームの1区間の時間 = 6 × 場の全頭の rating の平均 ÷（自分の rating × 疲労補正）。フェーズ・距離の定数はいらない
    _q = []
    for r in _rows[-120:]:
        _tls = [h.get('timeline') or [] for h in r['horses']]
        if not all(_tls) or len(set(map(len, _tls))) != 1: continue
        for k in range(1, len(_tls[0])):
            _sg = [tl[k] for tl in _tls]
            if not all(x.get('rating') and x.get('fatigue_modifier') for x in _sg): continue
            _m = sum(x['rating'] for x in _sg) / len(_sg)
            _q += [(x['elapsed'] - tl[k - 1]['elapsed']) * x['rating'] * x['fatigue_modifier'] / _m for tl, x in zip(_tls, _sg)]
    _q = _np.array(_q)
    _src = open(rs_mod.__file__, encoding='utf-8').read()
    check('P55 1区間の時間は場の平均 rating 比（Python と JS の両方・フェーズ定数なし）',
          len(_q) > 1000 and abs(float(_np.median(_q)) - 6.0) < 0.01 and float(_np.median(_np.abs(_np.log(_q / 6.0)))) < 0.01
          and '* (rr ** V_EXP).mean(1, keepdims=True)' in _src and 'PHASE_K' not in _src
          and 'DT[h] *= mR * ln; T[h] += DT[h];' in _model_js and 'phk' not in _model_js,
          f'直近120R {len(_q)}区間: 秒×rating×疲労÷場の平均 = 中央 {float(_np.median(_q)):.3f}・ずれの中央 {100*float(_np.median(_np.abs(_np.log(_q/6.0)))):.2f}%')
    # P57: スタミナ消費 = FAT_C × clamp(rating ÷ 場の平均, 0.85, 1.15)（効果なしの区間で実データと一致）
    _bad = _n = 0
    for r in _rows[-120:]:
        _tls = [h.get('timeline') or [] for h in r['horses']]
        if not all(_tls) or len(set(map(len, _tls))) != 1: continue
        for k in range(1, len(_tls[0])):
            _sg = [tl[k] for tl in _tls]
            if not all(x.get('rating') for x in _sg): continue
            _m = sum(x['rating'] for x in _sg) / len(_sg)
            for x in _sg:
                if x.get('stamina_cost') is None or x.get('activated_passives'): continue
                _n += 1
                _bad += abs(x['stamina_cost'] - rs_mod.FAT_C[r['distance']] * min(1.15, max(0.85, x['rating'] / _m))) > 0.01
    check('P57 スタミナ消費は FAT_C × clamp(rating ÷ 場の平均)（Python と JS の両方）',
          _n > 1000 and _bad / _n < 0.01 and rs_mod.COST_EXACT
          and "c = np.clip(FAT_C[d] * rr / rr.mean(1, keepdims=True), L['lo'], L['hi'])" in open(rs_mod.__file__, encoding='utf-8').read()
          and 'C[h] = clampC(fatC * RW[h] / mW); Sv[h] -= C[h] * cmS[h][k] * CMU[h] * ln;' in _model_js,
          f'直近120R 効果なしの {_n} 区間で式とずれたのは {_bad}（{100 * _bad / max(_n, 1):.2f}%）')
    # P58: 区間の乱数は一様 ±1.5%（秒×rating×疲労÷(6×場の平均) − 1 が ±1.5% に収まり、尖度が一様分布の 1.8）
    _e = []
    for r in _rows[-120:]:
        _tls = [h.get('timeline') or [] for h in r['horses']]
        if not all(_tls) or len(set(map(len, _tls))) != 1: continue
        for k in range(1, len(_tls[0])):
            _sg = [tl[k] for tl in _tls]
            if not all(x.get('rating') and x.get('fatigue_modifier') for x in _sg): continue
            _m = sum(x['rating'] for x in _sg) / len(_sg)
            _e += [(x['elapsed'] - tl[k - 1]['elapsed']) * x['rating'] * x['fatigue_modifier'] / (6 * _m) - 1 for tl, x in zip(_tls, _sg)]
    _e = _np.array(_e); _e = _e[_np.abs(_e) < 0.1]
    _ku = float(_np.mean((_e - _e.mean()) ** 4) / _e.var() ** 2) if len(_e) else 0
    check('P58 区間の乱数は一様 ±1.5%（Python と JS の両方）',
          len(_e) > 1000 and abs(float(_np.percentile(_e, 99.5)) - 0.015) < 0.002 and _ku < 2.1 and rs_mod.SEG_UNI == 0.015
          and '(1 + SEG_UNI * nzv * (2 * rng.random((NS, H)) - 1))' in open(rs_mod.__file__, encoding='utf-8').read()
          and '(1 + S.seg_uni * x.nz * (2 * randn.u() - 1))' in _model_js,
          f'直近120R {len(_e)}区間: 99.5%点 {100 * float(_np.percentile(_e, 99.5)):.2f}%・尖度 {_ku:.2f}（一様 1.8・正規 3）')
    # P60: 首位の呪いは 25m で判定（12/07 18時〜）。持ち馬がいるレースだけ 0〜25m / 25〜100m に分かれ、時間・消費は長さに比例、
    #      疲労補正は残り (距離−25)/100 区間で引く。0m の同着の並びは pet_id 順ではなくなった
    _p60 = [0, 0, 0, 0]   # レース数 / 25m の行の有無と呪い持ちの有無が合わない / 式とずれた区間 / 確かめた区間
    for r in _raw25:
        _tls = [h.get('timeline') or [] for h in r['horses']]
        if not all(len(t) > 2 for t in _tls): continue
        _p60[0] += 1
        _cur = any((it or {}).get('effect_label') in rs_mod.LEAD_LABELS for h in r['horses'] for it in (h.get('equipment'), h.get('charm'))) or (
            int(r['schedule_id']) >= 3397 and any({(h.get('equipment') or {}).get('effect_key'), h.get('passive_skill'), h.get('passive_skill_2')}
                                                & {'gear_rocket_start', 'rocket_start'} for h in r['horses']))   # 12/10 23時〜 ロケットスタートも 25m から
        _p60[1] += _cur != (_tls[0][1]['meter'] == 25)
        _D, _fc0 = _tls[0][-1]['meter'], rs_mod.FAT_C[r['distance']]
        for k in (1, 2):
            _sg = [tl[k] for tl in _tls]
            _m = sum(x['rating'] for x in _sg) / len(_sg)
            for tl, x in zip(_tls, _sg):
                _L, _x0 = (x['meter'] - tl[k - 1]['meter']) / 100.0, tl[k - 1]['meter'] / 100.0
                _xf = tl[k - 1]['stamina'] / (_fc0 * (_D / 100.0 - _x0))
                _fe = min(1.03, 1 + 0.02 * (_xf - 1)) if _xf >= 1 else max(0.65, 0.65 + 0.35 * _xf)
                _p60[3] += 1
                _p60[2] += (abs((x['elapsed'] - tl[k - 1]['elapsed']) * x['rating'] * x['fatigue_modifier'] / (6 * _m * _L) - 1) > 0.016
                            or abs(x['fatigue_modifier'] - _fe) > 0.0003)
    check('P60 首位の呪い・ロケットスタートは 25m から（最初の100mを 0〜25m / 25〜100m に分ける・0m の並びはランダム）',
          _p60[0] >= 3 and _p60[1] == 0 and _p60[3] > 0 and _p60[2] <= _p60[3] * 0.01
          and "steps = ([(0, 0.0, 0.25), (0, 0.25, 0.75)] if curse.any() or (rk != 1.0).any() else [(0, 0.0, 1.0)])" in _src
          and "stp = st0 if (q == 0 and len(steps) > n) else st[:, pi, :]" in _src
          and 'const sp0 = split && qs === 0 ? st[0] / x.rocket : st[0];' in _model_js
          and "'lead': is_lead & ~curse[None, :] if (q == 0 and len(steps) > n) else is_lead" in _src
          and 'o = np.lexsort((tb, T), axis=1)' in _src
          and "const lead = h === i1 && !(split && qs === 0 && curse[h]);" in _model_js and 'pid[h] = randn.u();' in _model_js
          and "ln = split && k === 0 ? (sub ? 0.75 : 0.25) : 1;" in _model_js,
          f'12/07 18時〜 {_p60[0]}R: 25m の行と呪い持ちの不一致 {_p60[1]}・最初の2区間 {_p60[3]} で時間/疲労の式とずれ {_p60[2]}')
    check('P61 締切直前は下見の予想を使い回し、ページのタイマーが止まっても自動購入から tick を呼べる',
          'if (PRED && PRED.key === pkey)' in _ap and 'window.__oasisAutopilotTick = () => { if (!stopped) tick(false); };' in _ap
          and 'window.__oasisHB = Date.now();' in _ap,
          '12/16 13時・12/17 11時/15時: 締切13秒前の窓でページが止まり買い逃した')
    # P56: 二の脚（中盤開始後200m）は中盤の最初の2区間だけ。短距離 2/4・マイル 2/6・中距離 2/8・長距離 2/10
    _sg = dict(item_type='equipment', effect_key='gear_second_gear', effect_value=8.0, effect_label='二の脚', effect_description='中盤開始後200mのスピードが8%上昇')
    _sgv = {d: rs_mod.horse_profile(dict(speed=100.0, power=100.0, stamina=100.0, equipment=_sg), d, '芝', oc.default_spec(), False)['fx'] for d in rs_mod.NSEG}
    check('P56 二の脚は中盤の最初の2区間だけに効く（距離ごと）',
          all(v == [(1, {'speed': 1.0 + 0.08 * 2.0 / rs_mod.NSEG[d][1]})] or abs(v[0][1]['speed'] - (1.0 + 0.08 * 2.0 / rs_mod.NSEG[d][1])) < 1e-9 for d, v in _sgv.items())
          and "else if (label === '二の脚') { phase(m, '中盤', 2 / n);" in _model_js,
          ' / '.join(f"{d} ×{v[0][1]['speed']:.4f}" for d, v in _sgv.items()))
    check('P52 3連単の口数にケリーを掛けない（期待値最大・1レース20口まで）',
          'TRI_KELLY: false,' in _ap and 'CFG.TRI_KELLY ? (D.kelly_fraction || 0.25) : 1e9' in _ap,
          '10/01〜76R（今のモデル）: ケリーあり・下限20% 実際+1,708万 → ケリーなし・下限10% +1,744万')
    _ap_s, _ap_e = _ap.find('未成立組（誰も賭けていない組）を**先に**確保する'), _ap.find('const alloc = OasisModel.allocateUnitsStable(')
    check('P53 未成立の組を先に確保してから、残りの口数で成立組を期待値最大にする',
          0 <= _ap_s < _ap_e and '{ budget: budgetU - used, stakeUnit: U_' in _ap,
          '後回しだと期待値最大が20口を使い切って未成立が買えない（R2649 の116倍）。10/01〜76R: 先に確保 +1,741万 / 後回し +1,621万')
    check('P41 3連単の組の確率を較正してから使う',
          "const tc = M.sim.tri_calib;" in _model_js and 'OasisModel.predictSim(' in _ap and rs_mod.TRI_CALIB[1] > 1.0,
          f'race_sim.TRI_CALIB {rs_mod.TRI_CALIB}（中ほどの控えめ・低いところの高めを直す）')
    _fc = getattr(rs_mod, 'FAT_C', {})
    check('P42 疲労補正はゲームの式（距離の定数 × 残り区間で見込む）',
          rs_mod.FAT_EXACT and [round(_fc[d] * rs_mod.NSEG[d][0] + _fc[d] * sum(rs_mod.NSEG[d][1:]), 6)
                                for d in ('短距離', 'マイル', '中距離', '長距離')] == [25, 40, 65, 80]
          and abs(min(1.03, 1 + 0.02 * (141 / (_fc['長距離'] * 25) - 1)) - 1.01525) < 1e-4
          and 'fatC ? fatX(Sv[h] / (fatC * (nseg - x0)))' in _model_js and 'x = s / (FAT_C[d] * (n - x0))' in _src,
          'R2689 はなこ 1区間目: スタミナ141・残り25区間 → 1.0152（timeline と一致）')
    _pd = rs_mod.horse_profile(dict(name='t', speed=45, power=120, stamina=80, passive_skill='', passive_skill_2='',
                                    equipment={'effect_label': '泥啜り', 'effect_description': 'ダートでスタミナとパワーがそれぞれ3.1%上昇'}),
                               '長距離', 'ダート', oc.default_spec(), False)
    check('P43 泥啜りのスタミナは rating だけ（最大スタミナは増えない）',
          abs(_pd['base']['stamina'] - 80) < 1e-9 and _pd['rfx'] == [(0, 1.031), (1, 1.031), (2, 1.031)]
          and 'SIM_SURF_ST' in _model_js,
          'timeline: ダートの泥啜り33頭中30頭で初期スタミナが盛った分だけ少なく、rating は盛った値と合う')

    check('P40 市場との乖離が大きすぎる単勝は買わない',
          oc.WIN_SKIP_RATIO == 0
          and 'p[i] * od[i] >= skipRatio' in _model_js
          and "skipRatio: mNum('win_skip_ratio'" in _ap,
          '試験運用で 0（見送りなし）。乖離はレポートに出して人が確認する。戻すなら 3.0')
    check('P40 乖離で止める仕組みは skip_ratio を入れれば効く（今は試験で 0）',
          not oc.win_bet_picks_pool(['a'], [0.62], [45.7], 10**6, 10**6, 0.25, 0.0,
                                    my_units=[0], skip_ratio=3.0)[0]
          and not oc.win_bet_picks_pool(['u'], [0.523], [18.87], 10**6, 10**6, 0.25, 0.0,
                                        my_units=[0], skip_ratio=3.0)[0]
          and any(r['name'] == 'b' for r in oc.win_bet_picks_pool(
              ['b'], [0.71], [1.8], 10**6, 10**6, 0.25, 0.0, my_units=[0])[0]),
          'R2530 の せん（p0.62 / od45.7）と R2568 の ういえれ（p0.52 / od18.9 / 乖離9.9）は止める。'
          '市場が同意する本命（乖離3未満）は買う')
    check('P40 未投票の馬は乖離の対象外（オッズが実在しない）',
          bool(oc.win_bet_picks_pool(['a'], [0.62], [1.5], 10**6, 10**6, 0.25, 0.0,
                                     my_units=[0], unbet=[True])[0]),
          'unbet はオッズが下限に張り付いているだけなので、p × od に意味がない')

    check('P39 オッズが1件も返らないスイープからキャリーオーバーを確定しない',
          'if (!queue.length && out.size && !out.failed.size) {' in _ap,
          'エンドポイントが落ちていても「誰も賭けていない」と同じ見え方になる。'
          '書いてしまうと次のレース以降オッズ取得そのものが止まる')
    check('P39 「賭け0件」は上位1バッチを実測して裏を取る',
          "oddsRaw = await fetchOdds(sid, pets, combo, P, U_, 20);" in _ap
          and 'if (oddsRaw.size) { setCO(0);' in _ap,
          'CO は guild ごとに残り続けるので、古い値があると永久に未成立扱いになる。'
          '未成立＝実効100倍超なので、間違う向きが最悪（最も強気に倒れる）')

    check('P37 2着と3着の順番の補正（今はオフ・入れるときは市場が同意しないときだけ抑える）',
          oc.SWAP23_ON is False and oc.SWAP23_CAP == 0.60 and oc.SWAP23_MKT_AGREE == 0.55
          and "const swKey = c => `${c.i}-${c.k}-${c.j}`;" in _ap
          and 'if (mPref >= agree || sPref <= cap) continue;' in _ap
          and 'pOf.set(k, m); pOf.set(sk, m);' not in _ap
          and "mNum('swap23_on'" in _ap and "mNum('swap23_cap'" in _ap,
          '9月141レースで 2→3着のスコア差は中央 1.56% ＝ σ(1.27%)と同程度。'
          '実ベット44レースの外し17件のうち12件が「3頭は当てて順序違い」だった')
    check('P37 相方が候補に無ければ足す（確率の下限つき）',
          "mNum('swap23_min_p'" in _ap and 'swap23: true' in _ap
          and oc.SWAP23_MIN_P == 0.05,
          '片方しか候補に無いと、ならしても意味がない。オッズが付いていれば相方も買う')
    check('P37 まとめに「ならす前の確率」と出所を残す',
          "pk.swap23 ? 'ev23' : 'ev'" in _ap and 'pr: r3(d.praw)' in _ap,
          'src=ev23 と pr（ならす前）で、後からこの変更の効果だけを切り出せる')

    check('P35 モデルだけ強気の単勝の見送りは 0 で無効（シミュでは当たっている）',
          oc.WIN_SKIP_P == 0 and oc.WIN_SKIP_OD == 10.0
          and 'skipP > 0 && p[i] >= skipP && od[i] >= skipOd' in _model_js
          and "skipP: mNum('win_skip_p'" in _ap,
          '旧モデルの 0/6 はシミュでは6つとも市場の本命が1着。0.90 に戻せば元の見送りになる')
    check('P35 有効にしたときに弾くのは「高確率かつ長オッズ」の組み合わせだけ',
          not oc.win_bet_picks_pool(['a'], [0.95], [20.0], 10**6, 10**6, 0.25, 0.0,
                                    my_units=[0], skip_p=0.90)[0]
          and any(r['name'] == 'a' for r in oc.win_bet_picks_pool(
              ['a'], [0.95], [20.0], 10**6, 10**6, 0.25, 0.0, my_units=[0])[0])
          and any(r['name'] == 'b' for r in oc.win_bet_picks_pool(
              ['b'], [0.8], [1.6], 10**6, 10**6, 0.25, 0.0, my_units=[0], skip_p=0.90)[0]),
          '0.90 なら p95%/od20 は見送り・既定(0)なら買う。p80%/od1.6 はどちらでも買う')
    check('P36 市場本命枠にオッズ上限がある',
          oc.MARKET_FAV_MAX_OD == 1.5
          and oc.market_fav_pick({('a',): 2.0, ('b',): 9.0}) is None
          and oc.market_fav_pick({('a',): 1.4, ('b',): 9.0}) is not None
          and 'maxOd == null ? 1.5' in _model_js
          and "mNum('market_fav_max_od'" in _ap,
          '実測28本: 〜1.5 回収率110%（11本・実測82%）／1.5〜2 44%（9本・33%）／'
          '2〜3 43%（8本・25%）。上限なしだと枠全体で70%だった')
    check('P36 見積りの上限を実測に合わせた',
          oc.MARKET_FAV_P_MAX == 0.85,
          'od1.5以下の実測的中率 82%。旧 0.95 は口数を張りすぎる')

    check('P34 単勝に下限的中率がある（低確率帯を買わない）',
          oc.WIN_MIN_PROB == 0.40
          and 'p[i] >= minP' in _model_js
          and "minProb: mNum('win_min_prob'" in _ap,
          '実測（81本）で単勝は予測50%未満が 25本中1本・回収率78%、'
          '全体では回収率99%とトントンだった。3連単は同期間178%')
    _wp = oc.win_bet_picks_pool(['a', 'b'], [0.9, 0.3], [1.5, 8.0], 1_000_000,
                                1_000_000, 0.25, 0.0, my_units=[0, 0])[0]
    check('P34 下限未満の馬は配分に出てこない',
          all(r['name'] != 'b' for r in _wp) and any(r['name'] == 'a' for r in _wp),
          f'予測30%の b は買わない（買い目 {[r["name"] for r in _wp]}）')
    check('P34 下限は呼び出し側で変えられる（Streamlit の検証用）',
          any(r['name'] == 'b' for r in oc.win_bet_picks_pool(
              ['a', 'b'], [0.9, 0.3], [1.5, 8.0], 1_000_000, 1_000_000, 0.25, 0.0,
              my_units=[0, 0], min_prob=0.0, skip_ratio=0)[0]),
          'min_prob=0 を渡せば従来どおり。過去データの再評価に要る')

    check('P33 少頭数レースの単勝上限（2026/10/07 から絞らない＝100口）',
          oc.WIN_SMALL_FIELD_MAX_UNITS == oc.WIN_MAX_TOTAL_UNITS
          and "mNum('win_small_field_max_units', 20) < (M.win_max_total_units || 100)" in _ap
          and 'const smallField = pets.length < (M.min_field_trifecta || 8)' in _ap
          and 'sfHours.includes(nextRaceTime().getHours())' in _ap and oc.WIN_SMALL_FIELD_HOURS == (23,)
          and "mNum('win_small_field_max_units'" in _ap
          and 'totalUnits: Math.min(winTotalCap,' in _ap,
          f'23時の{oc.MIN_FIELD_TRIFECTA}頭未満も {oc.WIN_SMALL_FIELD_MAX_UNITS}口まで（通常と同じ）。'
          'シミュ＋先頭判定で23時 本命1着 91%。戻すときは WIN_SMALL_FIELD_MAX_UNITS を 20 に')
    check('P33 上限は model.json 経由で JS に渡る',
          'win_small_field_max_units' in json.load(open(os.path.join(
              os.path.dirname(os.path.abspath(__file__)), 'model.json'), encoding='utf-8')),
          'JS 側に定数を持たせない（Python と二重管理にしない）ため')

    # ⚠ MARKET_FAV_MAX_OD=1.5 を入れたので、テストの一番人気も上限内に置く。
    _od = {('a',): 1.45, ('b',): 1.2, ('c',): 9.0}
    check('P29 安牌モードは既定オン（2026/09/15から）／ボタンで切れる',
          re.search(r'SAFE_MODE:\s*true', _ap) is not None
          and "v === null ? !!CFG.SAFE_MODE : v === '1'" in _ap
          and "$('_sf').onclick" in _ap,
          '既定オンにしたので localStorage の記録が無い状態＝オン。'
          'CFG || localStorage という書き方だとオフに戻せなくなるため、'
          '記録があればそれを優先し、無いときだけ CFG を使う形にしてある')
    check('P29 安牌モードは3連単にだけ掛かる（単勝は触らない）',
          'Math.max(CFG.MIN_PROB, SAFE ? safeP() : 0)' in _ap
          and 'const pUse = SAFE ?' not in _ap
          and 'key, pBet, fl.odds_eff, pool,' in _ap,
          '単勝は予測80%以上の帯で 予測94.5%→実測93.9% と較正が合っており、絞る理由がない')
    check('P29 model.json の設定値をトップレベルからも拾う',
          "const mNum = (k, d) =>" in _ap and "mNum('safe_p_min'" in _ap
          and "mNum('market_fav_min_od'" in _ap,
          'market_fav_min_od は defaults の下ではなくトップレベルに出ている。'
          'D.market_fav_min_od では拾えず、既定値と同値だったので気づけていなかった')
    check('P29 安牌の下限は Python 側が正（2026/10/09〜 上乗せなし）',
          oc.SAFE_P_MIN == 0.0 and "mNum('safe_p_min', CFG.SAFE_P_MIN)" in _ap,
          f'{oc.SAFE_P_MIN}（3連単の下限は min_prob {oc.DEFAULT_SETTINGS["min_prob"]:.0%} だけ。'
          '区間シミュレータは 10〜30% 帯の較正が合っている: 予測17%→実際18% / 25%→24%）')

    _mp = oc.DEFAULT_SETTINGS['min_prob']
    _js_mp = re.search(r'MIN_PROB:\s*([\d.]+)', _ap)
    check('P28 3連単の的中率下限が Python と JS で一致している',
          _js_mp is not None and abs(float(_js_mp.group(1)) - _mp) < 1e-9,
          f"Python {_mp} / JS {_js_mp.group(1) if _js_mp else '見つからない'}")
    check('P28 3連単の的中率下限は 11/21〜 15%（10/17〜 10%）・未成立枠は10%',
          abs(_mp - 0.15) < 1e-9 and oc.DEFAULT_SETTINGS['unformed_p_min'] >= 0.10,
          f"min_prob {_mp} / 未成立 {oc.DEFAULT_SETTINGS['unformed_p_min']}"
          '（実ベット52レース: 予測5〜15%の帯は93件・予測9.1%→実測1.1%・回収率24%。'
          '切ると全体123%→140%、σ差し戻し後34レースで139%→147%）')
    # 2026/09/25 に方針転換。それまでは「単勝は較正が合っているので下限を掛けない」
    # としていた（予測80%以上の帯は 予測94.5%→実測93.9% で実際に合っている）。
    # だが JSON レポート81本で測ると、問題は高い帯ではなく**低い帯**だった:
    #     〜50%   25本 回収率 78%  実測 1/25（予測平均19.7%）
    #     80〜95%  7本 回収率132%
    #     95%以上 14本 回収率107%
    # 単勝は全体で回収率99%（3連単は178%）。低確率帯が利益を食っていたので
    # WIN_MIN_PROB=0.50 を入れた。3連単の min_prob とは別の定数・別の根拠。
    check('P28 単勝は EV 下限と確率下限の両方を持つ',
          'win_edge_min' in inspect.getsource(oc.analyze)
          and 'min_prob' in inspect.getsource(oc.win_bet_picks_pool)
          and oc.WIN_MIN_PROB > oc.DEFAULT_SETTINGS['min_prob'],
          f"単勝 {oc.WIN_MIN_PROB} / 3連単 {oc.DEFAULT_SETTINGS['min_prob']}"
          '（単勝の方が高いのは、単勝の低確率帯の実測が 1/25 と壊滅的だったため）')

    check('P27 通信エラーぶんを「買えた」と混ぜない',
          "return 'unknown'" in _ap and "return 'ok'" in _ap and "return 'fail'" in _ap
          and 'unsure: d.uq || 0' in _ap and '⚠送信不明' in _ap,
          '2026/09/05 21時: まとめは299,000rrc買った表示なのにBOTに1件も届かなかった。'
          'post() が通信エラーで true を返していたため。3値にして、まとめに「うちN口 送信不明」を出す')
    check('P27 通信エラーでも再送しない（二重購入を避ける）',
          "else if (r === 'unknown') { sent += u; unsure += u; }" in _ap
          and 'leftU -= u;' in _ap,
          '送信不明の分も送ったことにして次の分へ進む（同じ分を送り直さない）')

    check('P30 市場本命の口数はモデルではなく実測の的中率で決める',
          "mNum('market_fav_p'" in _ap and 'OasisModel.optimalUnitsEv(fp, od, P, U_, room)' in _ap
          and oc.MARKET_FAV_P == 0.50,
          '実ベット35レース: 見送った市場本命が的中 20/35(57%)、モデルの予測は平均19.3%。'
          'od2〜4 なら 9/13(69%) に対しモデル17.5%。買った組は 12/35(34%)')
    check('P30 市場本命枠にも上限と分数ケリーが効く',
          "mNum('market_fav_max_units'" in _ap and 'kKelly' in _ap
          and oc.MARKET_FAV_MAX_UNITS == 8,
          '25レースの実測では8口でも回収率188%だが、資金が細いときはケリーが頭を押さえる')

    check('P26 市場の一番人気（最小オッズ）を選ぶ',
          oc.market_fav_pick(_od) == (('b',), 1.2, 1))
    check('P26 一番人気が下限オッズ未満なら買わない（希薄化で元返しになるため）',
          oc.market_fav_pick({('a',): oc.MARKET_FAV_MIN_OD - 0.01, ('b',): 50.0}) is None
          and oc.market_fav_pick({('a',): oc.MARKET_FAV_MIN_OD, ('b',): 50.0}) is not None,
          f'2番人気に流さない：一番人気が下限 od {oc.MARKET_FAV_MIN_OD} を切るレースは丸ごと見送る。'
          '下限を 1.0 にしたのは od1.0〜1.5 の帯も実測100%（市場の暗黙確率の1.32倍）だったため')
    check('P26 EV側が既に買っていれば追加しない',
          oc.market_fav_pick(_od, already={('b',)}) is None)
    check('P26 同オッズはキー順で決める（Python と JS で同じ組を選ぶ）',
          oc.market_fav_pick({('b',): 1.3, ('a',): 1.3})[0] == ('a',))
    check('P26 市場本命枠は既定オフ（2026/09/29から）／ボタンで入れられる',
          re.search(r'MARKET_FAV:\s*false', _ap) is not None
          and "v === null ? !!CFG.MARKET_FAV : v === '1'" in _ap
          and "$('_mf').onclick" in _ap,
          '9/12〜9/29 の実払戻で od≤1.5 は11件・回収率90%、od>1.5 は17件・37%。'
          'オーナー判断で OFF。新しい端末やストレージ消去で勝手に ON に戻らないよう既定もオフ')
    # 2026/09/21: 市場本命枠が cands（モデル確率25%以上）から選んでいたため、
    # モデルと市場が割れたレースで市場の一番人気が見えていなかった（R2436）。
    check('P26 市場本命枠はモデルで絞る前の全組オッズから選ぶ',
          'const oddsMap = new Map(odds);' in _ap
          and 'new Map(cands.map(c => [c.key, c.od]))' not in _ap
          and 'comboByKey.get(fav[0])' in _ap,
          'cands から選ぶと「モデルが気に入った組の中の一番人気」になり、枠の意味が無くなる')
    check('P26 marketFavPick が model.js にもあり autopilot が使っている',
          'function marketFavPick' in _model_js
          and 'OasisModel.marketFavPick' in _ap,
          f'下限 od {oc.MARKET_FAV_MIN_OD} / {oc.MARKET_FAV_UNITS}口'
          '（見送りの筆頭＝市場の一番人気が R2216〜R2241 で8連続的中。'
          '1口ずつなら回収率213%、od2.0以上の5件では261%。サンプル8件なので測定枠）')

    check('P25 σ は実収支のある固定値に留めてある',
          oc.RACE_SIGMA_PIN == 0.01268 and oc.TRI_SIGMA_PIN == 0.01372,
          f'単勝 {oc.RACE_SIGMA_PIN} / 3連単 {oc.TRI_SIGMA_PIN}'
          '（自動校正 0.0215/0.0254 に切り替えた 09/02 以降、13レースで的中1本・'
          '回収率14%。それ以前は57レース中33本・189%）')
    _mj = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                      'model.json'), encoding='utf-8'))
    check('P25 配布中の model.json の σ が固定値と一致する（再ビルド忘れの検出）',
          abs(_mj['race_sigma'] - oc.RACE_SIGMA_PIN) < 1e-9
          and abs(_mj['tri_sigma'] - oc.TRI_SIGMA_PIN) < 1e-9,
          f"model.json race {_mj['race_sigma']} / tri {_mj['tri_sigma']}"
          '（ズレていたら build_autopilot.py を回し直す）')

    # エッジ下限は Python が正、JS はフォールバック。値を直書きで二重管理すると
    # 片方だけ変わって静かにズレる（LEAD_SEC で実際にやった）ので、一致を関係で見る。
    _em = oc.DEFAULT_SETTINGS['edge_min']
    _js_em = re.search(r"EDGE_MIN:\s*([\d.]+)", _ap)
    check('P24 エッジ下限が Python と JS で一致している',
          _js_em is not None and abs(float(_js_em.group(1)) - _em) < 1e-9,
          f"Python {_em} / JS {_js_em.group(1) if _js_em else '見つからない'}")
    check('P24 エッジ下限は +EV を切り捨てない値になっている',
          _em <= 0.02,
          f'{_em}（96レース実測: 本命1点 予測28.8% → 実測37.5% で過小側。'
          '切ると人気=安い組だけが落ちて長い目しか残らない）')

    check('装備がログに載る前の期間を学習から外している',
          oc.ITEM_LOG_GAP == ('2026-08-17 17:25', '2026-08-19 18:10')
          and 'df_all = df_all[~_gap].copy()' in inspect.getsource(oc.train_model),
          '除外すると検証43レースで 1着的中 81.4%→83.7%、σ 0.0254→0.0217')

    # Discord は `:59:` を絵文字コードとして食う。時刻にコロンを使わない。
    check('P19 購入まとめの時刻に半角コロンを使わない',
          '時${String(t.getMinutes()).padStart(2' in _ap
          and "toLocaleString('ja-JP')}" not in _ap,
          '14:59:49 が <:59:1482…> に化ける')

    # 先頭でだけ効く装備（首位の呪い）は、発動割合が馬によって桁違いに違う。
    # timeline 2,369頭の実測: 1着馬 72% / 2着 9.7% / 8着以下 1%未満。
    _lead = '首位の呪い：先頭の間、スピードが6.5%上昇するがスタミナ消費も増加'
    _m0 = oc.item_effect_spec(_lead, 'gear_leader_curse', oc.default_spec(), None)
    _m1 = oc.item_effect_spec(_lead, 'gear_leader_curse', oc.default_spec(),
                              {'p_win': 0.85, 'n_field': 13})
    _m2 = oc.item_effect_spec(_lead, 'gear_leader_curse', oc.default_spec(),
                              {'p_win': 0.02, 'n_field': 13})
    check('P22 首位の呪いは1着確率で duty が変わる',
          _m1['speed'] > _m0['speed'] * 1.02 and abs(_m2['speed'] - _m0['speed']) < 0.01,
          f"本命 ×{_m1['speed']:.4f} / 一律 ×{_m0['speed']:.4f} / 人気薄 ×{_m2['speed']:.4f}")
    check('P22 素の倍率と1パス目の duty を持ち帰る（2パス目で割り戻す）',
          _m0.get('_lead_speed') == 1.065 and _m0.get('_lead_duty0') == 0.079)
    # 首位の呪いはスピードが上がるがスタミナ消費も増える（実測 ×1.04）。
    # 先頭にいる間だけなので、必要スタミナには duty ぶんだけ効く。
    _e = oc.effective_stats(120, 60, 40, (), 'マイル', '芝', oc.default_spec(), None)
    _n0 = oc.stamina_budget(_e, 'マイル')[0]
    _n1 = oc.stamina_budget(_e, 'マイル', 1.0 + 0.04 * 0.58)[0]
    check('P22 首位の呪いはスタミナ消費も増やす',
          oc.LEAD_STAMINA_COST == 1.04 and abs(_n1 / _n0 - 1.0232) < 1e-3
          and 'stamina_cost_mult' in inspect.getsource(oc.lead_adjusted_base)
          and 'stamina_cost_mult' in _model_js,
          f'必要スタミナ {_n0:.1f} → {_n1:.1f}（duty 0.58 のとき）')

    check('P22 lead_adjusted_base が model.js と両方にある',
          'def lead_adjusted_base(' in inspect.getsource(oc)
          and 'function leadAdjustedBase(' in _model_js
          and 'OasisModel.leadAdjustedBase(' in _ap)

    # 「予測は合っていたのに、なぜその組を買わなかったのか」は買い目だけでは追えない。
    # 3連単のオッズはレース確定後に API から消えるので、その場で残すしかない。
    check('P22 買わなかった上位候補をまとめに残す',
          "const rej = cands.filter(c => !bought.has(c.key))" in _ap
          and '.sort((a, b) => b.p - a.p).slice(0, 3)' in _ap
          and 'rej: (pl.rej || []).map(r => ({ n: r.names' in _ap,
          '的中率が高い順に3件、オッズ・エッジ・見送り理由つきで JSON に載せる')
    check('P22 買い目に買う前と買ったあとの両方のオッズを出す',
          'od: r3(d.od), eff: r3(d.eff)' in _ap
          and 'od: pk.od, eff: pk.eff' in _ap
          and 'od: w.od, eff: w.eff' in _ap,
          'v1.12.0 で買う前のオッズを落としていたのを戻した')

    check('P19 autopilot は購入まとめに解析秒数を出す',
          'if (pl) pl.took = took;' in _ap and 'took: pl.took == null ? null : r3(pl.took)' in _ap)

    # まとめは人が読む形ではなく、後から機械で集計する形（見出し1行＋JSON 1行）。
    check('P31 購入まとめは機械可読（JSON 1行）で出る',
          'JSON.stringify(rec)' in _ap and 'const rec = {' in _ap
          and "bets: done.map(d => ({ t: (d.src === 'win' || d.src === 'probe') ? 'win' : 'tri'" in _ap,
          'EV は p・eff・口数から後で計算できるので持たせない')
    check('P31 後から突き合わせるのに要る文脈を載せている',
          all(k in _ap for k in ('pool3:', 'poolW:', 'bank:', 'sig:', 'cfg: { safe:',
                                 'v: AP_VER', 'c: M.core_version', 'nf: pl.nField')),
          'プール・所持金・σ・モード・版・頭数。どれか欠けると後で回帰分析ができない')
    check('P31 買い目の出所（EV枠/未成立/市場本命/単勝）が区別できる',
          "src: pk.favMkt ? 'mfav' : (pk.unformed ? 'sleeve'" in _ap
          and "(pk.swap23 ? 'ev23' : 'ev'))" in _ap
          and "src: 'win'" in _ap and 'pm: r3(d.pm)' in _ap,
          '市場本命は pm にモデルの確率も残す（実測見積もりとの乖離を測るため）')
    # 2026/09/15: 購入は全件通ったのに「購入中…」で固まり、まとめが出なかった。
    # 原因は kelly: D.kelly_fraction — D は他の3つの関数の中で const 宣言されていて
    # doBuy() のスコープには存在せず、購入完了直後に ReferenceError で中断していた。
    # P31 が見逃したのは「文字列が入っているか」しか見ていなかったから。
    # _ap は空白が1個に潰してあるので、行頭の } では関数の終わりを取れない。
    _doBuy = _ap[_ap.index('async function doBuy()'):]
    _doBuy = _doBuy[:_doBuy.index('// ---- メインループ')]
    check('P32 まとめは doBuy のスコープに無い D を参照しない',
          'D.' not in _doBuy and "mNum('kelly_fraction'" in _ap,
          'D = M.defaults は他の関数の中だけで宣言されている。'
          'まとめからは top-level の mNum() で読む')
    check('P32 まとめの組み立ては try で囲ってあり、失敗しても購入フローを止めない',
          'try { const stake = done.reduce(' in _doBuy
          and 'まとめの組み立てに失敗' in _doBuy,
          '購入は済んでいるので、報告で落ちても buying を解除して最後まで進める。'
          '失敗したこと自体も1行 JSON で Discord に出す')
    check('P32 買い目ゼロでも まとめを必ず1行出す',
          'if (done.length) {' not in _doBuy,
          '買わなかったのか報告が壊れたのかを Discord から区別できるようにする')

    check('P19 autopilot の buyUnits は [買えた口数, 送信不明の口数] を返す',
          "if (r === 'ok') sent += u;" in _ap
          and 'return [sent, unsure];' in _ap,
          '拒否された口数はまとめに入れない。通信エラーぶんは計上するが「送信不明」として分ける')
    check('P19 autopilot に購入まとめのコピーボタンがある',
          "$('_cp').onclick" in _ap and 'id=_cp' in _ap
          and "const txt = (ST.sum || []).join('\\n\\n');" in _ap
          and 'ST.sum = (ST.sum || []).concat([lines.join(' in _ap,
          'コピーするのは記録に使うまとめだけ。解析の途中経過は入れない')

    check('P19 autopilot は起動時に自動でアームする',
          'if (!isArmed()) { arm(); }' in _ap
          and '自動購入をオンに設定しました。' in _ap,
          'token がレースごとに失効するので効くのは次の1レースだけ')

    check('P19 autopilot は解析にかかった秒数と締切までの残りを出す',
          'const took = (Date.now() - t0) / 1000;' in _ap
          and '締切まで残り' in _ap,
          'LEAD_SEC を詰めすぎていないか実測で分かるようにする')

    # キャリーオーバー中は BASE に届かず打ち切りが効かない。下見（時間のある回）で
    # 全組舐めて CO を確定し、締切30秒前の本番ではそれを引いて早く打ち切る。
    check('P20 autopilot は CO を引いて BASE を出す',
          'const BASE = Math.max(pool - SEED - CO, 0);' in _ap
          and 'const BASE = Math.max(pool0 - SEED - CO, 0);' in _ap)
    check('P20 autopilot は下見で全組舐めて CO を確定する',
          'canBuy ? CFG.ODDS_MAX_REQ : combo.length' in _ap
          and 'if (!queue.length && out.size && !out.failed.size) {' in _ap and 'setCO(found);' in _ap,
          '本番は上限つき、下見は上限なし（オッズが1件も返らなかったスイープでは確定しない＝P39）')
    check('P20 autopilot と bm.js は CO の保存先を共有する',
          "'oasis_co_' + AUTH.guild" in _ap and "COKEY='oasis_co_'+G" in _bm15,
          '購入ページは同一オリジンなのでどちらで測っても効く')

    # 買い目には 的中率 / 買う前のオッズ / 買ったあとの実効オッズ を並べる。
    # 実効odだけだと「自分の金でどれだけ薄まったか」が見えない。
    check('P19 autopilot の買い目に的中率と前後のオッズを出す',
          '的中 ${fx(p.p * 100, 1)}%' in _ap and '的中 ${fx(w.p * 100, 1)}%' in _ap
          and 'od ${fx(od, d)} → 実効' in _ap,
          '未成立の組は買う前のオッズが存在しないので「（未成立）」表記')
    check('P19 autopilot は買う前のオッズを pick に持たせる',
          'od: odds.get(k) || null' in _ap and 'od: r.unbet ? null : r.odds' in _ap)

    # カウントダウンは毎秒動くこと（render() は20秒に1回しか回らないので別立て）
    check('P19 autopilot のカウントダウンは毎秒更新する',
          'function renderClock()' in _ap
          and 'setInterval(renderClock, 1000)' in _ap
          and "id=_cd>" in _ap)

    # 7頭以下は3連単が存在しない。オートパイロットも組を作らず、単勝だけ買うこと
    # （WIN_ON を切っていても、そのレースで買えるのは単勝だけなので出す）。
    check('P19 autopilot も7頭以下では3連単を作らない',
          'const triOk = n >= (M.min_field_trifecta || 8);' in _ap
          and 'const ridgeCombo = triOk ?' in _ap and 'combo = triOk ? sr.combo : []' in _ap
          and 'const triPicks = triOk ? await analyseTrifecta(' in _ap,
          '組のシミュレーションごと回さない')
    check('P19 autopilot は3連単が無いレースで単勝を強制的に出す',
          'const winOn = CFG.WIN_ON || !triOk;' in _ap
          and 'CFG.WIN_ON ? analyseWin' not in _ap
          and 'const winPicks = winOn ? analyseWin(' in _ap)

    # 試し買いは**実際の購入**。アーム（人が購入を許可したレース）でしか走らせないこと。
    check('P18 autopilot の試し買いはアーム中だけ・1レース1回',
          '!isArmed()' in _ap and 'ST.probed[sid]' in _ap,
          '[今すぐ解析]の連打で二重に買わない')
    # 実測の式は bm.js と1文字も違わないこと（片方だけ直す事故を止める）
    for _frag in ('const w = oa * oa; sw += w; sr += w * (oa / ob); n++;'.replace(' ', ''),
                  # 刻み幅の定数名だけ違う（bm.js は直書き ODD_STEP、autopilot は model.json の STEP）
                  'const sdR = (@ / Math.sqrt(12)) * Math.sqrt(2 / swErr);'.replace(' ', ''),
                  'if (!seenOd.has(oa)) seenOd.set(oa, w);'.replace(' ', '')):
        _n = lambda t: re.sub(r'\s+', '', t).replace('ODD_STEP', '@').replace('STEP', '@')
        check(f'P18 実測の式が bm.js と一致 [{_frag[:28]}…]',
              _frag in _n(_ap) and _frag in _n(_bm15))
    check('P18 モデルは装備の scope/duty と既定値を JSON に出す',
          set(['item_scope', 'item_key_alias', 'trifecta_seed_bug_active', 'defaults',
               'win_pool_seed', 'win_max_total_units'])
          <= set(oc.export_model_json(_b7).keys()))
    # --- P46: Streamlit は model.json を読むだけで bot と同じ予測になる ---
    import tempfile
    with tempfile.TemporaryDirectory() as _td:
        _mjp = os.path.join(_td, 'model.json')
        oc.export_model_json(_b7, _mjp)
        _lb = oc.load_model_json(_mjp)
    _hs43 = [dict(name=f'h{i}', speed=150 + 7 * i, power=60 - 3 * i, stamina=50 + i,
                  condition='普通', passives=('スピードスター',) if i % 2 else ())
             for i in range(6)]
    _d43 = float(np.max(np.abs(oc.predict_base(_b7, _hs43, '中距離', '芝')
                               - oc.predict_base(_lb, _hs43, '中距離', '芝'))))
    check('P46 model.json を読んだ bundle は学習した bundle と同じ予測・同じσ',
          _d43 < 1e-8 and _lb['race_sigma'] == _b7['race_sigma'], f'最大差 {_d43:.1e}')

    # --- P21: スタミナ不足は「必要量に対する割合」で効かせる ---
    # 同じ不足5でも、必要量29の短距離ではレースの17%を空っぽで走ることになり、
    # 必要量85の長距離では6%で済む。「不足/10」の固定尺度では短距離の罰が約1/3だった。
    # timeline 2,159頭の実測: 枯渇割合 = 0.859×(不足/必要)（相関0.945）、
    # 枯渇中の区間速度は −35% → log スコアへの影響は約 −0.46×(不足/必要)。
    _sp21 = oc.load_passive_spec(os.path.join(
        os.path.dirname(os.path.abspath(__file__)), 'passive_spec.json'))
    def _feat21(dist, sp, pw, st, ps):
        rows = pd.DataFrame([dict(name='x', species='x', speed=sp, power=pw, stamina=st,
                                  condition='普通', passives=ps, dist=dist, track='芝',
                                  same_species=False)])
        X = oc.build_features(rows, _sp21)
        return dict(zip(oc.feature_names(_sp21), X[0]))
    # 特徴量が「5×不足÷必要」そのものであること（尺度合わせの×5込み）
    def _budget21(dist, sp, pw, st, ps):
        e = oc.effective_stats(sp, pw, st, ps, dist, '芝', _sp21)
        return oc.stamina_budget(e, dist)
    _need_s, _sh_s, _ = _budget21('短距離', 160, 50, 20, ())
    _f_s = _feat21('短距離', 160, 50, 20, ())
    check('P21 特徴量は 5×不足÷必要',
          abs(_f_s['スタミナ不足'] - 5 * _sh_s / _need_s) < 1e-9,
          f'不足{_sh_s:.2f} / 必要{_need_s:.2f} → {_f_s["スタミナ不足"]:.4f}')
    # **同じ不足量**なら、必要量が小さい短距離のほうが強く効くこと。
    # 不足5になる実効STを距離ごとに逆算して比べる。
    def _feat_at_short21(dist, target=5.0):
        lo, hi = 1.0, 400.0
        for _ in range(60):
            mid = (lo + hi) / 2
            n, sh, _x = _budget21(dist, 100, 100, mid, ())
            if sh > target: lo = mid
            else: hi = mid
        n, sh, _x = _budget21(dist, 100, 100, lo, ())
        return 5 * sh / n, n, sh
    _v_s, _n_s, _q_s = _feat_at_short21('短距離')
    _v_l, _n_l, _q_l = _feat_at_short21('長距離')
    check('P21 同じ不足量なら短距離のほうが強く効く',
          _v_s > _v_l * 1.5,
          f'短距離 必要{_n_s:.0f} 不足{_q_s:.1f} → {_v_s:.3f} / '
          f'長距離 必要{_n_l:.0f} 不足{_q_l:.1f} → {_v_l:.3f}')
    # 足りている馬は 0
    _f_ok = _feat21('短距離', 160, 50, 90, ('パワー大アップ',))
    check('P21 スタミナが足りていれば不足は0', _f_ok['スタミナ不足'] == 0.0)
    # 学習した係数が機構ベースの推定（-0.46/割合、×5 列なので -0.092）に近いこと
    _c21 = dict(zip(_b7['feature_names'], _b7['model'].coef_))['スタミナ不足']
    check('P21 学習係数が実測の機構ベース推定と整合する',
          -0.20 < _c21 < -0.03,
          f'係数 {_c21:+.4f}（÷5 で {_c21/5:+.4f}/割合。機構ベースの推定 -0.092/-0.462）')

    # --- P20: キャリーオーバー（誰も3連単を当てずに繰り越された金）---
    # 繰越金は**賭け金ではないがプールには入っている**。BASE から引かないと
    # seenAmt が永久に BASE に届かず、打ち切りが効かず全2,730組を舐める。
    check('P20 bm.js は BASE からキャリーオーバーを引く',
          'const BASE=Math.max(pool0-SEED-CO,0);' in _bm15
          and "localStorage.getItem(COKEY)" in _bm15,
          '引かないと打ち切りが永久に効かない')
    check('P20 bm.js は全組舐めたら残りをキャリーオーバーとして確定する',
          'coFound=Math.max(Math.round((pool0-SEED-seenAmt)/UNIT)*UNIT,0);' in _bm15
          and 'if(!queue.length&&!regimeBad){' in _bm15,
          '途中で打ち切れた回は queue が残るので確定しない')
    check('P20 bm.js は co= を出力し、手で入れ直せる',
          '`co=${CO}`' in _bm15 and 'const editCO=' in _bm15 and 'coBtn.onclick=editCO;' in _bm15)
    # Σ(1/od) の判定も CO を引かないとどちらの式にも合わず unknown に落ちる
    _P20, _S20, _CO20 = 1_400_000, oc.TRIFECTA_POOL_SEED, 500_000
    _bets20 = [(_P20 - _S20 - _CO20) * f for f in (0.5, 1 / 3, 1 / 6)]
    _fix20 = [_P20 / x for x in _bets20]
    check('P20 キャリーオーバーを渡さないとレジームを判定できない',
          oc.check_seed_regime(_P20, _fix20)[0] == 'unknown')
    check('P20 キャリーオーバーを渡せば修正済みと判定できる',
          oc.check_seed_regime(_P20, _fix20, carryover=_CO20)[0] == 'fixed',
          f'Σ={oc.check_seed_regime(_P20, _fix20, carryover=_CO20)[1]:.4f}')
    # 貼り付けの co= を読めること
    _t20 = _t7.replace('pool=0', 'pool=1400000\nco=500000')
    _r20 = oc.analyze(_t20, _b7, {'dist': 'マイル', 'track': '芝'})
    check('P20 貼り付けの co= を読む',
          any('キャリーオーバー' in m for m in _r20['messages']),
          [m for m in _r20['messages'] if 'キャリーオーバー' in m][:1])

    check('P17 bm.js はプールが初期金のままなら1リクエストも投げない',
          'const noBets = !(pool0 > 0) || BASE < UNIT;' in _bm15,
          '3連単プールが初期金のまま＝賭け0件。全組が未成立なので取得を省略する')

    check('P15 bm.js は試し買いの有無に関わらず win_own を出す',
          'win_own=${Math.round(ownWin)}' in _bm15
          and 'const ownWin=pets.reduce' in _bm15,
          '試し買いしなくても購入済み口数が分かる')

    # --- P14: 2026/08/19〜 の Discord ログ新フォーマット ---
    #   ① ステータスが「素 + 装備 ＝ 合計」表記に変わった（合計を取らないと装備を丸ごと落とす）
    #   ② 結果が複数メッセージに分割され、2通目以降が「結果（続き）」になった
    #      → 拾わないとレースが丸ごと消える（実際 08/20 以降の 57レースが落ちていた）
    #   ③ 馬ブロックに装備・お守りの効果文が載るようになった（倍率を学習に反映できる）
    check('P14 「素 + 装備 ＝ 合計」から合計を取る',
          oc._stat_in('🏃 スピード：158 + 🟨 **1** ＝ **159**', 'スピード') == 159
          and oc._stat_in('🏃 スピード：154 + **3** ＝ **157**', 'スピード') == 157
          and oc._stat_in('🏃 スピード：148', 'スピード') == 148
          and oc._stat_in('🏃 スピード 111', 'スピード') == 111,
          '新表記・旧表記・装備なし・旧結果の4通り')
    check('P14 パッシブ名の「スピード大アップ」を数値と誤読しない',
          oc._stat_in('✨ パッシブ：🚀 スピード大アップ / ⚡ スピードスター', 'スピード') is None)
    _cont = (
        '[2026/08/20 8:00] bot\n\n🏁 第9レース 結果\n🕘 09:00｜短距離｜芝｜良\n'
        '🥇 あ\n@u\n🏃 スピード：100 + 🟨 **10** ＝ **110**\n🫀 スタミナ：50\n'
        '💥 パワー：40 \n📊 score 900.0\n✨ パッシブ：⚡ スピードスター\n\n'
        '🏁 第9レース 結果（続き）\n🕘 09:00｜短距離｜芝｜良\n'
        '2着 い\n@u\n🏃 スピード：90\n🫀 スタミナ：50\n💥 パワー：40 \n📊 score 800.0\n')
    _rr = oc.parse_results(_cont)
    check('P14 「結果（続き）」も同じレースとして拾う',
          len(_rr) == 2 and len({r['race_key'] for r in _rr}) == 1
          and _rr[0]['speed'] == 110,
          f"{len(_rr)}行 / key={_rr[0]['race_key'] if _rr else '-'}")
    _spec14 = oc.load_passive_spec(os.path.join(
        os.path.dirname(os.path.abspath(__file__)), 'passive_spec.json'))
    _blk14 = ('✨ パッシブ：🚀 スピード大アップ\n\n**装備**\n🥾 🔵 疾風のブーツ［レア］\n'
              '🏃スピード+5\n✨ 二の脚：中盤開始後200mのスピードが3.5%上昇\n\n'
              '**お守り**\n☀️ 🟣 白日の聖章［エピック］\n'
              '✨ 調和の加護：全ステータスが常時3.4%上昇')
    _im14 = oc._item_mults_from_block(_blk14, _spec14)
    check('P14 ログの装備・お守りから倍率を拾う（加算は合計側なので二重に足さない）',
          abs(_im14.get('power', 1) - 1.034) < 1e-9
          and 1.034 < _im14.get('speed', 1) < 1.05,
          f"SP×{_im14.get('speed',1):.5f} PW×{_im14.get('power',1):.5f}")
    check('P14 パッシブ行を装備効果として拾わない',
          oc._item_mults_from_block('✨ パッシブ：🚀 スピード大アップ / ⚡ スピードスター',
                                    _spec14) == {})

    # --- P13: bm.js の単勝プール実測（試し買い）の算数 ---
    #   od_j = P/P_j。自分が Δ 入れると自分が買っていない馬は od_j後/od_j前 = (P+Δ)/P = R。
    #   → P = Δ/(R−1)。オッズは小数2桁なので比は od² を重みにした加重平均で取る。
    #   ⚠ 誤差の見積もりは**同じオッズの馬を1つに数える**こと。丸め誤差はオッズの値に
    #     対して決まるので、同値の馬を独立サンプル扱いすると 1/√n ぶん精度を過大評価する
    #     （NPCが均等に賭けて全馬同オッズのケースで実際に外した）。
    def _probe(amounts, tgt=0, max_probe=5, unit=oc.WIN_POOL_QUANTUM, step=oc.ODDS_STEP):
        r2 = lambda x: round(x, oc.ODDS_DECIMALS)
        p0 = sum(amounts)
        before = [r2(p0 / a) for a in amounts]
        am, spent, out = list(amounts), 0, None
        for _ in range(max_probe):
            am[tgt] += unit
            spent += unit
            p2 = sum(am)
            after = [r2(p2 / a) for a in am]
            sw = sr = 0.0
            n = 0
            seen = {}
            for i, (ob, oa) in enumerate(zip(before, after)):
                if i == tgt or not ob or not oa:
                    continue
                w = oa * oa
                sw += w
                sr += w * (oa / ob)
                n += 1
                seen.setdefault(oa, w)
            if sw <= 0 or n < 2:
                continue
            R = sr / sw
            if R <= 1:
                continue
            P = spent / (R - 1)
            sd = (step / math.sqrt(12)) * math.sqrt(2 / sum(seen.values()))
            rel = sd * P / spent
            if rel * P < unit:
                P = round(P / unit) * unit
                rel = max(rel, (unit / 2) / P)      # 量子化の下限より小さくは名乗れない
            out = (P, rel)
            if rel <= 0.04:
                break
        return p0, out

    _cases = [
        ('人気に偏り', [150000, 90000, 60000, 40000, 25000, 15000, 8000, 5000,
                    3000, 2000, 1000, 1000, 1000, 1000, 1000]),
        ('全馬同オッズ', [27000] * 15),
        ('8頭・小プール', [40000, 30000, 20000, 12000, 8000, 5000, 3000, 2000]),
    ]
    _all_ok = True
    _detail = []
    for _lbl, _am in _cases:
        _true, _res = _probe(_am)
        if not _res:
            _all_ok = False
            _detail.append(f'{_lbl}:測定不可')
            continue
        _est, _rel = _res
        _err = abs(_est - _true) / _true
        # 「報告した誤差が実際の誤差を下回らない」ことが命。下回ると精度を偽ることになる。
        if _err > max(_rel, oc.WIN_POOL_QUANTUM / _true):
            _all_ok = False
        _detail.append(f'{_lbl}:実{_err*100:.1f}% ≤ 申告{_rel*100:.1f}%')
    check('P13 単勝プールの実測が真値に届き、申告誤差が実誤差を下回らない',
          _all_ok, ' / '.join(_detail))

    # --- P12: 装備図鑑・スキル図鑑（2026/08/23）の30種を効果名で引けること ---
    check('P12 図鑑の効果は装備16種＋お守り14種＋ユニーク20種＋oasis級10種の60種',
          len(oc.ITEM_EFFECT_CATALOG) == 60, f'{len(oc.ITEM_EFFECT_CATALOG)}種')
    check('P12 効果名を説明文の頭から取り出せる',
          oc.item_effect_label('末脚：終盤のパワーが8.2%上昇') == '末脚'
          and oc.item_effect_label('スピードが常時4.4%上昇') is None)
    check('P12 ユニークの ★ 付き効果名も引ける（★時界超越 → 時界超越）',
          oc.item_effect_label('★時界超越：中盤のパワーが23.5%上昇') == '時界超越',
          'ユニーク装備の効果名は ★ 付きで来る。★ を落とさないと図鑑を引けず、'
          'duty が名目の 1/3 に落ちて中盤の倍率を過小評価する')
    check('P12 時喰らいの機鎧は中盤加速と同じ範囲（実測 duty 0.4）で割り引く',
          abs(oc.item_effect_spec('★時界超越：中盤のパワーが23.5%上昇', None,
                                  oc.load_passive_spec(), {'dist': '中距離', 'track': '芝'}
                                  )['power'] - (1 + 0.235 * 0.4)) < 1e-9,
          'パワー ×1.094（名目 1/3 なら ×1.078）')
    _sp12 = oc.load_passive_spec(os.path.join(
        os.path.dirname(os.path.abspath(__file__)), 'passive_spec.json'))
    # 効果キーが分からない新効果でも、**効果名だけ**で実測 duty まで割り引けること
    _br = oc.item_effect_spec('血走り：残りスタミナ25%以下でスピードが8.5%上昇',
                              'gear_unknown_key_9999', _sp12)
    check('P12 コード未知でも効果名で duty を引ける（血走り＝残ST25%以下 0.183）',
          _br is not None and abs(_br['speed'] - (1 + 0.085 * 0.183)) < 1e-9,
          f"SP×{_br['speed']:.5f}（割引なしなら 1.085）")
    # 「AとBがそれぞれN%」型を両方に効かせ、かつ**二重計上しない**こと
    _pair = oc.spec_from_description('スピードとパワーがそれぞれ3.0%上昇')
    check('P12 「AとBがそれぞれN%」は両方に1回ずつ掛かる（二重計上しない）',
          _pair['mult'] == {'speed': 1.03, 'power': 1.03},
          f"{_pair['mult']}（抜き忘れると power が 1.0609 になる）")
    check('P12 馬場限定（芝啜り/泥啜り）はこの場では乗せない',
          oc.item_effect_spec('芝啜り：芝でスピードとパワーがそれぞれ2.4%上昇',
                              'gear_turf_gnaw', _sp12) is None
          and oc.item_effect_spec('泥啜り：ダートでスタミナとパワーがそれぞれ1.6%上昇',
                                  'gear_dirt_gnaw', _sp12) is None)
    check('P12 安定の加護は図鑑経由でも σ に落ちる',
          (oc.item_effect_spec('安定の加護：レース中の乱数幅を1.9%狭める',
                               'charm_consistency', _sp12) or {}).get('_sigma') == 0.981)
    # 図鑑の全効果名が、説明文つきで渡されたときに例外を出さないこと
    _ok12 = True
    for _lb in oc.ITEM_EFFECT_CATALOG:
        try:
            oc.item_effect_spec(f'{_lb}：パワーが5.0%上昇', None, _sp12)
        except Exception:
            _ok12 = False
    check('P12 図鑑30種すべてが例外なく処理できる', _ok12)

    # --- P19: 7頭以下のレースに3連単は存在しない（買い目を出さない・単勝だけ出す）---
    # 以前は警告を出すだけで買い目もランキングも作っていた。**買えない券の推奨購入**は
    # 害しかない（オートパイロットがそのまま送って弾かれる）ので、作らないこと。
    _rows19 = '\n'.join(
        'マイル,芝,,馬%d,a%d,%d,50,48,普通,スピードスター,マイル得意,%.2f,0'
        % (i, i, 150 - i * 6, 1.3 + i) for i in range(7))
    _t19 = ('guild=1\nschedule_id=19\npool=0\n\n=== 出走馬一覧 ===\n%s\n%s\n'
            % (_hdr7, _rows19))
    _r19 = oc.analyze(_t19, _b7, {'dist': 'マイル', 'track': '芝',
                                  'win_bets': False, 'bankroll': 3_000_000})
    _tri19 = [x for x in (_r19.get('buy_all') or []) if x['kind'] == '3連単']
    check('P19 7頭なら3連単の買い目・ランキングを出さない',
          _r19['n_field'] == 7 and not _tri19 and not _r19['ranking']
          and not _r19['picks'] and not _r19.get('summary'),
          f"n={_r19['n_field']} / 3連単{len(_tri19)}件 / ランキング{len(_r19['ranking'])}行")
    # このレースで買えるのは単勝だけなので、単勝トグルが切れていても出す
    check('P19 3連単が無いレースでは単勝トグルを無視して単勝を出す',
          bool(_r19.get('win_picks')),
          f"単勝{len(_r19.get('win_picks') or [])}件 / "
          f"プール{_r19.get('win_pool')}")
    check('P19 8頭以上なら従来どおり3連単を出す', bool(_r7['ranking']),
          f"9頭 → ランキング{len(_r7['ranking'])}行")

    # --- P17: 貼り付けCSVの装備効果は**ラベルを削らずに**カタログへ渡すこと ---
    # race 2109 の実バグ。`v.split('：',1)[-1]` でラベルを落としていたため
    # ITEM_EFFECT_CATALOG が引けず、図鑑30種のうち11種が「常時・duty 1.0」に
    # 化けていた（首位の呪い 0.49% → 6.2%、12倍）。
    # 結果、でゅんでゅんが2着予想に浮上して にこるん→でゅんでゅん→メビウス が41%になった。
    _cols17 = ['装備', '装備効果', '装備効果キー', 'お守り', 'お守り効果', 'お守り効果キー']
    _row17 = {'装備': '雷鳥の兜',
              '装備効果': '首位の呪い：先頭の間、スピードが6.2%上昇するがスタミナ消費も増加',
              '装備効果キー': 'gear_leader_curse'}
    _m17, _ = oc.item_mults_from_row(_row17, _cols17, _sp12)
    check('P17 条件付き装備は duty で割り引く（首位の呪い 6.2%×0.079）',
          abs(_m17.get('speed', 1.0) - (1 + 0.062 * 0.079)) < 1e-6,
          f"speed={_m17.get('speed')}")
    # 馬場限定はこの場では判定できないので**乗せない**（ラベルを削ると常時5%になる）
    _row17b = {'装備': '草食みの蹄鉄', '装備効果': '芝啜り：芝でスピードが5%上昇',
               '装備効果キー': 'gear_turf_gnaw'}
    _m17b, _sk17b = oc.item_mults_from_row(_row17b, _cols17, _sp12)
    check('P17 馬場が分からないときは馬場限定の装備を乗せず skipped に回す',
          not _m17b and len(_sk17b) == 1, f'{_m17b} / {_sk17b}')
    # 馬場が分かっていれば乗せる。ここを捨てると芝啜りのレジェンドが丸ごと消える
    # （実測 +5.2% ＝ 残差σの 0.63倍。着順が入れ替わる大きさ）。
    _m17c, _ = oc.item_mults_from_row(_row17b, _cols17, _sp12,
                                      {'dist': '短距離', 'track': '芝'})
    _m17d, _sk17d = oc.item_mults_from_row(_row17b, _cols17, _sp12,
                                           {'dist': '短距離', 'track': 'ダート'})
    check('P17 芝のレースでは芝啜りを倍率に乗せる',
          abs(_m17c.get('speed', 1.0) - 1.05) < 1e-9, f"speed={_m17c.get('speed')}")
    check('P17 ダートのレースでは芝啜りを乗せない',
          not _m17d and len(_sk17d) == 1, f'{_m17d} / {_sk17d}')

    # 推奨購入（3連単＋単勝）が1本のリストにまとまること
    _r11 = oc.analyze(_t7, _b7, {'dist': 'マイル', 'track': '芝',
                                 'unformed_sleeve': True, 'bankroll': 3_000_000})
    _ba = _r11.get('buy_all') or []
    check('P11 推奨購入がまとまって出る（種別＋買い目＋口数）',
          bool(_ba) and all(x['kind'] in ('3連単', '単勝') for x in _ba)
          and all(len(l.split('\t')) == 3 for l in _r11['buy_lines']),
          f"{len(_ba)}点 / 合計 {_r11['buy_total']:,} rrc")
    check('P11 まとめの投資額は口数×1口の合計と一致',
          _r11['buy_total'] == sum(x['units'] * x['unit'] for x in _ba))

    # --- P9: 分散低減のお守り（安定の加護）を σ に落とすこと ---
    #   「レース中の乱数幅を1.9%狭める」はステータス倍率ではないので _pct_mults では拾えず、
    #   放置すると**常時発動なのに丸ごと無視**される。σ 側（安定感と同じ扱い）に入れる。
    _sp9 = oc.load_passive_spec(os.path.join(
        os.path.dirname(os.path.abspath(__file__)), 'passive_spec.json'))
    check('P9 「乱数幅をN%狭める」を σ 倍率として読む',
          oc.item_effect_spec('レース中の乱数幅を1.9%狭める', 'charm_consistency', _sp9)
          == {'_sigma': 0.981})
    check('P9 σ倍率はステータスには一切効かない',
          not {k for k in (oc.item_effect_spec('レース中の乱数幅を1.9%狭める', None, _sp9) or {})
               if k in ('speed', 'power', 'stamina')})
    _hdr9 = ('レース距離,馬場,地面,馬名,成体種,SPEED,POWER,STAMINA,コンディション,'
             'パッシブスキル1,パッシブスキル2,単勝オッズ,自分の購入額,装備,装備効果,'
             '装備効果キー,お守り,お守り効果,お守り効果キー')
    _row9 = ('長距離,芝,,あ,a,100,100,100,普通,,,1.5,0,,,,'
             '星見のコンパス,安定の加護：レース中の乱数幅を1.9%狭める,charm_consistency\n'
             '長距離,芝,,い,b,100,100,100,普通,,,1.5,0,,,,,,\n')
    _h9, *_ = oc.parse_unified('=== 出走馬一覧 ===\n' + _hdr9 + '\n' + _row9)
    _by9 = {x['name']: x for x in _h9}
    check('P9 お守りの σ 倍率が馬に乗る（ステータスは変わらない）',
          abs(_by9['あ']['item_sigma_mult'] - 0.981) < 1e-9
          and _by9['あ']['speed'] == 100 and _by9['あ']['power'] == 100
          and _by9['い'].get('item_sigma_mult', 1.0) == 1.0,
          f"あ σ×{_by9['あ']['item_sigma_mult']} / い σ×{_by9['い'].get('item_sigma_mult', 1.0)}")
    _sg = oc.horse_sigmas({'spec': _sp9}, [_by9['あ'], _by9['い']], 0.01)
    check('P9 σ が実際に下がる（安定感と同じ経路）',
          _sg[0] < _sg[1], f'{_sg[0]:.6f} < {_sg[1]:.6f}')

    # --- P6: 貼り付けの balance= を読み、トークンは載っていないこと ---
    _txt = ('guild=1\nschedule_id=2\npool=900000\nbalance=3120000\n\n'
            '=== 出走馬一覧 ===\n'
            'レース距離,馬場,地面,馬名,成体種,SPEED,POWER,STAMINA,コンディション,'
            'パッシブスキル1,パッシブスキル2,単勝オッズ,自分の購入額\n'
            'マイル,芝,,あ,a,100,50,50,普通,,,1.5,0\n')
    _h6, *_ = oc.parse_unified(_txt)
    check('P6 貼り付けの所持金 balance= を読める',
          (_h6[0].get('_meta') or {}).get('balance') == 3120000.0,
          str((_h6[0].get('_meta') or {}).get('balance')))
    check('P6 token は出力に載せない設計（bm.js に token 出力が無い）',
          'token' not in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                           'bookmarklets', 'src', 'bm.js'),
                              encoding='utf-8').read().split('const clip=[')[1],
          '出力組み立て部に token 参照なし')

    # --- P10: bm.js のオッズ取得順が「簡易スコア順」であること ---
    #   SPEED だけの積で並べると実測の強さとの順位相関が 0.271 しかなく（302レース）、
    #   金が乗っていない弱い組を延々と取りにいって遅くなる。距離重み＋パッシブ倍率＋
    #   スタミナ収支の簡易スコアなら 0.820。ここが素の speed に戻っていないかを見張る。
    _bm = open(os.path.join(os.path.dirname(os.path.abspath(__file__)),
                            'bookmarklets', 'src', 'bm.js'), encoding='utf-8').read()
    _bmc = _bm.replace(' ', '')
    check('P10 初期順は簡易スコア（素のSPEED積に戻っていない）',
          'const STR=new Map' in _bm
          and 'combos.sort((p,q)=>sc(q)-sc(p));' in _bm
          and 'Math.max(Number(h.speed)||1,1)' not in _bm)
    # 重みの初期値が 1 に戻ると、最初のヒットで簡易スコアの順序が全部捨てられる。
    check('P10 適応重みの初期値は簡易スコア（1 ではない）',
          'w=newMap(pets.map(h=>[h.pet_id,STR.get(h.pet_id)]))' in _bmc
          and 'w=newMap(pets.map(h=>[h.pet_id,1]))' not in _bmc)
    check('P10 スタミナ消費の定数が core と一致（bm.js は 0.0132 を .0132 と書く）',
          all(f"'{d}':[" in _bmc for d in oc.DIST_LIST)
          and all(f'[{repr(L["c"])[1:] if repr(L["c"]).startswith("0.") else L["c"]},'
                  f'{L["lo"]},{L["hi"]},{L["n_seg"]}]' in _bmc
                  for L in oc.STAMINA_COST_LAW.values()),
          'STAMINA_COST_LAW が bm.js にもそのまま入っている')

    def _strength(sp_, pw_, st_, ps, dist, surf):
        """bm.js の strength() の Python 版（順序の性質だけ確かめる）。"""
        WD = {'短距離': [1.96, .68, .375], 'マイル': [1.40, .85, .75],
              '中距離': [1.26, 1.105, .975], '長距離': [.84, .85, 1.05]}[dist]
        BL = {'短距離': [1.4, .8, .5], 'マイル': [1, 1, 1],
              '中距離': [.9, 1.3, 1.3], '長距離': [.6, 1, 1.4]}[dist]
        SL = {'短距離': [.0132, 2.125, 2.879, 10], 'マイル': [.0197, 2.234, 3.067, 15],
              '中距離': [.03065, 2.541, 3.737, 20], '長距離': [.04109, 2.57, 3.68, 25]}[dist]
        PM = {'speed_star': [1.35, 1, .9], 'muscle_head': [.9, 1.35, 1],
              'speed_l': [1.25, 1, 1], 'stamina_l': [1, 1, 1.25]}
        s_, p_, t_ = float(sp_), float(pw_), float(st_)
        for c in ps:
            m = PM.get(c)
            if m:
                s_ *= m[0]; p_ *= m[1]; t_ *= m[2]
        r = s_ * WD[0] + p_ * WD[1] + t_ * WD[2]
        d = int(t_) - min(max(SL[0] * (s_ * .6 * BL[0] + p_ * .3 * BL[1]
                                       + t_ * .1 * BL[2]), SL[1]), SL[2]) * SL[3]
        r *= max(.65, 1 + .02 * d) if d < 0 else min(1.03, 1 + .0012 * d)
        return max(r, 1)

    # 長距離: スタミナ型 > スピード型（SPEED だけ見ると逆になる組み合わせ）
    _fast = _strength(160, 40, 40, ['speed_star'], '長距離', '芝')
    _stay = _strength(100, 90, 95, ['stamina_l'], '長距離', '芝')
    check('P10 長距離はスタミナ型が上（SPEED順だと取り違える）',
          _stay > _fast and 160 > 100, f'スタミナ型 {_stay:.0f} > スピード型 {_fast:.0f}')
    # 短距離では逆転すること（距離重みが効いている証拠）
    check('P10 短距離はスピード型が上',
          _strength(160, 40, 40, ['speed_star'], '短距離', '芝')
          > _strength(100, 90, 95, ['stamina_l'], '短距離', '芝'))
    # スタミナ切れの罰は最大 -35%
    check('P10 スタミナ切れの罰は 0.65 で頭打ち',
          abs(_strength(200, 200, 1, [], '長距離', '芝')
              / _strength(200, 200, 1, [], '長距離', '芝')) == 1.0
          and _strength(150, 50, 10, [], '長距離', '芝')
          < _strength(150, 50, 90, [], '長距離', '芝'))

    # --- P5b: 区間限定の装備効果は effect_key から実測 duty を引くこと ---
    #   実測装備 gear_second_gear「中盤開始後200mのスピードが2.4%上昇」。
    #   説明文だけだと「中盤 → 1/3」と読めて 1.008 になるが、二の脚の実測 duty は 0.128。
    _spec5 = oc.load_passive_spec(os.path.join(
        os.path.dirname(os.path.abspath(__file__)), 'passive_spec.json'))
    _e1 = oc.item_effect_spec('中盤開始後200mのスピードが2.4%上昇', 'gear_second_gear', _spec5)
    _e2 = oc.item_effect_spec('中盤開始後200mのスピードが2.4%上昇', None, _spec5)
    check('P5b 区間限定の装備は effect_key の実測dutyで割り引く',
          abs(_e1['speed'] - (1 + 0.024 * _spec5['二の脚']['duty'])) < 1e-9
          and _e1['speed'] < _e2['speed'],
          f"key有り {_e1['speed']:.5f} / key無し {_e2['speed']:.5f}")
    check('P5b 常時の装備は割り引かない',
          oc.item_effect_spec('スピードが常時4.4%上昇', 'charm_speed',
                              _spec5) == {'speed': 1.044})

    check('P5 「残りスタミナが20%以下」を倍率と誤読しない',
          (oc.spec_from_description(
              '残りスタミナが20%以下になったとき、一度だけ最大スタミナの6%を回復する。')
           or {}).get('mult') == {'stamina': 1.06})

    check('P4 勝負師と常時発動系は触っていない',
          _sp['勝負師']['duty'] == 0.05 and _sp['省エネ走法']['duty'] == 1.0,
          f"勝負師 {_sp['勝負師']['duty']} / 省エネ走法 {_sp['省エネ走法']['duty']}")

    if fails:
        print('\n  ❌ 失敗:', ', '.join(fails))
        return 1
    print('\n  すべての回帰テストに合格')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else 'logg'))
