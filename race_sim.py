"""レースを区間ごとに再現するシミュレータ（影の運用・2026/10/07）。

ENGINE_NOTES.md で逆算したゲームの仕組みをそのまま組み立てる:
  区間速度  v = rating^0.8709 × fatigue^0.9136 × (1 + 乱数1.19%)
  rating    = 距離×フェーズごとの線形式（実効 SP/PW/ST、学習データの timeline から当てる）
  スタミナ  初期 floor(実効ST)、区間ごとに一定量ずつ減る。消費量は**レースごとに乱数でぶれる**
            （±6%。ENGINE_NOTES 追記3）。これを1点で決め打ちせず、何千通り振る
  失速      見込みの余り（残り − この先の消費）÷ 初期スタミナ から fatigue を引く
            （余りが多いと最大 +3%、足りないと 0.65 まで）

区間で発動する効果の扱い:
  phase     序盤/中盤/終盤の区間にだけ掛ける（ロケットスタート・中盤加速・末脚・時界超越など）
  tail300 / lowst / lead（残り300m・残りスタミナ以下・先頭の間）とそれ以外の状況限定は、
            カタログの平均 duty で均す。シミュ上で発動した区間にだけ掛ける版も試したが、
            前向き検証189レースで均したほうが良かった（単勝LL 0.523 vs 0.547）ので消した。
前向き検証（9/2〜10/7・194レース、Ridge＝従来モデル）:
  単勝LL 0.563→0.472 / 3連単LL 1.578→1.442 / 本命1着 84.0%→85.6%
  10/07 修正1: 疲労補正を「見込みの余り」で引く（余り +0〜3% を拾う）・1頭ごとのぶれ HORSE_SD。
    修正前は自信過剰で、R2628 で lv に 95%（3連単 lv→はなこ 91%）を付けて 30万負けた。
  10/07 修正2（バグ探索で見つけたもの）:
    ・「中盤/終盤で下位半分なら」系（追い込み・差しの構え・終星の鎮魂歌・亡者の追走）を、その区間にだけ掛ける
    ・残り300m（幻界終走・終焉加速）を終盤にだけ掛ける（全区間に均して序盤・中盤を7%盛っていた）
    ・スタミナ消費の増減（省エネ走法・省エネの加護・ロングスパート・ペース配分・逃げの心得）を
      スタミナの倍率ではなく消費の倍率で扱う（初期スタミナを3前後、rating を2〜4%盛っていた）
    ・勝負師（5%で全ステ×1.25）を平均に均さず、シミュの中で抽選する
    ・翌日以降に採取したレース（ステータスが今の値に化けている）を学習から外し、rating の式は外れ値を除いて当て直す
  10/07 修正3: 競り合い（20m以内にライバル）を平均 duty で均さず、シミュの中で位置から判定する
    （R2628: 抜け出した lv の終盤を3%盛って lv 63% と出していた → はなこ 75%）。
    前向き194レース: 単勝LL 0.472→0.453 / 3連単LL 1.442→1.345（−0.097±0.035）/ 本命1着 85.6%→89.7%
  10/07 修正4: 王殺し（先頭から20m）・先頭の間（首位の呪い・先導祈願）・独走態勢も位置で判定する仕組みを入れたが、
    前向き検証で有意に良くならなかった（王殺し 3連単LL −0.025±0.023、先頭 +0.030±0.022）ので POS_DYNAMIC は競り合いだけ。
    ついでに 先導祈願「先頭の間 消費 −4%」を全区間に掛けていたのを、先頭にいる割合ぶんだけにした。
  10/08 修正5（timeline を効果ごとに分けて調べた隠れ仕様）:
    ・区間消費は「乱数の後にクランプ」かつ発動中の実効ステで増える（上限を超えて減らしていた）
    ・「中盤/終盤で下位半分なら」はフェーズの始めの順位で決まりフェーズ中ずっと続く
    ・孤影の疾走（50m）・逆境祈願（下位半分の間）・不屈/復讐刻印（抜かれてから100/200m）を順位・位置で判定
    ・セカンドウインド/緊急回復は回復、安定感は乱数半分、苦痛慣れ/粘り腰は疲労補正<1のときだけ、ロングスパートはレースの半分から
    前向き200R: 単勝LL 0.240→0.214 / 3連単LL 0.942→0.745 / 3連単本命的中 74.8%→77.3%
2026/10/07 から bot の予想はこれ（JS: model.js の simRace。係数は model.json の sim）。
従来の Ridge の予想は比較用に reports の rw/rc に残す。
"""
import math
import re
from statistics import NormalDist

import numpy as np
import oasis_core as oc

PH_JA = ('序盤', '中盤', '終盤')
PH_TL = ('early', 'middle', 'late')
NSEG = {'短距離': (3, 4, 3), 'マイル': (4, 6, 5), '中距離': (6, 8, 6), '長距離': (7, 10, 8)}
# ゲームの区間タイムは rating^−1 × 疲労補正^−1 ちょうど（10/24）。前は 0.87乗で差を縮めて自信過剰の保険にしていたが、
# 速い馬（あかり・メビウス）を毎回遅く見ていた。11/21: 1乗に戻し、代わりに HORSE_SD を実測に合わせて広げる
V_EXP, F_EXP = 1.0, 1.0
# ゲームの1区間の時間 = 6.000 × 「その区間の出走馬全頭の rating の平均」÷（自分の rating × 疲労補正）×（1 + 乱数 0.84%）。
# 10/1〜11/20 の全区間で 6.000・ずれ sd 0.86%（＝区間の乱数そのもの・発動中の効果込みの rating でも同じ）。距離やフェーズの
# 「定数」に見えていたのは場の平均 rating の差で、長距離が 11/4 ごろに変わって見えたのもスタミナ型の馬が増えたため（11/21）
SEG_NOISE = 0.0119
# 11/25: 区間の乱数は正規分布ではなく一様分布 ±1.5%（10/1〜11/24 の 49,465区間: sd 0.87%・尖度 1.80（一様は1.8）・
# 99.9%点 +1.52%・ヒストグラムが平ら）。安定の加護は幅を狭める（nz）。正規 sd 1.19% だと序盤の追い抜きを多く見ていた
# （k=2 で順位が下がる 予想 0.074〜0.095 → 実際 0.039〜0.068）。前向き 10/2〜11/25 323R（HORSE_SD 0.004）:
# 3連単LL 0.295→0.284・単勝LL 0.084→0.082・再生 +7,101→+7,128万
SEG_UNI = 0.015       # 0 なら SEG_NOISE の正規分布に戻る
# 1頭ごとの調子のぶれはレース中の速さに掛ける（ゴールタイムにだけ掛けると、レース中は全馬が実際より
# 固まって走り、競り合い・先頭の判定がずれる）。前向き197R（採取ミス除く・先頭判定込み）:
#   ゴールに 0.006: 単勝LL 0.266 / 3連単LL 1.005 → レース中に 0.004: 0.243 / 0.948（0.006 で 0.256/0.981、0.008 で悪化）
#   較正: 予測95%以上 101R 予測99.0% 実際99.0%
HORSE_IN_RACE = True
# 1頭ごとのレースのぶれ。0.004（10/07 に194Rで決定）→ 0.002（10/21）。その後の修正でモデルが良くなり、ぶれが大きすぎて
# 単勝の確率が控えめになっていた（予想50〜80%の帯が実際76%）。前向き281R: 単勝LL −0.0157±0.0033（COST_SD_H_K と合わせて）
# 11/21: 0.002 → 0.0075。有力馬のレース全体タイムの「予想とのずれ」は sd 0.82%（9/20〜11/20・737頭）で、区間の乱数だけ
# （0.84%/√区間数 ≈ 0.25%）では説明できない。前向き 10/25〜11/20 157R（V=1 と合わせて）: 3連単本命 予想101.0→90.5 / 実際 89→86
# （自信過剰が消える）・3連単LL 0.621→0.598・15口以上の3連単の外れの損 292→187万・賭けの再生 +2,801→+2,806万。単勝LL は 0.094→0.113
# 11/21 夜: 0.0075 → 0.005。0.0075 は長距離の読み違い（場の平均 rating を入れていなかった）も吸っていた。場の平均を入れて
# 前向き 10/25〜11/20 157R: 0.0075 / 0.005 / 0.003 で 3連単LL 0.467 / 0.410 / 0.397・本命 予想87.5 / 94.1 / 98.5 → 実際 95 / 95 / 94
# ・再生 +2,869 / +2,969 / +2,982万。予想と実際が合う 0.005 にする（旧 B: 3連単LL 0.598・再生 +2,806万・単勝LL 0.113→0.106）
# 11/24: 0.005 → 0.004。消費をゲームの式にしたら、0.006 / 0.005 / 0.004 / 0.003 で 3連単LL 0.342 / 0.314 / 0.294 / 0.282・
# 本命 予想191.6 / 197.7 / 203.4 / 208.4 → 実際 208 / 209 / 209 / 209（315R）。0.004 で 75%以上の帯も 予想170.8→実際172 と合う
HORSE_SD = 0.004
COST_SD_H_K = 0.5     # 馬ごとの消費の乱数を、レース内のばらつきから出した値の半分にする（同じ設定の馬は消費がほぼ一定。10/21）
LOWST_LABELS = {'血走り', '骨砕き', '紅蓮点火', '深淵反転', '禍福転倒', '星海反転'}
LEAD_LABELS = {'首位の呪い', '王冠過給', '先導祈願', '原海戴冠'}
LEAD_DUTY = 0.079                 # 先頭の間（平均 duty で全区間に均す）
# 「残りスタミナ30%以下」で発動する効果は平均 duty で全区間に均す。終盤だけに寄せる版
# （距離別の実測 duty を終盤に掛ける）も試したが、前向き検証で単勝LL +0.025・3連単LL +0.026 と悪化した
# （スタミナに余裕のある持ち馬まで終盤に盛ってしまうため）。
LOWST_DUTY = 0.183
# 「スタミナ消費量」を変えるパッシブ。spec ではスタミナ倍率に置き換えてあるが、ゲームでは
# 消費の倍率（clamp の後に掛かる・ENGINE_NOTES 追記1）。初期スタミナと rating を盛らないよう消費で扱う。
COST_PASSIVES = {'省エネ走法': (None, 0.92), 'ロングスパート': ('終盤', 1.08),
                 'ペース配分': ('序盤', 0.85), '逃げの心得': ('序盤', 1.12)}
# 「20m以内にライバルがいる間」の効果。平均 duty で均すと、抜け出した馬（R2628 の lv 終盤）を盛りすぎる。
# timeline では区間の始めに最も近い馬が 20m 以内なら 92〜98%、20m 超なら 3〜34% の発動
# （3万区間）なので、シミュの中で位置から判定する。
# 同じく位置で決まる効果（timeline で発動条件を確認済み）:
#   king  先頭から20m以内の2位以下（王殺し・星界破砕）   20m以内 89〜96% / 25m超 0%
#   lead  先頭の間（首位の呪い・王冠過給・先導祈願）       先頭 100% / 2位以下 0〜7%
#   solo  先頭で2位と50m以上（独走態勢）
#   lone  50m以内に相手がいない（孤影の疾走・虚空踏破・創世天駆）     50m以上 100% / 未満 0%
#   low   下位半分の間（逆境祈願・聖輪転生）                       順位 > 頭数/2 で 100% / 以外 0%
#   over1/over2 追い抜かれた直後の100m（不屈）/ 追い抜かれてから200m（復讐刻印）
#         区間の始めの順位が前の区間より下がった区間から 1/2 区間 100%（それ以外 0%）
#   hold1/hold2 中盤/終盤「で下位半分なら」「開始時に順位が下位半分の場合」（差しの構え・亡者の追走・追い込み・終星の鎮魂歌）
#         **そのフェーズの始めの順位で決まり、フェーズ中ずっと続く**（始めに下位 100% / 上位 0%・途中で順位が変わっても切れない）
#   （timeline 4.9万区間・2026/10/08。頭数がちょうど半分の順位は上位扱い）
POS_KINDS = ('duel', 'king', 'lead', 'solo', 'lone', 'low', 'over1', 'over2', 'hold1', 'hold2', 'lowst')
NEW_POS = {'lone', 'low', 'over1', 'over2', 'hold1', 'hold2'}
# 先頭の判定: 同じ位置（スタート直後は全頭 0m）なら pet_id の小さい馬が前（start_rank が434レース全部で
# pet_id 順・首位の呪いの1区間目の発動 98/98 一致）。これを入れると「先頭の間」は効く:
#   前向き197レース（採取ミス除く・対 競り合いだけ）: 単勝LL 0.354→0.266（−0.088±0.058）/ 3連単LL −0.005±0.010
#   23時 32R: 単勝LL 0.790→0.240・本命1着 81%→91%（スタートで先頭を取った首位の呪いの逃げ切りを読める）
# 王殺しは 単勝LL +0.007±0.004 / 3連単LL −0.027±0.025 とどっちつかずなので均したまま
# （R2628: 王殺しのにのが lv に付いていき、lv の競り合いが終盤まで続いて lv 60% になる）。
# 調子のぶれをレース中に入れた後でも 単勝LL +0.005±0.007 / 3連単LL −0.045±0.039・本命1着 92%→91% で、まだ決め手なし。
# 2026/10/08: 孤影の疾走・下位半分系・追い抜かれ系も位置/順位で判定（下の COST_MODE と合わせた前向き200R で
#   3連単LL 0.845→0.745（−0.100±0.048）・単勝LL 0.217→0.214。効いたのは主にフェーズの始めで決まる下位半分系）
POS_DYNAMIC = {'duel', 'lead', 'solo', 'lone', 'low', 'over1', 'over2', 'hold1', 'hold2', 'lowst'}
POS_LABELS = {'競り合い', '天嵐決闘', '王殺し', '星界破砕', '首位の呪い', '王冠過給', '先導祈願', '神樹轟臂', '原海戴冠'}   # 一致検証の見本選び用
# 均すときの duty（消費量 c0 の計算は従来どおりこれで均す）
POS_DUTY = {'duel': 0.655, 'king': 0.175, 'lead': LEAD_DUTY, 'solo': 0.05,
            'lone': 0.101, 'low': 0.527, 'over1': 0.065, 'over2': 0.107, 'hold1': 0.271, 'hold2': 0.254,
            'lowst': LOWST_DUTY}
# 「残りスタミナ30%以下で」（紅蓮点火・血走り・骨砕き・禍福転倒・星海反転）は、区間の始めのスタミナ ≤ 初期スタミナ×30% の
# 区間だけ発動（timeline 4,350区間で 96% 一致）。〜10/17 は平均 duty 18.3% で全区間に均していて、紅蓮点火（+31%）の
# いゔを序盤から +5.7% 速いと見ていた（R2749: 序盤の rating 予想 265.6 / 実際 251.8）。
# 前向き258R: 単勝LL −0.0076±0.0072・3連単LL −0.0383±0.0152・23時の単勝LL 0.175→0.136（2026/10/17）
LOWST_T = 0.30
# フェーズの始めの順位でそのフェーズの消費が変わる（先頭ほど多い）。同じ馬・同じ設定どうしだと
# 先頭と最後で約 exp(0.335)=1.4倍（中盤・終盤。序盤は 0.11）。ただし今の消費の式 c0 は速い馬ほど大きく、
# 速い馬は前にいやすいので、その差の大半はすでに c0 に入っている → c0 からのずれを馬どうしで回帰した
# 「上乗せぶん」だけを入れる（中盤・終盤 0.075 前後）。消費 ×exp(β·(0.5 − 順位の割合))、順位の割合は 0=先頭〜1=最後。
# 前向き258R: 単勝LL −0.0067±0.0025・3連単LL −0.0217±0.0067（2026/10/17）
RANK_COST = True
DUEL_M, SOLO_M = 20.0, 50.0
# 疲労補正はゲームの式そのもの（timeline 2.4万区間で 99.4% が ±0.0002・残りはスタミナ表示の丸め）。
#   x = 区間の始めのスタミナ ÷ (距離ごとの定数 × 残り区間数)。定数 × 区間数 = 25 / 40 / 65 / 80。
#   x ≥ 1: 1 + 0.02(x − 1)（上限 1.03） / x < 1: 0.65 + 0.35x（下限 0.65）。馬ごとの実際の消費は見ない。
#   前向き228R（vs 実測の平均表）: 単勝LL −0.0086±0.0052 / 3連単LL −0.0345±0.0094（2026/10/13）
FAT_EXACT = True
FAT_C = {'短距離': 25 / 10, 'マイル': 40 / 15, '中距離': 65 / 20, '長距離': 80 / 25}
SEG_M = 100.0                     # 1区間 100m（全距離）
# 首位の呪いの「スタミナ消費も増加」。発動中はスピード+9.4%で、COST_MODE='clampdyn' がその分の消費増をもう入れている。
# 1.047（発動中の区間消費の実測）を重ねると二重になり、先頭を走り切る馬をスタミナ切れと見すぎていた
# （おいら 23時マイル: 予想の残り0.3〜0.6 / 実際1.7〜2.8）。前向き257R: 単勝LL −0.0030±0.0016・3連単LL −0.0034±0.0020（2026/10/17）
# RC_COST（消費 ∝ rating）の下では、rating の上昇とは別に「スタミナ消費も増加」が実在する（消費÷rating +4.6%・111区間、2026/10/27）
LEAD_COST_UP = 1.047
# 1区間の消費 = クランプ(exp(logK[距離,フェーズ] + レースの乱数) × その区間の rating, 下限, 上限) × 消費の倍率（2026/10/27）。
# 同じレース・フェーズの馬どうしで消費÷rating のずれは sd 0.15〜0.7%（ステから出す今までの式は 4.5〜5%）。順位の効きも rating の代わりだった。
# 前向き315R: 10月 単勝LL −0.019±0.014・3連単LL −0.024±0.032 / 賭けの再生 10/2〜10/27 +3,591万 → +3,822万
RC_COST = True
# 11/24: 消費はレースの乱数ではなく場の平均で決まっていた。ゲームの式は
#   消費 = FAT_C[距離] × clamp(rating ÷ その区間の全頭の rating の平均, 0.85, 1.15) × 消費の倍率（省エネ・首位の呪いなど。clamp の後）
# 9/15〜11/23 の効果なしの区間 37,610 で誤差 0.01 超は 0.16%（省エネの加護の区間は 0%）。今までの「レースの乱数」はこの平均の違いだった。
# 前向き 10/2〜11/24 315R（HORSE_SD 0.004 と合わせて）: 残りスタミナの予想のずれ sd 3.1→1.0・終盤のバテの当たり 97.9→99.8%・
# 3連単LL 0.371→0.294・本命 204→209/237・単勝LL 0.102→0.085・再生 +6,763→+7,059万。ういえれ（天嵐決闘・スタミナ56）のバテの見すぎが消える
COST_EXACT = True
RC_HORSE_SD = 0.04      # 馬ごとの消費のぶれ（実測は 0.2〜0.7% だが、rating の予想の外れを吸収させる。0.005 / 0.02 / 0.04 で 0.04 が最良）


def _pos_kind(text):
    if re.search(r'残りスタミナ\d+(?:\.\d+)?[%％]以下で', text) and '一度だけ' not in text:
        return 'lowst'
    if '先頭から20m以内' in text:
        return 'king'
    if '50m以内に' in text and 'いない' in text:
        return 'lone'
    if '追い抜かれてから200m' in text:
        return 'over2'
    if '追い抜かれた直後の100m' in text:
        return 'over1'
    m = re.search(r'(中盤|終盤)(?:開始時に順位が|で)下位半分', text)
    if m:
        return 'hold1' if m.group(1) == '中盤' else 'hold2'
    if '下位半分の間' in text:
        return 'low'
    if '20m以内' in text:
        return 'duel'
    if '2位と50m以上' in text:
        return 'solo'
    if '先頭の間' in text:
        return 'lead'
    return None
GAMBLE = '勝負師'                 # 5%の確率で全ステ×1.25。平均に均さず、シミュの中で抽選する
_CONS_RE = re.compile(r'スタミナ消費量[^。]*?(\d+(?:\.\d+)?)[%％](増加|減少)')


# 2026/10/08〜 oasis 級の装備は「固有スキル＋追加効果」の2つを持つ。説明文を節に分けて1つずつ扱う
# （API の書式が未確認なので、＋追加効果：/ 改行 / 。のどれで区切られていても拾う）。
_CLAUSE_RE = re.compile(r'[＋+]?\s*追加効果\s*[：:]|\n|。')
_NOISE_RE = re.compile(r'乱数幅を(\d+(?:\.\d+)?)[%％]狭める')                        # 区間の乱数（1.19%）に掛ける
# 「中盤突入時にスタミナを3%回復」（oasis 級）/「中盤開始時に、最大スタミナの8%を回復する」（セカンドウインド）
_REC_PH_RE = re.compile(r'(序盤|中盤|終盤)(?:突入|開始)時に[^。]*?(\d+(?:\.\d+)?)[%％]を?回復')
# 「残りスタミナ20%以下で一度だけ4%回復」/「残りスタミナが20%以下になったとき、一度だけ最大スタミナの6%を回復」（緊急回復）
_REC_LOW_RE = re.compile(r'残りスタミナが?(\d+(?:\.\d+)?)[%％]以下[^。]*?一度だけ[^。]*?(\d+(?:\.\d+)?)[%％]を?回復')
# 「スタミナ不足による速度低下をN%軽減」（苦痛慣れ・粘り腰）: 疲労補正が1未満の区間だけ、落ちる幅をN%縮める
# 「序盤のスタミナ評価がN%上昇」（夜明けの護り）: そのフェーズの rating の計算でだけスタミナを N% 増し。
# 初期スタミナ・消費・疲労補正は変わらない（同じ馬の着け外し24組中22組で一致・2026/10/09）
_STEVAL_RE = re.compile(r'(序盤|中盤|終盤)のスタミナ評価が(\d+(?:\.\d+)?)[%％]上昇')
# 「ダートでスタミナとパワーが…上昇」（泥啜り）のスタミナは rating にだけ効き、最大スタミナは増えない
#   （timeline: ダートの泥啜り33頭中30頭で初期スタミナが盛った分だけ少なく、rating は盛った値と合う・2026/10/13）
_SURF_ST_RE = re.compile(r'(芝|ダート)で[^。]*スタミナ')
_RELIEF_RE = re.compile(r'スタミナ不足による速度低下を(\d+(?:\.\d+)?)[%％]軽減')
# 2026/10/08 timeline の解析で見つけたずれ（それまでは平均・別物として扱っていた）:
#   セカンドウインド・緊急回復はスタミナの**回復**（スタミナのステータス +8%/+6% として rating まで盛っていた）
#   苦痛慣れ・粘り腰は 疲労補正 < 1 の区間でだけ発動（273/273・17/17）
#   ロングスパートは「中盤後半から」＝**レースの半分から**（終盤だけと扱っていた）
#   安定感（パッシブ）は区間の乱数を約半分にする（使っていなかった）
FIX_REC, FIX_RELIEF, FIX_LS = True, True, True
# 1区間の消費 = clamp(レースの乱数 × c × 実効ステの線形和(序盤の重み), 下限, 上限) × 消費倍率。
# **クランプは乱数の後**（区間消費は上限/下限を一度も超えない・11〜30%の区間が上限ちょうど）で、
# 実効ステは**その区間の**値（発動中の効果込み。終星の鎮魂歌で +14%・時界超越で +5%）。
# それまでは「クランプしてから乱数」「レース中一定」で、強い馬の消費を上限より多く見ていた。
# 前向き200R（対 従来）: clamp 単勝LL −0.021±0.005・3連単LL −0.089±0.028 / clampdyn −0.023±0.005・−0.097±0.027
# （dyn は3連単 −0.104±0.040 だが単勝が ±0.021 とぶれる。クランプ前の式は馬をまたぐと合わない＝傾き −0.73）
COST_MODE = 'clampdyn'   # 'old' 一定 / 'clamp' 乱数の後にクランプ / 'clampdyn' ＋発動中の実効ステ / 'dyn' 式から全部
COST_DYNAMIC = COST_MODE == 'dyn'
# 消費の乱数はレース共通ぶん（sd 0.038）と馬ごとぶん（0.051）に分けて振る。全頭が同時にバテる/余るレースが出る。
# 前向き207R: 単勝LL 0.211→0.208（−0.0024±0.0016）/ 3連単LL 0.739→0.720（−0.020±0.005）/ 3連単本命的中 77.5%→79.3%
COST_COMMON = True
# 消費の水準は頭数で変わる（3頭 −13% / 8頭以上 −5%・log(頭数)の係数 +0.05）。これでレース共通ぶんの sd 0.038→0.034。
# 前向き210R: 単勝LL −0.003±0.003 / 3連単LL −0.003±0.004（少頭数のレースが少ないので差は小さい）
COST_FIELD = True
# 3連単の組の確率の較正: p' = σ(a + b·logit p)。シミュは組の確率が中ほど（40〜70%）で控えめ・
# 低いところ（2〜10%）で高めに出る（前向き225R: 予想45%→実際70% / 65%→92% / 5%→1%）。
# 前向きに当て直した係数で 実際の組の対数損失 0.650→0.626、記録のある組での買い直し +1,106万→+1,181万（2026/10/09）。
# bot の 3連単（EV枠・未成立枠）にだけ使う。単勝は較正が合っているので触らない。
# 10/09 消費の乱数をレース共通に分けた後に当て直し（0.33, 1.40 → 0.28, 1.36）
TRI_CALIB = (0.28, 1.36)


# 見本（selftest と JS の一致検証用）。数値は告知の範囲の中から1つ選んだもの。
OASIS_SAMPLES = [
    ('equipment', '楽園天翔', '残り300mでスピードが26%上昇＋追加効果：スタミナ消費量が常時4%減少'),
    ('equipment', '神樹轟臂', '20m以内にライバルがいる間、パワーが25%上昇＋追加効果：パワーが常時5%上昇'),
    ('equipment', '原海戴冠', '先頭の間、スピードが23%上昇（スタミナ消費も増加）スタミナ消費量が追加で6%増加（上限6%）'
                             '＋追加効果：スタミナが常時5%上昇'),
    ('equipment', '永劫機律', '中盤のパワーが24%上昇＋追加効果：レース中の乱数幅を20%狭める'),
    ('equipment', '創世天駆', '50m以内にライバルがいない間、スピードが24%上昇＋追加効果：序盤のスピードが4%上昇'),
    ('charm', '楽園核共鳴', '全ステータスが常時9.5%上昇＋追加効果：スタミナ消費量が常時3%減少'),
    ('charm', '聖輪転生', '下位半分の間、スピードとパワーがそれぞれ16%上昇＋追加効果：中盤突入時にスタミナを3%回復'),
    ('charm', '永劫時律', '中盤のスピードが24%上昇＋追加効果：レース中の乱数幅を20%狭める'),
    ('charm', '世界樹循環', 'スタミナが常時19%上昇＋追加効果：スタミナ消費量が常時4%減少'),
    ('charm', '星海反転', '残りスタミナ30%以下でスピードとパワーがそれぞれ18%上昇＋追加効果：残りスタミナ20%以下で一度だけ4%回復'),
]


def _text_scope(t):
    """カタログに無い効果（追加効果など）の範囲を文面から決める。→ (scope, arg, duty) か None。"""
    if '常時' in t:
        return 'always', None, 1.0
    if '残り300m' in t:
        return 'tail300', None, 1.0
    m = re.search(r'(序盤|中盤|終盤)の', t)
    if m:
        return 'phase', m.group(1), 1.0
    if re.search(r'残りスタミナ\d', t):
        return 'lowst', None, LOWST_DUTY
    if '50m以内にライバルがいない' in t:
        return 'conditional', None, 0.101       # 孤影の疾走と同じ
    if '下位半分' in t:
        return 'conditional', None, 0.527       # 逆境祈願と同じ
    return None


def _phase_idx(arg):
    return PH_JA.index(arg) if arg in PH_JA else None


def horse_profile(h, dist, track, spec, same_species, scope_tbl=None):
    """API の馬1頭 → dict(base=常時の実効ステ, fx=[(フェーズ, {stat: 倍率})], cost=[フェーズ別の消費倍率],
    gamble=(確率, 倍率) か None)。JS: model.js の simProfile と同じ計算。"""
    n = sum(NSEG[dist])
    base = {'speed': float(h['speed']), 'power': float(h['power']), 'stamina': float(h['stamina'])}
    fx, cost, gamble = [], [1.0, 1.0, 1.0], None
    nz, rec = 1.0, []                 # 区間の乱数の倍率 / スタミナ回復 [(フェーズ or None, 残り割合の閾値, 回復率)]
    relief = 1.0                      # 疲労補正 < 1 のとき、落ちる幅に掛ける倍率（苦痛慣れ・粘り腰）
    rfx = []                          # rating の計算だけに効くスタミナ倍率 [(フェーズ, 倍率)]
    pos = {k: [{}, 1.0, set()] for k in POS_KINDS}      # 種類 → [ステ倍率, 消費倍率, 発動キー]
    # 初期スタミナはゲームと同じく倍率を掛けるたびに切り捨てる（timeline 2,689頭で一致 83.5% → 98.7%。
    # 最後に1回だと調和の加護持ちなどで1多くなり、ギリギリ持つ馬を「持つ」と見ていた: R2805 cry 2026/10/22）
    s_int = [float(h['stamina'])]
    rocket = [1.0]                    # ロケットスタートの序盤のスピード倍率（12/10 23時〜 25m から。0〜25m には掛けない）
    lst_t = [None]                    # 「残りスタミナN%以下で」の N（25% と 30% がある。全部 30% で発動させると 25%版の終盤の発動 予想54% / 実際37%）

    def add_pos(kind, m, cm, key, desc=''):
        if kind == 'lowst':
            mt = re.search(r'残りスタミナ(\d+(?:\.\d+)?)[%％]以下', desc or '')
            if mt:
                t_ = float(mt.group(1)) / 100.0
                lst_t[0] = t_ if lst_t[0] is None else max(lst_t[0], t_)
        for k, x in m.items():
            pos[kind][0][k] = pos[kind][0].get(k, 1.0) * float(x)
        pos[kind][1] *= cm
        pos[kind][2].add(key)

    def pos_cost(m, desc):
        """位置効果の「スタミナ消費量 N% 増減」→ 消費倍率（スタミナ倍率からは外す）。"""
        cm = 1.0
        mm = _CONS_RE.search(desc)
        if mm:
            x = float(mm.group(1)) / 100.0
            cm = (1.0 - x) if mm.group(2) == '減少' else (1.0 + x)
            m.pop('stamina', None)
        if 'スタミナ消費も増加' in desc:
            cm *= LEAD_COST_UP
        return cm

    def avg(m, duty):
        for k, x in m.items():
            if k in base:
                base[k] *= 1.0 + (float(x) - 1.0) * min(max(duty, 0.0), 1.0)
                if k == 'stamina':
                    s_int[0] = math.floor(s_int[0] * (1.0 + (float(x) - 1.0) * min(max(duty, 0.0), 1.0)) + 1e-9)

    def phase(m, arg, duty):
        pi = _phase_idx(arg)
        if pi is None:
            avg(m, duty)
            return
        frac = NSEG[dist][pi] / n
        fx.append((pi, {k: 1.0 + (float(x) - 1.0) * min(1.0, duty / frac) for k, x in m.items()}))

    def put(m, sc, arg, duty, label=''):
        if label in LOWST_LABELS or sc == 'lowst':
            avg(m, LOWST_DUTY)
        elif label in LEAD_LABELS or sc == 'lead':
            avg({k: x for k, x in m.items() if k != 'stamina'}, LEAD_DUTY)
        elif label == '二の脚':
            # 「中盤開始後200m」＝どの距離でも中盤の最初の2区間（timeline で発動 2/4・2/6 を確認）。
            # 前は spec の duty 0.153 を全距離共通で使い、中盤の38%に均していた（短距離は本当は50%: あかり R2976・R2987）
            phase(m, '中盤', 2.0 / n)
        elif sc == 'tail300':
            phase(m, '終盤', 3.0 / n)
        elif sc == 'phase' or (sc == 'conditional' and _phase_idx(arg) is not None):
            n_fx = len(fx)
            phase(m, arg, duty)             # 「中盤で下位半分なら」なども、その区間にだけ
            if label == 'ロケットスタート' and len(fx) > n_fx and fx[-1][0] == 0:
                rocket[0] *= fx[-1][1].get('speed', 1.0)
        elif sc == 'aptitude':
            if arg in (dist, track):
                avg(m, 1.0)
        elif sc in ('learned', 'same_species', 'variance'):
            return
        else:
            avg(m, duty if sc != 'always' else 1.0)

    passives = [oc.PASSIVE_CODE_MAP[c] for c in (h.get('passive_skill'), h.get('passive_skill_2'))
                if c and c != 'none' and c in oc.PASSIVE_CODE_MAP]
    for p in passives:
        sp = spec.get(p) or {}
        desc_p = sp.get('desc') or ''
        if FIX_REC:
            mm = _REC_PH_RE.search(desc_p)
            if mm:
                rec.append((_phase_idx(mm.group(1)), 1.0, float(mm.group(2)) / 100.0))
                continue
            mm = _REC_LOW_RE.search(desc_p)
            if mm:
                rec.append((None, float(mm.group(1)) / 100.0, float(mm.group(2)) / 100.0))
                continue
        if FIX_REC and sp.get('scope') == 'variance':   # 安定感: 区間の乱数が約半分（timeline 実測 0.0089 → 0.0048）
            nz *= float(sp.get('sigma_mult') or 1.0)
            continue
        if FIX_RELIEF:
            mm = _RELIEF_RE.search(desc_p)
            if mm:
                relief *= 1.0 - float(mm.group(1)) / 100.0
                continue
        m = dict(sp.get('mult') or {})
        if not m:
            continue
        sc = sp.get('scope')
        if sc == 'aptitude' and sp.get('scope_arg') not in (dist, track):
            continue
        if sc == 'same_species' and not same_species:
            continue
        if p == GAMBLE:
            gamble = (float(sp.get('duty', 0.05)), m)
            continue
        kind = _pos_kind(sp.get('desc') or '')
        if kind in NEW_POS and kind not in POS_DYNAMIC:
            kind = None                # 均すときは従来どおり（フェーズ・平均 duty）
        if kind:
            pcm = pos_cost(m, sp.get('desc') or '')
            if kind in POS_DYNAMIC:
                add_pos(kind, m, pcm, h.get('passive_skill') if
                        oc.PASSIVE_CODE_MAP.get(h.get('passive_skill')) == p else h.get('passive_skill_2'), sp.get('desc') or '')
                continue
            for pi in range(3):        # 均す場合も、消費の増減は発動している割合ぶんだけ
                cost[pi] *= 1.0 + (pcm - 1.0) * POS_DUTY[kind]
            if not m:
                continue
        if p == 'ロングスパート' and FIX_LS:    # レースの半分から（中盤の後ろ側は区間の割合で均す）
            _, cm = COST_PASSIVES[p]
            ns_ = NSEG[dist]
            fmid = sum(1 for k in range(ns_[0], ns_[0] + ns_[1]) if k >= n / 2) / ns_[1]
            cost[1] *= 1.0 + (cm - 1.0) * fmid
            cost[2] *= cm
            mm2 = {k: float(x) for k, x in m.items() if k != 'stamina'}
            fx.append((2, mm2))
            fx.append((1, {k: 1.0 + (x - 1.0) * fmid for k, x in mm2.items()}))
            continue
        if p in COST_PASSIVES:
            arg, cm = COST_PASSIVES[p]
            for pi in ([_phase_idx(arg)] if arg else range(3)):
                cost[pi] *= cm
            m.pop('stamina', None)
            if not m:
                continue
        if sc in ('always', 'aptitude', 'same_species'):
            avg(m, 1.0)
        else:
            put(m, sc, sp.get('scope_arg'), float(sp.get('duty', 1.0)), p)

    def item_clause(label, desc, key):
        sp = oc.spec_from_description(f'{label}：{desc}' if label else desc) or {}
        if sp.get('scope') == 'variance':
            return
        m = dict(sp.get('mult') or {})
        kind = _pos_kind(desc)
        if kind in NEW_POS and kind not in POS_DYNAMIC:
            kind = None
        cm = None if kind else _CONS_RE.search(desc)
        if kind:
            pcm = pos_cost(m, desc)
            if kind in POS_DYNAMIC:
                add_pos(kind, m, pcm, key, desc)
                return
            for pi in range(3):        # 先導祈願の「先頭の間 消費 −4%」を全区間に掛けていた（〜10/07）
                cost[pi] *= 1.0 + (pcm - 1.0) * POS_DUTY[kind]
        if cm:                        # 「スタミナ消費量が常時N%減少」は消費の倍率（スタミナを盛らない）
            x = float(cm.group(1)) / 100.0
            for pi in range(3):
                cost[pi] *= (1.0 - x) if cm.group(2) == '減少' else (1.0 + x)
            m.pop('stamina', None)
        ms = _SURF_ST_RE.search(desc)
        if ms and 'stamina' in m:
            x = m.pop('stamina')
            if ms.group(1) == track:
                rfx.extend((pi, float(x)) for pi in range(3))
        if not m:
            return
        cat = oc.ITEM_EFFECT_CATALOG.get(label) or {} if label else {}
        alias = cat.get('alias')
        if not alias and not cat and key:
            code = re.sub(r'^(?:gear|charm|item)_', '', key)
            alias = oc.PASSIVE_CODE_MAP.get(code) or oc.ITEM_KEY_ALIAS.get(code)
        if alias:
            a = spec.get(alias) or {}
            sc, arg, duty = a.get('scope', 'conditional'), a.get('scope_arg'), float(a.get('duty', 1.0))
        elif cat:
            sc, arg = cat.get('scope', 'always'), cat.get('scope_arg')
            duty = float(cat['duty']) if cat.get('duty') is not None else 1.0
        else:
            ts = _text_scope(desc)
            if not ts:
                return
            sc, arg, duty = ts
        put(m, sc, arg, duty, label)

    for it in (h.get('equipment'), h.get('charm')):
        if not isinstance(it, dict):
            continue
        label = (it.get('effect_label') or '').strip().lstrip('★☆')
        texts = [t.strip() for t in _CLAUSE_RE.split(str(it.get('effect_description') or '')) if t.strip()]
        for j, t in enumerate(texts):
            mm = _NOISE_RE.search(t)
            if mm:
                nz *= max(0.0, 1.0 - float(mm.group(1)) / 100.0)
                continue
            mm = _REC_PH_RE.search(t)
            if mm:
                rec.append((_phase_idx(mm.group(1)), 1.0, float(mm.group(2)) / 100.0))
                continue
            mm = _REC_LOW_RE.search(t)
            if mm:
                rec.append((None, float(mm.group(1)) / 100.0, float(mm.group(2)) / 100.0))
                continue
            mm = _RELIEF_RE.search(t) if FIX_RELIEF else None
            if mm:
                relief *= 1.0 - float(mm.group(1)) / 100.0
                continue
            mm = _STEVAL_RE.search(t)
            if mm:
                rfx.append((_phase_idx(mm.group(1)), 1.0 + float(mm.group(2)) / 100.0))
                continue
            # 2つ目以降の節（追加効果）は固有スキル名・effect_key のカタログを使わず、文面で決める
            item_clause(label if j == 0 else '', t, str(it.get('effect_key') or '') if j == 0 else '')
    for k in base:
        base[k] = max(base[k], 1.0)
    return dict(base=base, fx=fx, cost=cost, gamble=gamble, pos=pos, nz=nz, rec=rec, relief=relief, rfx=rfx, s_int=s_int[0], lowst_t=(lst_t[0] or LOWST_T), rocket=rocket[0])


# 2026/12/07 18時〜: 首位の呪いの判定が 0m → 25m に。持ち馬がいるレースだけ timeline に 25m の行が入り、
# 0〜25m / 25〜100m に分かれる（時間・消費は長さに比例、疲労補正は残り (距離−25)/100 区間で引く。R3359〜 全区間 ±1.5% で一致）。
# 0m の同着の並び（start_rank）も pet_id 順ではなくなった（ランダム）。


def merge25(tl):
    """25m の行を 25〜100m の行にまとめて、従来の 100m ごとの timeline にする（学習・答え合わせ用）。"""
    if not tl or len(tl) < 3 or tl[1].get('meter') != 25:
        return tl
    a, b = tl[1], dict(tl[2])
    if a.get('stamina_cost') is not None and b.get('stamina_cost') is not None:
        b['stamina_cost'] = round(a['stamina_cost'] + b['stamina_cost'], 4)
    for k in ('start_rank', 'start_position', 'fatigue_modifier', 'segment_start_meter'):
        if k in a:
            b[k] = a[k]
    if a.get('activated_passives') is not None or b.get('activated_passives') is not None:
        b['activated_passives'] = list(dict.fromkeys((a.get('activated_passives') or []) + (b.get('activated_passives') or [])))
    return [tl[0], b] + tl[3:]


def merge25_races(races):
    """races の timeline を merge25 した浅いコピー（元のデータは変えない）。"""
    out = []
    for r in races:
        hs = r.get('horses') or []
        if any(len(h.get('timeline') or []) > 1 and h['timeline'][1].get('meter') == 25 for h in hs):
            r = dict(r, horses=[dict(h, timeline=merge25(h.get('timeline'))) for h in hs])
        out.append(r)
    return out


def _rc_group(n_horses):
    """少頭数（23時など）はレースの消費が 9〜20% 少ないので、K とレースの乱数を分けて当てる。"""
    return 'small' if n_horses <= 5 else 'normal'


def _fit_rc(races):
    """RC_COST の K[距離,フェーズ] とレースの乱数（平均・sd）を timeline から当てる。
    レースの乱数は、上下限に当たらない馬の 消費÷rating から。全頭が上限（下限）に張り付いたレースは打ち切りとして _tobit で。"""
    obs = {}
    for r in races:
        d = r.get('distance')
        if d not in NSEG or str(r.get('harvested_at', ''))[:10] > str(r.get('race_date', '')):
            continue
        L = oc.STAMINA_COST_LAW[d]
        hs = [h for h in (r.get('horses') or []) if h.get('speed') is not None]
        key = (d, _rc_group(len(hs)))
        for h in hs:
            tl = h.get('timeline') or []
            for pi, ph in enumerate(PH_TL):
                v = [(s['stamina_cost'], s['rating']) for s in tl[1:] if s.get('phase') == ph and s.get('activated_passives') == []
                     and s.get('rating') and s.get('stamina_cost')]
                if not v:
                    continue
                c, rt = float(np.median([a for a, _ in v])), float(np.median([b for _, b in v]))
                kind = '>' if c >= L['hi'] * 0.999 else ('<' if c <= L['lo'] * 1.001 else '=')
                obs.setdefault(key, []).append((r.get('schedule_id'), pi, kind, math.log(c / rt)))
    out = {}
    for key, v in obs.items():
        if sum(1 for o in v if o[2] == '=') < 30:
            continue
        lk = np.array([float(np.median([y for (_, p, k, y) in v if p == pi and k == '='] or [0.0])) for pi in range(3)])
        for it in range(4):
            byr = {}
            for (sid, p, k, y) in v:
                byr.setdefault(sid, []).append((k, y - lk[p]))
            uu = {sid: float(np.median([a for k, a in w if k == '='])) for sid, w in byr.items() if any(k == '=' for k, _ in w)}
            if it < 3:
                for pi in range(3):
                    fr = [y - uu[sid] for (sid, p, k, y) in v if p == pi and k == '=' and sid in uu]
                    if fr:
                        lk[pi] = float(np.median(fr))
        eq = [uu[sid] for sid in uu]
        gt = [max(a for _, a in w) for sid, w in byr.items() if sid not in uu and all(k == '>' for k, _ in w)]
        lt = [min(a for _, a in w) for sid, w in byr.items() if sid not in uu and all(k == '<' for k, _ in w)]
        mu, sd = _tobit(eq, gt, lt)
        out[key] = (lk.tolist(), float(mu), float(sd))
    return out


def _tobit(eq, gt, lt):
    """打ち切りのある正規分布の最尤（平均・sd）。eq=値そのもの / gt=これ以上 / lt=これ以下。グリッドで十分。"""
    eq, gt, lt = (np.array(v, float) for v in (eq, gt, lt))
    Phi = lambda z: 0.5 * np.vectorize(math.erfc)(-z / math.sqrt(2.0))
    best = None
    for mu in np.linspace(eq.mean() - 0.15, eq.mean() + 0.15, 61):
        for sd in np.linspace(0.02, 0.2, 37):
            ll = (-0.5 * ((eq - mu) / sd) ** 2 - math.log(sd)).sum()
            if len(gt):
                ll += np.log(np.maximum(1 - Phi((gt - mu) / sd), 1e-300)).sum()
            if len(lt):
                ll += np.log(np.maximum(Phi((lt - mu) / sd), 1e-300)).sum()
            if best is None or ll > best[0]:
                best = (ll, float(mu), float(sd))
    return best[1], best[2]


class RaceSim:
    """fit(学習レース) → predict(レース) で勝率と3連単の確率を返す。"""

    def __init__(self, spec=None, n_sim=4000, seed=1):
        self.spec = spec or oc.default_spec()
        self.scope_tbl = oc.item_scope_table(self.spec)
        self.n_sim, self.rng = n_sim, np.random.default_rng(seed)
        self.horse_sd = HORSE_SD

    def stale(self, r):
        """timeline の初期スタミナがステータスから出す値と合わない馬（採取前にステータスが変わった疑い）の名前。
        R2336 の n（記録上パワー56・実際は rating が倍）のように、日付では見分けられないものを拾う。"""
        R = self._race(r)
        if not R:
            return []
        out = []
        for row in R['rows']:
            tl = row['h'].get('timeline') or []
            a0 = tl[0].get('stamina') if tl else None
            if a0 is None:
                continue
            ok = [row['s0']] + ([math.floor(row['s0'] * row['g_m'][2])] if row['g_p'] else [])   # 勝負師が出たとき
            if min(abs(a0 - x) for x in ok) > 1.01:
                out.append(row['h'].get('name', ''))
        return out

    # ---- 1レースを「馬ごとの配列」にする（JS: simInputs と同じ計算）----
    def _race(self, r):
        dist, track = r.get('distance'), r.get('surface')
        if dist not in NSEG:
            return None
        n = sum(NSEG[dist])
        hs = [h for h in (r.get('horses') or r.get('pets') or []) if h.get('speed') is not None]
        same = oc.same_species_flags([h.get('name', '') for h in hs], [h.get('adult_key') for h in hs])
        rows = []
        for h, sm in zip(hs, same):
            pf = horse_profile(h, dist, track, self.spec, sm)
            base, fx = pf['base'], pf['fx']
            # 消費量は「区間効果を区間の割合で均した」実効ステから（stamina_budget と同じ式）
            e = dict(base)
            for pi, m in fx:
                for k, x in m.items():
                    e[k] *= 1.0 + (x - 1.0) * NSEG[dist][pi] / n
            for kind, (pm, _, _) in pf['pos'].items():     # 消費は従来どおり平均で
                for k, x in pm.items():
                    if k != 'stamina':
                        e[k] *= 1.0 + (x - 1.0) * POS_DUTY[kind]
            need, _, _ = oc.stamina_budget(e, dist)
            st = np.array([[base['speed'], base['power'], base['stamina']]] * 3)
            for pi, m in fx:
                for j, k in enumerate(('speed', 'power', 'stamina')):
                    if k in m:
                        st[pi, j] *= m[k]
            for pi, x in pf['rfx']:          # スタミナ評価（rating だけ。初期スタミナ・消費の e には入れない）
                st[pi, 2] *= x
            g = pf['gamble']
            L = oc.STAMINA_COST_LAW[dist]
            wc = np.array(oc.INTERNAL_PHASE_WEIGHTS['序盤']) * np.array(oc.INTERNAL_DIST_BALANCE[dist])
            rows.append(dict(h=h, pid=int(h.get('pet_id') or 0), st=st, craw=[float(L['c'] * (st[pi] @ wc)) for pi in range(3)], c0=need / n, cost=list(pf['cost']), s0=math.floor(pf['s_int'] * e['stamina'] / base['stamina'] + 1e-9),
                             g_p=g[0] if g else 0.0,
                             g_m=[float(g[1].get(k, 1.0)) for k in ('speed', 'power', 'stamina')] if g else [1.0] * 3,
                             p_m=[[float(pf['pos'][kd][0].get(k, 1.0)) for k in ('speed', 'power', 'stamina')]
                                  for kd in POS_KINDS],
                             p_c=[float(pf['pos'][kd][1]) for kd in POS_KINDS],
                             p_key=[pf['pos'][kd][2] for kd in POS_KINDS],
                             nz=pf['nz'], relief=pf['relief'], rec_ph=[sum(x for q, _, x in pf['rec'] if q == pi) for pi in range(3)],
                             rec_low=next(([t, x] for q, t, x in pf['rec'] if q is None), [0.0, 0.0]),
                             lowst_t=pf['lowst_t'], rocket=pf['rocket']))
        return dict(dist=dist, track=track, rows=rows)

    def inputs(self, r):
        """一致検証用: 馬ごとの [フェーズ×ステ]・1区間の消費・フェーズ別の消費倍率・初期スタミナ・勝負師。"""
        R = self._race(r)
        rows = R['rows']
        return {'dist': R['dist'], 'names': [x['h'].get('name', '') for x in rows],
                'st': [x['st'].round(9).tolist() for x in rows], 'c0': [round(x['c0'], 9) for x in rows],
                'cost': [[round(c, 9) for c in x['cost']] for x in rows], 's0': [x['s0'] for x in rows],
                'g_p': [x['g_p'] for x in rows], 'g_m': [x['g_m'] for x in rows], 'p_m': [x['p_m'] for x in rows], 'p_c': [x['p_c'] for x in rows],
                'nz': [x['nz'] for x in rows], 'relief': [x['relief'] for x in rows], 'rec_ph': [x['rec_ph'] for x in rows], 'rec_low': [x['rec_low'] for x in rows],
                'lowst_t': [x['lowst_t'] for x in rows]}

    # ---- 学習: rating の式・消費のぶれ・失速の表 ----
    def fit(self, races):
        # 翌日以降に採取したレースは、ステータスが「その時点の今」に化けている（9/10〜12 の18レース）
        races = merge25_races([r for r in races if str(r.get('harvested_at', ''))[:10] <= str(r.get('race_date', ''))])
        # stale() で学習から外す版は前向き228Rで 3連単LL +0.010±0.003 と悪化（8月後半の28Rが減るため）→ 見張りの警告だけに使う
        X = {(d, pi): [] for d in NSEG for pi in range(3)}
        Y = {(d, pi): [] for d in NSEG for pi in range(3)}
        cr, fq, crg, crn = [], [], {}, []
        rkx = {0: [], 1: []}       # 順位の効き（馬どうし）: (c0 からのずれ, 順位の割合, log 頭数)
        for r in races:
            R = self._race(r)
            if not R:
                continue
            ph_of = np.repeat(np.arange(3), NSEG[R['dist']])
            for row in R['rows']:
                tl = row['h'].get('timeline') or []
                if len(tl) < 5:
                    continue
                pm = np.array(row['p_m'])
                has = [j for j in range(len(POS_KINDS)) if (pm[j] != 1.0).any()]
                for pi, ph in enumerate(PH_TL):
                    seg = [s for s in tl[1:] if s.get('phase') == ph and s.get('rating')]
                    x = row['st'][pi]
                    if has:     # 位置効果持ちは「発動の組み合わせ」ごとに分け、発動なし → なければ最多の組で当てる
                        if any(s.get('activated_passives') is None for s in seg):
                            continue
                        grp = {}
                        for s in seg:
                            act = set(s['activated_passives'])
                            grp.setdefault(tuple(j for j in has if row['p_key'][j] & act), []).append(s)
                        if not grp:
                            continue
                        g = () if () in grp else max(grp, key=lambda t: len(grp[t]))
                        seg = grp[g]
                        for j in g:
                            x = x * pm[j]
                    v = [s['rating'] for s in seg]
                    if v:
                        X[(R['dist'], pi)].append(x)
                        Y[(R['dist'], pi)].append(float(np.median(v)))
                if COST_DYNAMIC and not row['g_p']:
                    # レースの乱数 = 消費 ÷ 消費倍率 ÷ クランプ前の値（発動中の区間は使わない）。
                    # 全区間が上限（下限）に張り付いた馬は「乱数はこれ以上（以下）」としか分からないので、打ち切りとして最尤で当てる
                    L = oc.STAMINA_COST_LAW[R['dist']]
                    obs = [(s['stamina_cost'] / row['cost'][PH_TL.index(s['phase'])], row['craw'][PH_TL.index(s['phase'])])
                           for s in tl[1:] if s.get('stamina_cost') and s.get('activated_passives') == [] and s.get('phase') in PH_TL]
                    free = [math.log(v / r_) for v, r_ in obs if L['lo'] * 1.001 < v < L['hi'] * 0.999]
                    if free:
                        cr.append(('=', float(np.median(free))))
                    elif obs and all(v >= L['hi'] * 0.999 for v, _ in obs):
                        cr.append(('>', math.log(L['hi'] / max(r_ for _, r_ in obs))))
                    elif obs and all(v <= L['lo'] * 1.001 for v, _ in obs):
                        cr.append(('<', math.log(L['lo'] / min(r_ for _, r_ in obs))))
                else:
                    cs = [s['stamina_cost'] for s in tl[1:] if s.get('stamina_cost')]
                    cexp = row['c0'] * np.mean([row['cost'][pi] for pi in ph_of])
                    if cs and cexp > 0 and not row['g_p']:
                        cr.append(math.log(np.mean(cs) / cexp))
                        crg.setdefault(r.get('schedule_id'), []).append(cr[-1])
                        crn.append(math.log(len(R['rows'])))
                if not row['g_p'] and len(R['rows']) > 1:
                    Lw = oc.STAMINA_COST_LAW[R['dist']]
                    for kk in range(1, len(tl)):
                        p_ = tl[kk]
                        if p_.get('phase') not in PH_TL or p_.get('start_rank') is None or p_.get('activated_passives'):
                            continue
                        if kk > 1 and tl[kk - 1].get('phase') == p_['phase']:
                            continue
                        c_ = p_.get('stamina_cost')
                        if not c_ or not (Lw['lo'] * 1.001 < c_ < Lw['hi'] * 0.999):
                            continue
                        pi_ = PH_TL.index(p_['phase'])
                        rkx[min(pi_, 1)].append((math.log(c_ / (row['c0'] * row['cost'][pi_])),
                                                 (p_['start_rank'] - 1) / (len(R['rows']) - 1), math.log(len(R['rows']))))
                s0, nn = tl[0].get('stamina'), len(tl) - 1
                for k in range(1, len(tl)):
                    a, c, f = tl[k - 1].get('stamina'), tl[k].get('stamina_cost'), tl[k].get('fatigue_modifier')
                    if None not in (a, c, f, s0) and c > 0 and s0 > 0:
                        fq.append(((a - c * (nn - k + 1)) / s0, f))   # この先の消費を引いた見込みの余り / 初期
        self.W = {}
        for key in X:
            A, y = np.array(X[key]), np.array(Y[key])
            if len(y) < 20:
                self.W[key] = (np.array([1.0, 1.0, 1.0]) / 3, 0.0)
                continue
            A1 = np.hstack([A, np.ones((len(A), 1))])
            w, *_ = np.linalg.lstsq(A1, y, rcond=None)
            ok = np.abs(np.log(np.maximum(A1 @ w, 1.0) / y)) < 0.15   # 勝負師の発動・採取ミスを外して当て直す
            w, *_ = np.linalg.lstsq(A1[ok], y[ok], rcond=None)
            self.W[key] = (w[:3], float(w[3]))
        if COST_DYNAMIC:
            self.cost_mu, self.cost_sd = _tobit([x for t, x in cr if t == '='], [x for t, x in cr if t == '>'],
                                                [x for t, x in cr if t == '<'])
        else:
            self.cost_mu, self.cost_sd = float(np.mean(cr)), float(np.std(cr))
            # レース共通ぶんと馬ごとぶんに分ける（同じレースの馬どうしのばらつき = 馬ごと）
            self.cost_mu_n = 0.0
            if COST_FIELD and len(set(crn)) > 1:   # 少頭数ほど消費が少ない（3頭 −13% / 8頭以上 −5%）。log(頭数) で引く
                self.cost_mu_n, self.cost_mu = (float(v) for v in np.polyfit(crn, cr, 1))
                self.cost_sd = float(np.std(np.array(cr) - (self.cost_mu + self.cost_mu_n * np.array(crn))))
            g = [v for v in crg.values() if len(v) >= 3]
            wv = float(np.mean([np.var(v, ddof=1) for v in g])) if g else self.cost_sd ** 2
            self.cost_sd_h = math.sqrt(min(wv, self.cost_sd ** 2)) * COST_SD_H_K
            self.cost_sd_r = math.sqrt(max(self.cost_sd ** 2 - wv, 0.0))
        # 疲労補正は「残りの区間を走り切ったときの見込みの余り ÷ 初期スタミナ」でほぼ決まる
        # （timeline 39,630区間: 相関0.82。余りが多いほど最大 +3%、足りないと 0.65 まで落ちる）。
        # 2026/10/07 まで「残り ÷ 1区間の消費」で引いていて、余りの +0〜3% を全部 1.0 に潰していた
        # （R2628: スタミナ118 のはなこ を 5% と見て、lv に 95% を付けて外した）。
        fq = np.array(fq)
        edges = [-9, -1, -.5, -.3, -.2, -.1, -.05, 0, .05, .1, .15, .2, .3, .4, .6, 9]
        bins = [(fq[:, 0] >= lo) & (fq[:, 0] < hi) for lo, hi in zip(edges[:-1], edges[1:])]
        self.FQX = np.array([fq[m, 0].mean() for m in bins if m.any()])
        self.FQY = np.array([fq[m, 1].mean() for m in bins if m.any()])
        rb = []
        for grp in (0, 1):
            v = np.array(rkx[grp]) if rkx[grp] else np.zeros((0, 3))
            if len(v) > 50:
                A = np.c_[v[:, 1] - v[:, 1].mean(), v[:, 2] - v[:, 2].mean()]
                w_, *_ = np.linalg.lstsq(A, v[:, 0] - v[:, 0].mean(), rcond=None)
                rb.append(float(-w_[0]))
            else:
                rb.append(0.0)
        self.rank_beta = tuple(rb) if RANK_COST else (0.0, 0.0)
        self.rc = _fit_rc(races) if RC_COST else {}
        return self

    def _pas_special(self):
        """説明文で扱いが決まるパッシブ（回復・疲労の軽減・乱数）を JS に渡す（JS は説明文を持たない）。"""
        out = {}
        for p, sp in self.spec.items():
            d = sp.get('desc') or ''
            mm = _REC_PH_RE.search(d) if FIX_REC else None
            if mm:
                out[p] = {'rec': [_phase_idx(mm.group(1)), 1.0, float(mm.group(2)) / 100.0]}
                continue
            mm = _REC_LOW_RE.search(d) if FIX_REC else None
            if mm:
                out[p] = {'rec': [-1, float(mm.group(1)) / 100.0, float(mm.group(2)) / 100.0]}
                continue
            if FIX_REC and sp.get('scope') == 'variance':
                out[p] = {'nz': float(sp.get('sigma_mult') or 1.0)}
                continue
            mm = _RELIEF_RE.search(d) if FIX_RELIEF else None
            if mm:
                out[p] = {'relief': 1.0 - float(mm.group(1)) / 100.0}
        return out

    def _pos_passives(self):
        """位置で決まるパッシブ（JS は説明文を持たないので、種類・消費倍率・残りの倍率をここで渡す）。"""
        out = {}
        for p, sp in self.spec.items():
            desc = sp.get('desc') or ''
            kind = _pos_kind(desc)
            if kind and sp.get('mult'):
                m, cm = dict(sp['mult']), 1.0
                mm = _CONS_RE.search(desc)
                if mm:
                    x = float(mm.group(1)) / 100.0
                    cm = (1.0 - x) if mm.group(2) == '減少' else (1.0 + x)
                    m.pop('stamina', None)
                if 'スタミナ消費も増加' in desc:
                    cm *= LEAD_COST_UP
                out[p] = {'kind': kind, 'cost': cm, 'mult': {k: float(v) for k, v in m.items()}}
        return out

    def export(self):
        """model.json の sim（JS の simRace が読む）。"""
        return {'nseg': {d: list(v) for d, v in NSEG.items()},
                'w': {d: [[float(x) for x in self.W[(d, pi)][0]] + [float(self.W[(d, pi)][1])]
                          for pi in range(3)] for d in NSEG},
                'cost_mu': self.cost_mu, 'cost_sd': self.cost_sd,
                'cost_sd_r': self.cost_sd_r if COST_COMMON else 0.0, 'cost_mu_n': self.cost_mu_n,
                'cost_sd_h': self.cost_sd_h if COST_COMMON else self.cost_sd,
                'fqx': [float(x) for x in self.FQX], 'fqy': [float(x) for x in self.FQY],
                'fat_c': FAT_C if FAT_EXACT else None, 'cost_exact': bool(COST_EXACT and FAT_EXACT),
                'v_exp': V_EXP, 'f_exp': F_EXP, 'seg_noise': SEG_NOISE, 'seg_uni': SEG_UNI, 'horse_sd': self.horse_sd,
                'horse_in_race': HORSE_IN_RACE,
                'n_sim': self.n_sim, 'lowst_labels': sorted(LOWST_LABELS), 'lead_labels': sorted(LEAD_LABELS),
                'lead_duty': LEAD_DUTY, 'lowst_duty': LOWST_DUTY, 'lowst_t': LOWST_T,
                'rank_beta': list(getattr(self, 'rank_beta', (0.0, 0.0))),
                'rc': {f'{d_}|{g_}': list(v[0]) + [v[1], v[2]] for (d_, g_), v in getattr(self, 'rc', {}).items()},
                'rc_h': RC_HORSE_SD,
                'cost_passives': {k: [v[0], v[1]] for k, v in COST_PASSIVES.items()}, 'gamble': GAMBLE,
                # JS は一様乱数を持たないので、勝負師の抽選は「正規乱数 < この値」で行う（確率は同じ）
                'tri_calib': list(TRI_CALIB),
                'gamble_z': NormalDist().inv_cdf(float((self.spec.get(GAMBLE) or {}).get('duty', 0.05))),
                'pos_kinds': [k for k in POS_KINDS if k in POS_DYNAMIC], 'pos_duty': POS_DUTY,
                'pos_passives': self._pos_passives(), 'new_pos': sorted(NEW_POS),
                'pas_special': self._pas_special(), 'fix_ls': FIX_LS, 'cost_mode': COST_MODE,
                'lead_cost_up': LEAD_COST_UP, 'duel_m': DUEL_M, 'solo_m': SOLO_M, 'seg_m': SEG_M}

    # ---- 予測 ----
    def predict(self, r, seed=None, detail=False):
        """→ (勝率[H], 3連単 {(i,j,k): 確率}, 馬名リスト)。detail=True なら答え合わせ用の内訳も返す（race_review.py）。"""
        R = self._race(r)
        rows, d = R['rows'], R['dist']
        rng = self.rng if seed is None else np.random.default_rng(seed)   # 比較は同じ乱数で
        H, NS, ns = len(rows), self.n_sim, NSEG[d]
        n = sum(ns)
        ph_of = np.repeat(np.arange(3), ns)
        mu = self.cost_mu + getattr(self, 'cost_mu_n', 0.0) * math.log(H)
        if COST_COMMON:   # レース共通の乱数 ＋ 馬ごとの乱数（全頭が同時にバテる・余るレースを出す）
            rf = np.exp(mu + self.cost_sd_r * rng.standard_normal((NS, 1))
                        + self.cost_sd_h * rng.standard_normal((NS, H)))
        else:
            rf = np.exp(mu + self.cost_sd * rng.standard_normal((NS, H)))   # レースの消費の乱数
        L = oc.STAMINA_COST_LAW[d]
        wc = np.array(oc.INTERNAL_PHASE_WEIGHTS['序盤']) * np.array(oc.INTERNAL_DIST_BALANCE[d]) * L['c']
        craw = np.array([x['craw'] for x in rows])                            # H×フェーズ（クランプ前・倍率なし）
        c0v = np.array([x['c0'] for x in rows])[None, :]
        c = rf * c0v                                                          # 従来（COST_MODE='old'）
        cm = np.array([[x['cost'][pi] for pi in ph_of] for x in rows])       # H×区間
        rem = np.cumsum(cm[:, ::-1], 1)[:, ::-1]                              # その区間から最後までの消費倍率の和
        st = np.stack([x['st'] for x in rows])                               # H×3フェーズ×3ステ
        gm = np.array([x['g_m'] for x in rows])
        pm = np.array([x['p_m'] for x in rows])                              # H×種類×3ステ
        pc = np.array([x['p_c'] for x in rows])                              # H×種類
        has = [(j, ((pm[:, j] != 1.0).any(1) | (pc[:, j] != 1.0))[None, :]) for j in range(len(POS_KINDS))]
        has = [(j, m) for j, m in has if m.any()]
        tb = rng.random((NS, H))                                             # 0m の同着の並び（12/07〜 ランダム。それまでは pet_id 順）
        # 先頭の間の効果（首位の呪い 12/07〜・王冠過給「25m以降」）は 25m から判定する
        curse = np.array([bool(x['p_key'][POS_KINDS.index('lead')]) for x in rows])
        rk = np.array([x['rocket'] for x in rows])
        # 先頭の間の効果（首位の呪い・王冠過給）かロケットスタート（12/10 23時〜）の持ち馬がいれば最初の100mを 0〜25m / 25〜100m に分ける
        # （どちらも 25m から。timeline にも持ち馬がいるレースだけ 25m の行が入る）
        steps = ([(0, 0.0, 0.25), (0, 0.25, 0.75)] if curse.any() or (rk != 1.0).any() else [(0, 0.0, 1.0)]) + [(k, float(k), 1.0) for k in range(1, n)]
        st0 = st[:, 0, :] / np.c_[rk, np.ones(H), np.ones(H)]               # 0〜25m（ロケットスタートなし）
        on = rng.random((NS, H)) < np.array([x['g_p'] for x in rows])[None, :]   # 勝負師の抽選
        s = np.array([x['s0'] for x in rows], float)[None, :].repeat(NS, 0)
        s1 = np.array([math.floor(x['s0'] * x['g_m'][2]) for x in rows], float)[None, :].repeat(NS, 0)
        s = np.where(on, s1, s)
        S0 = np.maximum(s.copy(), 1.0)
        T = np.zeros((NS, H))
        dt = np.ones((NS, H))
        hz = np.exp(self.horse_sd * rng.standard_normal((NS, H))) if (self.horse_sd and HORSE_IN_RACE) else 1.0
        nzv = np.array([x['nz'] for x in rows])[None, :]                    # 乱数幅を狭める装備
        rph = np.array([x['rec_ph'] for x in rows])                           # H×フェーズ: 突入時の回復率
        rlt, rlx = (np.array([x['rec_low'][i] for x in rows])[None, :] for i in (0, 1))
        rl_used = np.zeros((NS, H), bool)
        if detail:
            ph_dt, act, fmin = np.zeros((3, NS, H)), [{}, {}, {}], np.full((NS, H), 9.0)
        relv = np.array([x['relief'] for x in rows])[None, :]
        rank_prev = None
        lst_tv = np.array([x['lowst_t'] for x in rows])[None, :]
        rcp = getattr(self, 'rc', {}).get((d, _rc_group(H))) if RC_COST else None
        if rcp:   # レースの乱数（全フェーズ共通）＋馬ごとのぶれ
            rc_lk = np.array(rcp[0])
            rc_u = rcp[1] + rcp[2] * rng.standard_normal((NS, 1)) + RC_HORSE_SD * rng.standard_normal((NS, H))
        last_drop = np.full((NS, H), -10)
        low_at = np.zeros((3, NS, H), bool)                                  # フェーズの始めに下位半分だったか
        rmul = np.ones((NS, H))
        rb = getattr(self, 'rank_beta', (0.0, 0.0))
        ln = 1.0
        for q, (k, x0, ln_) in enumerate(steps):
            pi, ln_prev, ln = ph_of[k], ln, ln_
            if not rcp and RANK_COST and H > 1 and (k == 0 or ph_of[k - 1] != pi) and rb[min(pi, 1)]:
                # フェーズの始めの順位で、そのフェーズの消費が決まる（先頭ほど多い）。同位置は pet_id 順
                rk_ = np.empty((NS, H), int)
                np.put_along_axis(rk_, np.lexsort((tb, T), axis=1),
                                  np.broadcast_to(np.arange(H), (NS, H)), 1)
                rmul = np.exp(rb[min(pi, 1)] * (0.5 - rk_ / (H - 1)))
            if k > 0 and ph_of[k - 1] != pi and rph[:, pi].any():          # 「中盤突入時にスタミナを3%回復」
                s = np.minimum(s + S0 * rph[None, :, pi], S0)
            if rlx.any():                                                    # 「残りスタミナ20%以下で一度だけ4%回復」
                hit = ~rl_used & (rlx > 0) & (s <= S0 * rlt)
                s = np.where(hit, np.minimum(s + S0 * rlx, S0), s)
                rl_used |= hit
            if COST_DYNAMIC:
                c = np.clip(rf * craw[None, :, pi], L['lo'], L['hi'])        # 見込みの余りはこの区間の消費で引く
            elif COST_MODE in ('clamp', 'clampdyn'):
                c = np.clip(rf * c0v, L['lo'], L['hi'])
            if FAT_EXACT:
                x = s / (FAT_C[d] * (n - x0))
                f = np.where(x >= 1.0, np.minimum(1.03, 1.0 + 0.02 * (x - 1.0)), np.maximum(0.65, 0.65 + 0.35 * x))
            else:
                f = np.interp((s - c * rem[None, :, k]) / S0, self.FQX, self.FQY)
            f = np.where(f < 1.0, 1.0 - (1.0 - f) * relv, f)
            mult = np.where(on[:, :, None], gm[None, :, :], 1.0)            # NS×H×3
            cmul = np.ones((NS, H))
            if has:   # 位置効果: 区間の始めの位置で判定（時間差 × 自分の速さで m に直す）
                spd = SEG_M * ln_prev / dt
                # 同じ位置（スタート直後は全頭 0m）の並びは 12/07 からランダム（それまでは pet_id 順だった）
                o = np.lexsort((tb, T), axis=1)
                lead_t = np.take_along_axis(T, o[:, :1], 1)
                second = np.take_along_axis(T, o[:, 1:2], 1) if H > 1 else np.full((NS, 1), np.inf)
                is_lead = np.arange(H)[None, :] == o[:, :1]
                behind = np.where(is_lead, second - T, 0.0)                    # 先頭のときの2位との差
                if H > 1:
                    o = np.argsort(T, 1)
                    g = np.diff(np.take_along_axis(T, o, 1), axis=1)
                    near = np.empty_like(T)
                    np.put_along_axis(near, o, np.minimum(np.pad(g, ((0, 0), (1, 0)), constant_values=np.inf),
                                                          np.pad(g, ((0, 0), (0, 1)), constant_values=np.inf)), 1)
                else:
                    near = np.full((NS, H), np.inf)
                rank = np.empty((NS, H), int)                                  # 0 = 先頭（同位置は pet_id 順）
                np.put_along_axis(rank, np.lexsort((tb, T), axis=1),
                                  np.broadcast_to(np.arange(H), (NS, H)), 1)
                lower = rank + 1 > H / 2.0
                if rank_prev is not None:
                    last_drop = np.where(rank > rank_prev, q, last_drop)
                rank_prev = rank
                if k == 0 or ph_of[k - 1] != pi:
                    low_at[pi] = lower
                cond = {'duel': near * spd <= DUEL_M,
                        'king': ~is_lead & ((T - lead_t) * spd <= DUEL_M),
                        'lead': is_lead & ~curse[None, :] if (q == 0 and len(steps) > n) else is_lead,   # 呪いは 0m では判定しない
                        'solo': is_lead & (behind * spd >= SOLO_M),
                        'lone': near * spd >= SOLO_M,
                        'low': lower,
                        'over1': last_drop == q,
                        'over2': last_drop >= q - 1,
                        'hold1': low_at[1] if pi == 1 else np.zeros((NS, H), bool),
                        'hold2': low_at[2] if pi == 2 else np.zeros((NS, H), bool),
                        'lowst': s <= lst_tv * S0}
                for j, hm in has:
                    a_ = hm & cond[POS_KINDS[j]]
                    if detail:
                        act[pi][POS_KINDS[j]] = act[pi].get(POS_KINDS[j], 0) + a_.mean(0) * ln
                    mult = mult * np.where(a_[:, :, None], pm[None, :, j, :], 1.0)
                    cmul = cmul * np.where(a_, pc[None, :, j], 1.0)
            stp = st0 if (q == 0 and len(steps) > n) else st[:, pi, :]
            rr = np.maximum(np.einsum('nhj,hj->nh', mult, stp * self.W[(d, pi)][0][None, :])
                            + self.W[(d, pi)][1], 1.0)
            nse = (1 + SEG_UNI * nzv * (2 * rng.random((NS, H)) - 1)) if SEG_UNI else 1 / (1 + SEG_NOISE * nzv * rng.standard_normal((NS, H)))
            dt = hz / (rr ** V_EXP * f ** F_EXP) * nse * (rr ** V_EXP).mean(1, keepdims=True) * ln   # 場の平均 rating 比 × 区間の長さ（JS と同じ順）
            T += dt
            if detail:
                ph_dt[pi] += dt
                fmin = np.minimum(fmin, f)
            if COST_EXACT and FAT_EXACT:                                     # ゲームの式（場の平均 rating 比・clamp）
                c = np.clip(FAT_C[d] * rr / rr.mean(1, keepdims=True), L['lo'], L['hi'])
            elif rcp:                                                        # 消費はこの区間の rating に比例（発動中の効果込み）
                c = np.clip(np.exp(rc_lk[pi] + rc_u) * rr, L['lo'], L['hi'])
            elif COST_DYNAMIC:                                               # 発動中の効果で上がった実効ステぶん消費も増える
                c = np.clip(rf * np.einsum('nhj,hj->nh', mult, st[:, pi, :] * wc[None, :]), L['lo'], L['hi'])
            elif COST_MODE == 'clampdyn':
                c = np.clip(rf * c0v * np.einsum('nhj,hj->nh', mult, st[:, pi, :] * wc[None, :]) / craw[None, :, pi] * rmul,
                            L['lo'], L['hi'])
            s = s - c * cm[None, :, k] * cmul * ln
        if self.horse_sd and not HORSE_IN_RACE:      # 1レース1頭ごとの調子のぶれ（区間の乱数だけでは自信過剰になる）
            T *= np.exp(self.horse_sd * rng.standard_normal((NS, H)))
        order = np.argsort(T, 1)
        win = np.bincount(order[:, 0], minlength=H) / NS
        tri = {}
        if H >= 3:
            keys, cnt = np.unique(order[:, :3], axis=0, return_counts=True)
            tri = {tuple(map(int, k_)): v_ / NS for k_, v_ in zip(keys, cnt)}
        names = [x['h'].get('name', '') for x in rows]
        if detail:
            info = dict(ph_dt=np.median(ph_dt, 1), s_end=np.median(s, 0), fat_min=np.median(fmin, 0),
                        act=[{kd: v / ns[pi] for kd, v in a.items()} for pi, a in enumerate(act)],
                        rating=[[float(max(x['st'][pi] @ self.W[(d, pi)][0] + self.W[(d, pi)][1], 1.0)) for pi in range(3)]
                                for x in rows], s0=[x['s0'] for x in rows])
            return win, tri, names, info
        return win, tri, names


if __name__ == '__main__':      # 動作確認: 最後の日より前で学習 → 最後のレースを予想
    import json, os
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'races.jsonl')
    raw = [json.loads(l) for l in open(path, encoding='utf-8') if l.strip()]
    raw = [r for r in raw if r.get('race_date', '') >= '2026-08-20' and r.get('distance') in NSEG]
    last = raw[-1]
    sim = RaceSim(n_sim=2000).fit([r for r in raw if r['race_date'] < last['race_date']])
    win, tri, names = sim.predict(last, seed=1)
    assert len(win) == len(names) and abs(win.sum() - 1) < 1e-9 and abs(sum(tri.values()) - 1) < 1e-9
    # 初期スタミナ（倍率ごとに切り捨て）が timeline の実測と合うか（2026/10/22 時点 98.7%）
    chk = [(x['s0'], x['h']['timeline'][0]['stamina']) for r_ in raw[-120:] if r_.get('harvested_at', '')[:10] == r_['race_date']
           for x in sim._race(r_)['rows'] if x['h'].get('timeline') and not x['g_p']]
    assert sum(a == b for a, b in chk) >= 0.95 * len(chk), sum(a == b for a, b in chk) / len(chk)
    # oasis 級10種: 固有スキルと追加効果がそれぞれ正しい場所に入るか
    base = dict(speed=100.0, power=100.0, stamina=100.0)
    def pf(label, desc, d='長距離'):
        it = dict(effect_label=label, effect_description=desc, effect_key='unique_x')
        return horse_profile(dict(base, equipment=it), d, '芝', sim.spec, False)
    S = {lab: pf(lab, ds) for _, lab, ds in OASIS_SAMPLES}
    ok = lambda a, b: abs(a - b) < 1e-9
    assert S['楽園天翔']['fx'][0][0] == 2 and ok(S['楽園天翔']['cost'][0], 0.96), S['楽園天翔']
    assert ok(S['神樹轟臂']['pos']['duel'][0]['power'], 1.25) and ok(S['神樹轟臂']['base']['power'], 105)
    assert ok(S['原海戴冠']['pos']['lead'][0]['speed'], 1.23) and ok(S['原海戴冠']['pos']['lead'][1], 1.06 * LEAD_COST_UP)
    assert ok(S['原海戴冠']['base']['stamina'], 105) and 'stamina' not in S['原海戴冠']['pos']['lead'][0]
    assert S['永劫機律']['fx'] == [(1, {'power': 1.24})] and ok(S['永劫機律']['nz'], 0.8)
    assert ok(S['創世天駆']['pos']['lone'][0]['speed'], 1.24) and S['創世天駆']['fx'] == [(0, {'speed': 1.04})]
    assert ok(S['楽園核共鳴']['base']['power'], 109.5) and ok(S['楽園核共鳴']['cost'][2], 0.97)
    assert ok(S['聖輪転生']['pos']['low'][0]['power'], 1.16) and S['聖輪転生']['rec'] == [(1, 1.0, 0.03)]
    assert S['永劫時律']['fx'] == [(1, {'speed': 1.24})] and ok(S['永劫時律']['nz'], 0.8)
    assert ok(S['世界樹循環']['base']['stamina'], 119) and ok(S['世界樹循環']['cost'][1], 0.96)
    assert ok(S['星海反転']['pos']['lowst'][0]['speed'], 1.18) and ok(S['星海反転']['base']['speed'], 100) and S['星海反転']['rec'] == [(None, 0.2, 0.04)]
    # timeline の解析（2026/10/08）で見つけた扱い: 回復・乱数・疲労の軽減・ロングスパート・順位/追い抜かれ系
    P = lambda code, it=None: horse_profile(dict(base, passive_skill=code, equipment=it), '長距離', '芝', sim.spec, False)
    assert P('second_wind')['rec'] == [(1, 1.0, 0.08)] and ok(P('second_wind')['base']['stamina'], 100)
    assert P('emergency_recovery')['rec'] == [(None, 0.2, 0.06)]
    assert ok(P('consistency')['nz'], 0.5) and ok(P('tenacious')['relief'], 0.8)
    ls = P('long_spurt')                                   # 長距離 7/10/8: 中盤10区間のうち後ろ4区間がレースの半分以降
    assert ok(ls['cost'][1], 1 + 0.08 * 0.4) and ok(ls['cost'][2], 1.08) and (1, {'power': 1 + 0.07 * 0.4}) in [
        (q, {k: round(v, 12) for k, v in m.items()}) for q, m in ls['fx']]
    assert ok(P('closer_stance')['pos']['hold1'][0]['power'], 1.08) and ok(P('indomitable')['pos']['over1'][0]['power'], 1.08)
    dg = P(None, dict(effect_label='夜明けの護り', effect_description='序盤のスタミナ評価が4.3%上昇', effect_key='charm_dawn_guard'))
    assert dg['rfx'] == [(0, 1.043)] and ok(dg['base']['stamina'], 100) and not dg['fx']
    req = P(None, dict(effect_label='終星の鎮魂歌', effect_description='終盤で下位半分ならパワーが26.1%上昇', effect_key='unique_last_requiem'))
    assert ok(req['pos']['hold2'][0]['power'], 1.261) and not req['fx']
    # 先頭の判定（同じ位置なら pet_id の小さい馬が前）: R2257 はスタートで先頭を取った首位の呪いのおいらが逃げ切った
    r2257 = next((r for r in raw if r['schedule_id'] == 2257), None)
    if r2257:
        w2, _, n2 = sim.predict(r2257, seed=1)
        assert n2[int(np.argmax(w2))] == 'おいら', dict(zip(n2, w2.round(2)))
    print(f"R{last['schedule_id']} OK:", ', '.join(f'{n} {p:.0%}' for n, p in
                                                     sorted(zip(names, win), key=lambda t: -t[1])[:3]))
