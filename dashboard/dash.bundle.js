/* おあしすっち ダッシュボード（ブックマークレット版・dashboard/index.html から自動生成）*/
(()=>{window.__OASIS_MODEL={"core_version":"3.62.1","trained_at":"2026-12-11T13:09:30","n_races":613,"date_min":"2026/08/20","date_max":"2026/12/10","race_spearman":0.9627471599187366,"top1_acc":0.8450244698205547,"passive_counts":{"スピード大アップ":2394,"スピードスター":2628,"短距離得意":197,"ロケットスタート":46,"ロングスパート":17,"芝得意":52,"スピード小アップ":42,"ダート得意":89,"スタミナ大アップ":341,"長距離得意":1165,"パワー大アップ":472,"独走態勢":32,"脳筋":2100,"競り合い":19,"マイル得意":177,"パワー小アップ":30,"二の脚":11,"勝負師":118,"マイペース":277,"器用貧乏":43,"同族嫌悪":63,"安定感":33,"中距離得意":921,"不屈":4,"省エネ走法":22,"差しの構え":14,"セカンドウインド":10,"末脚":47,"ペース配分":6,"追い込み":25,"粘り腰":24,"緊急回復":27,"スタミナ小アップ":27,"逃げの心得":11,"中盤加速":12},"train_conditions":["不調","好調","普通"],"coef":{"短距離:切片":-0.2283983842,"短距離:log(R)":1.0755871686,"短距離:lin(SP)":-0.1064807141,"短距離:lin(PW)":-0.0275336137,"短距離:lin(ST)":0.2394765253,"マイル:切片":0.0106208422,"マイル:log(R)":1.0658455213,"マイル:lin(SP)":-0.0645489999,"マイル:lin(PW)":-0.0273777974,"マイル:lin(ST)":0.1967030811,"中距離:切片":0.0403334756,"中距離:log(R)":1.0814479262,"中距離:lin(SP)":-0.1042673636,"中距離:lin(PW)":-0.0882920743,"中距離:lin(ST)":0.1774746738,"長距離:切片":0.1774440664,"長距離:log(R)":1.0871374037,"長距離:lin(SP)":-0.0819853956,"長距離:lin(PW)":-0.0680270779,"長距離:lin(ST)":0.1469689506,"スタミナ余り":-0.0249075783,"スタミナ不足":-0.0992987586,"好調":0.0,"不調":0.0,"粘り腰":-0.011359837,"粘り腰×短距離":0.0655906688,"粘り腰×マイル":0.038425221,"粘り腰×中距離":0.0616137541,"粘り腰×長距離":-0.1713095624},"intercept":-6.255928423033655,"race_sigma":0.01268,"tri_sigma":0.01372,"spec":{"スピードスター":{"mult":{"speed":1.35,"stamina":0.9},"scope":"always","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"脳筋":{"mult":{"power":1.35,"speed":0.9},"scope":"always","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"マイペース":{"mult":{"stamina":1.35,"power":0.9},"scope":"always","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"器用貧乏":{"mult":{"speed":1.05,"power":1.05,"stamina":1.05},"scope":"always","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"スピード大アップ":{"mult":{"speed":1.25},"scope":"always","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"パワー大アップ":{"mult":{"power":1.25},"scope":"always","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"スタミナ大アップ":{"mult":{"stamina":1.25},"scope":"always","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"スピード小アップ":{"mult":{"speed":1.15},"scope":"always","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"パワー小アップ":{"mult":{"power":1.15},"scope":"always","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"スタミナ小アップ":{"mult":{"stamina":1.15},"scope":"always","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"勝負師":{"mult":{"speed":1.25,"power":1.25,"stamina":1.25},"scope":"conditional","scope_arg":null,"duty":0.05,"sigma_mult":1.0},"同族嫌悪":{"mult":{"speed":1.2,"power":1.2,"stamina":1.2},"scope":"same_species","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"芝得意":{"mult":{"speed":1.1,"power":1.1,"stamina":1.1},"scope":"aptitude","scope_arg":"芝","duty":1.0,"sigma_mult":1.0},"ダート得意":{"mult":{"speed":1.1,"power":1.1,"stamina":1.1},"scope":"aptitude","scope_arg":"ダート","duty":1.0,"sigma_mult":1.0},"短距離得意":{"mult":{"speed":1.15,"power":1.15,"stamina":1.15},"scope":"aptitude","scope_arg":"短距離","duty":1.0,"sigma_mult":1.0},"マイル得意":{"mult":{"speed":1.15,"power":1.15,"stamina":1.15},"scope":"aptitude","scope_arg":"マイル","duty":1.0,"sigma_mult":1.0},"中距離得意":{"mult":{"speed":1.15,"power":1.15,"stamina":1.15},"scope":"aptitude","scope_arg":"中距離","duty":1.0,"sigma_mult":1.0},"長距離得意":{"mult":{"speed":1.15,"power":1.15,"stamina":1.15},"scope":"aptitude","scope_arg":"長距離","duty":1.0,"sigma_mult":1.0},"ロケットスタート":{"mult":{"speed":1.12},"scope":"phase","scope_arg":"序盤","duty":0.287,"sigma_mult":1.0},"中盤加速":{"mult":{"power":1.1},"scope":"phase","scope_arg":"中盤","duty":0.4,"sigma_mult":1.0},"末脚":{"mult":{"power":1.12},"scope":"phase","scope_arg":"終盤","duty":0.315,"sigma_mult":1.0},"二の脚":{"mult":{"speed":1.08},"scope":"phase","scope_arg":"中盤","duty":0.153,"sigma_mult":1.0},"ロングスパート":{"mult":{"power":1.07,"stamina":0.92},"scope":"phase","scope_arg":"終盤","duty":0.488,"sigma_mult":1.0},"ペース配分":{"mult":{"speed":0.95,"stamina":1.15},"scope":"phase","scope_arg":"序盤","duty":0.29,"sigma_mult":1.0},"逃げの心得":{"mult":{"speed":1.08,"power":1.08,"stamina":0.9504},"scope":"phase","scope_arg":"序盤","duty":0.287,"sigma_mult":1.0},"差しの構え":{"mult":{"power":1.08},"scope":"conditional","scope_arg":"中盤","duty":0.271,"sigma_mult":1.0},"追い込み":{"mult":{"power":1.12},"scope":"conditional","scope_arg":"終盤","duty":0.254,"sigma_mult":1.0},"競り合い":{"mult":{"power":1.06},"scope":"conditional","scope_arg":null,"duty":0.655,"sigma_mult":1.0},"独走態勢":{"mult":{"stamina":1.06},"scope":"conditional","scope_arg":null,"duty":0.0,"sigma_mult":1.0},"不屈":{"mult":{"power":1.08},"scope":"conditional","scope_arg":null,"duty":0.065,"sigma_mult":1.0},"緊急回復":{"mult":{"stamina":1.06},"scope":"conditional","scope_arg":null,"duty":0.037,"sigma_mult":1.0},"セカンドウインド":{"mult":{"stamina":1.08},"scope":"always","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"省エネ走法":{"mult":{"stamina":1.08},"scope":"always","scope_arg":null,"duty":1.0,"sigma_mult":1.0},"安定感":{"mult":{},"scope":"variance","scope_arg":null,"duty":1.0,"sigma_mult":0.5},"粘り腰":{"mult":{},"scope":"learned","scope_arg":null,"duty":1.0,"sigma_mult":1.0}},"unspecced":["粘り腰"],"catalog":{"スピードスター":"stat","脳筋":"stat","マイペース":"stat","勝負師":"stat","器用貧乏":"stat","同族嫌悪":"stat","スピード大アップ":"stat","パワー大アップ":"stat","スタミナ大アップ":"stat","スピード小アップ":"stat","パワー小アップ":"stat","スタミナ小アップ":"stat","芝得意":"aptitude","ダート得意":"aptitude","短距離得意":"aptitude","マイル得意":"aptitude","中距離得意":"aptitude","長距離得意":"aptitude","ロケットスタート":"phase","二の脚":"phase","独走態勢":"phase","不屈":"phase","ロングスパート":"phase","追い込み":"phase","中盤加速":"phase","競り合い":"phase","省エネ走法":"phase","差しの構え":"phase","緊急回復":"phase","安定感":"phase","粘り腰":"phase","セカンドウインド":"phase","逃げの心得":"phase","ペース配分":"phase","末脚":"phase"},"code_map":{"speed_star":"スピードスター","muscle_head":"脳筋","steady_runner":"マイペース","jack_of_all":"器用貧乏","speed_l":"スピード大アップ","power_l":"パワー大アップ","stamina_l":"スタミナ大アップ","speed_s":"スピード小アップ","power_s":"パワー小アップ","stamina_s":"スタミナ小アップ","gambler":"勝負師","same_kind_boost":"同族嫌悪","turf_specialist":"芝得意","dirt_specialist":"ダート得意","short_special":"短距離得意","mile_special":"マイル得意","middle_special":"中距離得意","long_special":"長距離得意","rocket_start":"ロケットスタート","mid_acceleration":"中盤加速","final_kick":"末脚","second_gear":"二の脚","long_spurt":"ロングスパート","pace_control":"ペース配分","front_runner":"逃げの心得","closer_stance":"差しの構え","deep_closer":"追い込み","duel_spirit":"競り合い","solo_lead":"独走態勢","indomitable":"不屈","emergency_recovery":"緊急回復","second_wind":"セカンドウインド","energy_saver":"省エネ走法","consistency":"安定感","tenacious":"粘り腰"},"aptitude_match":{"芝得意":["track","芝"],"ダート得意":["track","ダート"],"短距離得意":["dist","短距離"],"マイル得意":["dist","マイル"],"中距離得意":["dist","中距離"],"長距離得意":["dist","長距離"]},"dist_list":["短距離","マイル","中距離","長距離"],"track_list":["芝","ダート"],"variance_share":0.5,"interaction_shrink":0.5,"stamina_cost_law":{"短距離":{"c":0.0132,"lo":2.125,"hi":2.875,"n_seg":10},"マイル":{"c":0.0197,"lo":2.267,"hi":3.067,"n_seg":15},"中距離":{"c":0.03065,"lo":2.762,"hi":3.737,"n_seg":20},"長距離":{"c":0.04109,"lo":2.72,"hi":3.68,"n_seg":25}},"phase_early":[0.6,0.3,0.1],"dist_balance":{"短距離":[1.4,0.8,0.5],"マイル":[1.0,1.0,1.0],"中距離":[0.9,1.3,1.3],"長距離":[0.6,1.0,1.4]},"internal_w":{"短距離":[1.9599999999999997,0.68,0.375],"マイル":[1.4,0.85,0.75],"中距離":[1.26,1.105,0.9750000000000001],"長距離":[0.84,0.85,1.0499999999999998]},"odds_floor":1.5,"stake_unit":10000,"lead_duty_a":0.655,"lead_duty_b":0.345,"lead_stamina_cost":1.04,"trifecta_pool_seed":200000,"max_total_units":20,"max_units":20,"min_field_trifecta":8,"win_pool_seed":200000,"win_stake_unit":1000,"win_small_field_max_units":100,"win_small_field_hours":[23],"win_min_prob":0.4,"trifecta_seed_bug_active":false,"defaults":{"bankroll":1200000,"kelly_fraction":0.25,"max_risk_frac":0.1,"edge_min":0.01,"win_edge_min":0.05,"model_weight":1.0,"min_prob":0.15,"unformed_max_units":5,"unformed_p_min":0.1,"unformed_edge_min":0.3},"market_fav_min_od":1.0,"market_fav_units":1,"market_fav_p":0.5,"market_fav_max_units":8,"market_fav_ratio":1.3,"market_fav_p_max":0.85,"market_fav_max_od":1.5,"win_skip_p":0,"win_skip_od":10.0,"win_skip_ratio":0,"swap23_on":false,"swap23_min_p":0.05,"swap23_cap":0.6,"swap23_mkt_agree":0.55,"use_condition":false,"safe_p_min":0.0,"win_max_total_units":100,"win_max_units":100,"unbet_odds":1.5,"odds_step":0.01,"floor_residual_unbet":0.02,"floor_residual_real":0.1,"item_scope":{"ロケットスタート":{"scope":"phase","duty":0.287,"scope_arg":"序盤"},"中盤加速":{"scope":"phase","duty":0.4,"scope_arg":"中盤"},"末脚":{"scope":"phase","duty":0.315,"scope_arg":"終盤"},"二の脚":{"scope":"phase","duty":0.153,"scope_arg":"中盤"},"追い込み":{"scope":"conditional","duty":0.254,"scope_arg":"終盤"},"競り合い":{"scope":"conditional","duty":0.655,"scope_arg":null},"復讐刻印":{"scope":"conditional","duty":0.065,"scope_arg":null},"亡者の追走":{"scope":"conditional","duty":0.271,"scope_arg":"中盤"},"孤影の疾走":{"scope":"conditional","duty":0.101,"scope_arg":null},"血走り":{"scope":"conditional","duty":0.183,"scope_arg":null},"骨砕き":{"scope":"conditional","duty":0.183,"scope_arg":null},"王殺し":{"scope":"conditional","duty":0.175,"scope_arg":null},"首位の呪い":{"scope":"lead","duty":0.079,"scope_arg":null},"終焉加速":{"scope":"tail300","duty":0.2,"scope_arg":null},"時界超越":{"scope":"phase","duty":0.4,"scope_arg":"中盤"},"終星の鎮魂歌":{"scope":"conditional","duty":0.254,"scope_arg":"終盤"},"紅蓮点火":{"scope":"conditional","duty":0.183,"scope_arg":null},"幻界終走":{"scope":"tail300","duty":0.2,"scope_arg":null},"虚空踏破":{"scope":"conditional","duty":0.101,"scope_arg":null},"星界破砕":{"scope":"conditional","duty":0.175,"scope_arg":null},"王冠過給":{"scope":"lead","duty":0.079,"scope_arg":null},"天嵐決闘":{"scope":"conditional","duty":0.655,"scope_arg":null},"月蝕返し":{"scope":"conditional","duty":0.065,"scope_arg":null},"大地神駆":{"scope":"aptitude","duty":1.0,"scope_arg":"芝"},"時砂転移":{"scope":"phase","duty":0.4,"scope_arg":"中盤"},"芝啜り":{"scope":"aptitude","duty":1.0,"scope_arg":"芝"},"泥啜り":{"scope":"aptitude","duty":1.0,"scope_arg":"ダート"},"俊足の加護":{"scope":"always","duty":1.0,"scope_arg":null},"持久の加護":{"scope":"always","duty":1.0,"scope_arg":null},"剛力の加護":{"scope":"always","duty":1.0,"scope_arg":null},"調和の加護":{"scope":"always","duty":1.0,"scope_arg":null},"禍福の天秤":{"scope":"always","duty":1.0,"scope_arg":null},"省エネの加護":{"scope":"always","duty":1.0,"scope_arg":null},"無窮潮流":{"scope":"always","duty":1.0,"scope_arg":null},"原初共鳴":{"scope":"always","duty":1.0,"scope_arg":null},"天命看破":{"scope":"always","duty":1.0,"scope_arg":null},"軍神降臨":{"scope":"always","duty":1.0,"scope_arg":null},"深淵反転":{"scope":"conditional","duty":0.183,"scope_arg":null},"逆王の宣誓":{"scope":"conditional","duty":0.527,"scope_arg":null},"夜星の誓約":{"scope":"conditional","duty":0.527,"scope_arg":null},"終暮輪廻":{"scope":"phase","duty":0.315,"scope_arg":"終盤"},"黎明炉心":{"scope":"phase","duty":0.287,"scope_arg":"序盤"},"安定の加護":{"scope":"variance","duty":1.0,"scope_arg":null},"苦痛慣れ":{"scope":"learned","duty":1.0,"scope_arg":null},"魂継ぎ":{"scope":"conditional","duty":0.037,"scope_arg":null},"黄昏の護り":{"scope":"phase","duty":0.315,"scope_arg":"終盤"},"夜明けの護り":{"scope":"phase","duty":0.287,"scope_arg":"序盤"},"先導祈願":{"scope":"conditional","duty":0.079,"scope_arg":null},"逆境祈願":{"scope":"conditional","duty":0.527,"scope_arg":null},"禍福転倒":{"scope":"conditional","duty":0.183,"scope_arg":null},"楽園天翔":{"scope":"tail300","duty":0.2,"scope_arg":null},"神樹轟臂":{"scope":"conditional","duty":0.655,"scope_arg":null},"原海戴冠":{"scope":"lead","duty":0.079,"scope_arg":null},"永劫機律":{"scope":"phase","duty":0.4,"scope_arg":"中盤"},"創世天駆":{"scope":"conditional","duty":0.101,"scope_arg":null},"楽園核共鳴":{"scope":"always","duty":1.0,"scope_arg":null},"聖輪転生":{"scope":"conditional","duty":0.527,"scope_arg":null},"永劫時律":{"scope":"phase","duty":0.4,"scope_arg":"中盤"},"世界樹循環":{"scope":"always","duty":1.0,"scope_arg":null},"星海反転":{"scope":"conditional","duty":0.183,"scope_arg":null}},"item_key_alias":{"revenge_mark":"不屈","twilight_guard":"末脚","pain_tolerance":"粘り腰","dirt_gnaw":"ダート得意","turf_gnaw":"芝得意","soul_relay":"緊急回復","dawn_guard":"ロケットスタート","grave_chase":"差しの構え"},"sim":{"nseg":{"短距離":[3,4,3],"マイル":[4,6,5],"中距離":[6,8,6],"長距離":[7,10,8]},"w":{"短距離":[[0.837600604904138,0.23893836031042703,0.04668559468190375,0.6498752455225261],[0.6274983108752424,0.1591053799327979,0.1714726428268723,0.5933257863524033],[0.4877704277912638,0.278706446292512,0.14630318118337549,0.582373392896873]],"マイル":[[0.7174630715595581,0.35635940755966256,0.07624440787577227,0.6751503340049552],[0.5339902493773035,0.23581602535883017,0.27447403990130315,1.1335517328823308],[0.4234923506644784,0.42259054764439524,0.24149602853936078,-1.016682234460457]],"中距離":[[0.5358956347907072,0.38642572280055143,0.12507962566540354,0.7806804083838271],[0.3993687313203752,0.256610881601536,0.4482846855605193,0.9745441931768852],[0.310739271332864,0.4515285954039492,0.38310679588949786,0.906729202744251]],"長距離":[[0.3578813071253872,0.29716017145167,0.15779930736876008,0.37460037336911184],[0.2666516789551719,0.1967077451702658,0.5565324405855374,0.5505632388643533],[0.2060210169080929,0.34674796366962557,0.47643847443701987,0.5929645530671741]]},"cost_mu":-0.13128969135426552,"cost_sd":0.07609057155389733,"cost_sd_r":0.04780919797000106,"cost_mu_n":0.040908962265459495,"cost_sd_h":0.02959753228254011,"fqx":[-1.2707488923455175,-0.7551358802823451,-0.40825380522894944,-0.24278929414740005,-0.13941923358741046,-0.07901050243930328,-0.023302663551844096,0.026415543360915304,0.07515060018226837,0.12417854367466945,0.17202273977778856,0.2447252487876495,0.3433704192778149,0.49544657322790325,0.697885655123444],"fqy":[0.7122732426303856,0.7214377501352082,0.7627711884057972,0.828168547008547,0.8822926363983212,0.9240788954635107,0.98591504901284,1.0017834557771206,1.0056199621895676,1.0100525528022617,1.0123479064865382,1.0153446218848468,1.0196742609422333,1.0249945189504373,1.0299058368694012],"fat_c":{"短距離":2.5,"マイル":2.6666666666666665,"中距離":3.25,"長距離":3.2},"cost_exact":true,"v_exp":1.0,"f_exp":1.0,"seg_noise":0.0119,"seg_uni":0.015,"horse_sd":0.004,"horse_in_race":true,"n_sim":8000,"lowst_labels":["星海反転","深淵反転","禍福転倒","紅蓮点火","血走り","骨砕き"],"lead_labels":["先導祈願","原海戴冠","王冠過給","首位の呪い"],"lead_duty":0.079,"lowst_duty":0.183,"lowst_t":0.3,"rank_beta":[0.013071838492980555,0.06435946345364787],"rc":{"短距離|normal":[-4.550900506604401,-4.289178799710952,-4.097132575984212,0.03452001984176947,0.10000000000000002],"マイル|normal":[-4.32040097984072,-4.080125148336726,-3.9351462328349367,0.029048355473044768,0.08000000000000002],"中距離|normal":[-3.5993996523347374,-3.528497460641314,-3.7506839651915698,-0.00041083829438090524,0.06500000000000002],"マイル|small":[-4.562362387440182,-4.2989324109582725,-4.123709767257887,0.029484602545818736,0.07500000000000001],"長距離|normal":[-3.321244434644248,-3.4706348398060873,-3.634228245018905,0.011012871609245856,0.11000000000000003],"長距離|small":[-3.4156957516685593,-3.67733718827916,-3.8199669154926346,-0.0023843883649241615,0.14],"中距離|small":[-3.7429648363812236,-3.6745055918422866,-3.941054908565864,0.002075530932097752,0.04000000000000001],"短距離|small":[-4.782876137336857,-4.50968301326465,-4.371396588483288,0.01848936775422555,0.05500000000000001]},"rc_h":0.04,"cost_passives":{"省エネ走法":[null,0.92],"ロングスパート":["終盤",1.08],"ペース配分":["序盤",0.85],"逃げの心得":["序盤",1.12]},"gamble":"勝負師","tri_calib":[0.28,1.36],"gamble_z":-1.6448536269514726,"pos_kinds":["duel","lead","solo","lone","low","over1","over2","hold1","hold2","lowst"],"pos_duty":{"duel":0.655,"king":0.175,"lead":0.079,"solo":0.05,"lone":0.101,"low":0.527,"over1":0.065,"over2":0.107,"hold1":0.271,"hold2":0.254,"lowst":0.183},"pos_passives":{"差しの構え":{"kind":"hold1","cost":1.0,"mult":{"power":1.08}},"追い込み":{"kind":"hold2","cost":1.0,"mult":{"power":1.12}},"競り合い":{"kind":"duel","cost":1.0,"mult":{"power":1.06}},"独走態勢":{"kind":"solo","cost":0.94,"mult":{}},"不屈":{"kind":"over1","cost":1.0,"mult":{"power":1.08}}},"new_pos":["hold1","hold2","lone","low","over1","over2"],"pas_special":{"緊急回復":{"rec":[-1,0.2,0.06]},"セカンドウインド":{"rec":[1,1.0,0.08]},"安定感":{"nz":0.5},"粘り腰":{"relief":0.8}},"fix_ls":true,"cost_mode":"clampdyn","lead_cost_up":1.047,"duel_m":20.0,"solo_m":50.0,"seg_m":100.0}};window.__OASIS_DASH_EMBED=1;
const OasisModel = (() => { function effectiveStats(speed, power, stamina, passives, dist, track, M, ctx) { ctx = ctx || {}; const v = { speed: +speed, power: +power, stamina: +stamina }; for (const p of (passives || [])) { const sp = M.spec[p]; if (!sp || !sp.mult || !Object.keys(sp.mult).length) continue; if (sp.scope === 'aptitude' && sp.scope_arg !== dist && sp.scope_arg !== track) continue; if (sp.scope === 'same_species' && !ctx.same_species) continue; const duty = Math.min(Math.max(sp.duty == null ? 1 : sp.duty, 0), 1); for (const k of Object.keys(sp.mult)) { if (k in v) v[k] *= (1 + (+sp.mult[k] - 1) * duty); } } for (const k of Object.keys(v)) v[k] = Math.max(v[k], 1); return v; } const _STAT_JA = {'スピード':'speed','パワー':'power','スタミナ':'stamina','全ステータス':'all'}; const _RE_PCT = /(スピード|パワー|スタミナ|全ステータス)が[^。、%％\d]{0,6}(\d+(?:\.\d+)?)[%％](上昇|低下|アップ|ダウン)/g; const _RE_PAIR = /(スピード|パワー|スタミナ)と(スピード|パワー|スタミナ)が[^。、%％\d]{0,6}(\d+(?:\.\d+)?)[%％](上昇|低下|アップ|ダウン)/g; const _RE_ABIL = /走行能力が(\d+(?:\.\d+)?)[%％](上昇|低下)/g; const _RE_CONS = /スタミナ消費量[^。]*?(\d+(?:\.\d+)?)[%％](増加|減少)/g; const _RE_RECV = /(?:最大)?スタミナの(\d+(?:\.\d+)?)[%％]を?回復/g; const _UP = new Set(['上昇','アップ']); const _all = (re, d) => { re.lastIndex = 0; const o = []; let m; while ((m = re.exec(d))) o.push(m); return o; }; function pctMults(desc) { let d = String(desc || ''), mult = {}; const mul = (k, v) => { mult[k] = (mult[k] == null ? 1 : mult[k]) * v; }; for (const m of _all(_RE_CONS, d)) mul('stamina', m[2] === '減少' ? 1 + +m[1] / 100 : 1 - +m[1] / 100); for (const m of _all(_RE_RECV, d)) mul('stamina', 1 + +m[1] / 100); for (const m of _all(_RE_ABIL, d)) { const v = m[2] === '上昇' ? 1 + +m[1] / 100 : 1 - +m[1] / 100; for (const k of ['speed','power','stamina']) mul(k, v); } for (const m of _all(_RE_PAIR, d)) { const v = _UP.has(m[4]) ? 1 + +m[3] / 100 : 1 - +m[3] / 100; mul(_STAT_JA[m[1]], v); mul(_STAT_JA[m[2]], v); } d = d.replace(_RE_PAIR, ''); for (const m of _all(_RE_PCT, d)) { const v = _UP.has(m[3]) ? 1 + +m[2] / 100 : 1 - +m[2] / 100; for (const k of (_STAT_JA[m[1]] === 'all' ? ['speed','power','stamina'] : [_STAT_JA[m[1]]])) mul(k, v); } return mult; } function itemMult(item, M, skipped, ctx) { if (!item) return null; const label = String(item.effect_label || '').trim(); const desc = String(item.effect_description || ''); const push = () => { if (skipped) skipped.push(label || item.name || '?'); return null; }; const scopeTbl = M.item_scope || {}; const alias = (M.item_key_alias || {})[String(item.effect_key || '').replace(/^(?:gear|charm|item)_/, '')]; const c = scopeTbl[label] || scopeTbl[alias || ''] || (/常時/.test(desc) ? { scope: 'always' } : null); if (!c) return push(); if (c.scope === 'variance') { const m = desc.match(/約?(半分|\d+(?:\.\d+)?)[%％]?/); let sg = 0.5; if (m && m[1] !== '半分') sg = 1 - parseFloat(m[1]) / 100; return { _sigma: Math.max(0.05, sg) }; } if (c.scope === 'learned' || c.scope === 'same_species') return push(); let aptDuty = null; if (c.scope === 'aptitude') { const arg = c.scope_arg; if (!ctx || !arg || (arg !== ctx.dist && arg !== ctx.track)) return push(); aptDuty = 1; } const mult = pctMults(desc); if (!Object.keys(mult).length) return push(); let duty = aptDuty != null ? aptDuty : Math.min(Math.max(c.duty == null ? 1 : c.duty, 0), 1); if (c.scope === 'tail300') { const L = (M.stamina_cost_law || {})[(ctx && ctx.dist) || '']; if (L && L.n_seg) duty = 3 / L.n_seg; } const out = {}; if (c.scope === 'lead') { if (ctx && ctx.p_win != null && ctx.n_field) { const a = M.lead_duty_a == null ? 0.655 : M.lead_duty_a; const b = M.lead_duty_b == null ? 0.345 : M.lead_duty_b; duty = Math.min(1, a * ctx.p_win + b / ctx.n_field); } for (const k of Object.keys(mult)) out['_lead_' + k] = mult[k]; out._lead_duty0 = duty; } for (const k of Object.keys(mult)) out[k] = 1 + (mult[k] - 1) * duty; return out; } function leadAdjustedBase(horses, base, dist, track, M, sigma, nSim) { const idx = []; for (let i = 0; i < horses.length; i++) if (horses[i].item_lead) idx.push(i); if (!idx.length) return [base, null]; const win = simulateTrifecta(base, horseSigmas(horses, sigma, M), nSim || 20000, 42, false).win; let tot = 0; for (const w of win) tot += w; if (!(tot > 0)) return [base, null]; const n = horses.length; const a = M.lead_duty_a == null ? 0.655 : M.lead_duty_a; const b = M.lead_duty_b == null ? 0.345 : M.lead_duty_b; const hs2 = horses.map(h => Object.assign({}, h)); const notes = []; for (const i of idx) { const L = horses[i].item_lead, p = win[i] / tot; const d0 = +L.duty0 || 0, d1 = Math.min(1, a * p + b / n); for (const k of ['speed', 'power', 'stamina']) { const m = +L[k] || 1; if (m === 1) continue; hs2[i][k] = horses[i][k] * (1 + (m - 1) * d1) / (1 + (m - 1) * d0); } const lsc = M.lead_stamina_cost == null ? 1.04 : M.lead_stamina_cost; hs2[i].stamina_cost_mult = 1 + (lsc - 1) * d1; notes.push({ name: horses[i].name, p: p, d0: d0, d1: d1 }); } return [predictBase(hs2, dist, track, M), notes]; } function applyItems(h, M, skipped, ctx) { let sig = 1; for (const it of [h.equipment, h.charm]) { const m = itemMult(it, M, skipped, ctx); if (!m) continue; if (m._sigma != null) { sig *= m._sigma; continue; } if (m._lead_duty0 != null) { h.item_lead = { duty0: m._lead_duty0 }; const lsc = M.lead_stamina_cost == null ? 1.04 : M.lead_stamina_cost; h.stamina_cost_mult = 1 + (lsc - 1) * m._lead_duty0; for (const k of ['speed','power','stamina']) { if (m['_lead_' + k]) h.item_lead[k] = m['_lead_' + k]; } } for (const k of ['speed','power','stamina']) if (m[k]) h[k] = h[k] * m[k]; } h.item_sigma_mult = sig; return h; } function sigmaMultiplier(passives, M, extraMult) { let m = (extraMult == null ? 1 : +extraMult); for (const p of (passives || [])) { const sp = M.spec[p]; if (sp) m *= (sp.sigma_mult == null ? 1 : +sp.sigma_mult); } if (m === 1) return 1; const f = Math.min(Math.max(M.variance_share, 0), 1); return Math.sqrt(f * m * m + (1 - f)); } function staminaBudget(e, dist, M, costMult) { const L = (M.stamina_cost_law || {})[dist]; if (!L) return [0, 0, 0]; const w = M.phase_early, b = (M.dist_balance || {})[dist] || [1, 1, 1]; const base = e.speed * w[0] * b[0] + e.power * w[1] * b[1] + e.stamina * w[2] * b[2]; const need = Math.min(Math.max(L.c * base, L.lo), L.hi) * L.n_seg * (+costMult || 1); const have = Math.floor(e.stamina); return [need, Math.max(0, need - have), Math.max(0, have - need)]; } function rowFeatures(h, dist, track, M, ctx) { const e = effectiveStats(h.speed, h.power, h.stamina, h.passives, dist, track, M, ctx); const w = (M.internal_w || {})[dist] || [1, 1, 1]; const lr = Math.log(Math.max(w[0] * e.speed + w[1] * e.power + w[2] * e.stamina, 1)); const ln = { SP: e.speed / 100, PW: e.power / 100, ST: e.stamina / 100 }; const f = {}; for (const d of M.dist_list) { const m = (dist === d) ? 1 : 0; f[`${d}:切片`] = m; f[`${d}:log(R)`] = m * lr; for (const s of ['SP', 'PW', 'ST']) f[`${d}:lin(${s})`] = m * ln[s]; } const bud = staminaBudget(e, dist, M, (ctx && ctx.stamina_cost_mult) || 1); f['スタミナ余り'] = bud[2] / 10; f['スタミナ不足'] = 5 * bud[1] / Math.max(bud[0], 1); const cond = h.condition || '普通'; const useCond = M.use_condition !== false; f['好調'] = useCond && cond === '好調' ? 1 : 0; f['不調'] = useCond && cond === '不調' ? 1 : 0; const pset = new Set(h.passives || []); for (const p of M.unspecced) { const has = pset.has(p) ? 1 : 0; if (M.catalog[p] === 'aptitude') { const [col, val] = M.aptitude_match[p]; const ok = (col === 'track') ? (track === val) : (dist === val); f[p] = ok ? has : 0; } else { f[p] = has; for (const d of M.dist_list) { f[`${p}×${d}`] = M.interaction_shrink * has * ((dist === d) ? 1 : 0); } } } return f; } function sameSpeciesFlags(horses) { const key = h => String(h.species || String(h.name || '').replace(/\s*#\s*\d+\s*$/, '')).trim(); const cnt = {}; horses.forEach(h => { const k = key(h); cnt[k] = (cnt[k] || 0) + 1; }); return horses.map(h => cnt[key(h)] >= 2); } function predictBase(horses, dist, track, M) { const same = sameSpeciesFlags(horses); const raw = horses.map((h, i) => { const f = rowFeatures(h, dist, track, M, { same_species: same[i], stamina_cost_mult: h.stamina_cost_mult || 1 }); let s = M.intercept; for (const k of Object.keys(f)) { const c = M.coef[k]; if (c !== undefined) s += c * f[k]; } return s; }); const mean = raw.reduce((a, b) => a + b, 0) / raw.length; return raw.map(x => x - mean); } function makeRng(seed) { let s = seed >>> 0; const u32 = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; let spare = null; const g = () => { if (spare !== null) { const v = spare; spare = null; return v; } let u = 0, v = 0, sq = 0; do { u = u32() * 2 - 1; v = u32() * 2 - 1; sq = u * u + v * v; } while (sq >= 1 || sq === 0); const m = Math.sqrt(-2 * Math.log(sq) / sq); spare = v * m; return u * m; }; g.u = u32; return g; } function simulateTrifecta(base, sigmas, nSim, seed, needCombo) { const wantCombo = needCombo !== false; const n = base.length; const randn = makeRng(seed == null ? 42 : seed); const win = new Float64Array(n); const combo = new Map(); const val = new Float64Array(n); for (let it = 0; it < nSim; it++) { for (let i = 0; i < n; i++) val[i] = base[i] + randn() * sigmas[i]; let a = -1, b = -1, c = -1; for (let i = 0; i < n; i++) { const x = val[i]; if (a < 0 || x > val[a]) { c = b; b = a; a = i; } else if (b < 0 || x > val[b]) { c = b; b = i; } else if (c < 0 || x > val[c]) { c = i; } } win[a]++; if (wantCombo && n >= 3) { const k = (a * n + b) * n + c; combo.set(k, (combo.get(k) || 0) + 1); } } const winP = Array.from(win, x => x / nSim); const comboP = []; for (const [k, v] of combo) { comboP.push({ i: Math.floor(k / (n * n)), j: Math.floor(k / n) % n, k: k % n, p: v / nSim }); } comboP.sort((x, y) => y.p - x.p); return { win: winP, combo: comboP }; } function horseSigmas(horses, sigma, M) { return horses.map(h => sigma * sigmaMultiplier(h.passives, M, h.item_sigma_mult)); } function marketWinProb(odds, floor) { const raw = []; let sum = 0; for (let i = 0; i < odds.length; i++) { const o = +odds[i]; const r = (Number.isFinite(o) && o > floor) ? 1.0 / o : 0.0; raw.push(r); sum += r; } if (!(sum > 0)) return null; return raw.map(r => r / sum); } function diagnoseOddsFloor(odds, myAmounts, M) { const fl = M.odds_floor, n = odds.length; const od = [], mine = [], atFloor = [], priced = []; let mineSum = 0; for (let i = 0; i < n; i++) { const o = +odds[i]; const m = myAmounts ? +myAmounts[i] : 0; od.push(o); mine.push(Number.isNaN(m) ? 0 : m); mineSum += mine[i]; atFloor.push(Number.isFinite(o) && Math.abs(o - fl) < 1e-9); priced.push(Number.isFinite(o) && o > fl); } const out = { unbet: od.map(() => false), odds_eff: od.slice(), ambiguous: false, residual: null, messages: [] }; if (!atFloor.some(Boolean)) return out; const knownBet = atFloor.map((f, i) => f && mine[i] > 0); const cand = atFloor.map((f, i) => f && !knownBet[i]); const nanAtFloor = () => { for (let i = 0; i < n; i++) if (atFloor[i]) out.odds_eff[i] = NaN; }; const markUnbet = () => { for (let i = 0; i < n; i++) if (cand[i]) out.unbet[i] = true; }; if (!priced.some(Boolean)) { if (mineSum > 0) { out.ambiguous = true; nanAtFloor(); out.messages.push(`⚠ 全馬のオッズが下限 ${fl} のままですが、自分の購入額があるためプールは` + '空ではありません。どの馬にお金が入っているか判別できないため、' + '単勝の推奨は出しません。'); } else { markUnbet(); } return out; } let S = 0; for (let i = 0; i < n; i++) if (priced[i]) S += 1.0 / od[i]; const residual = 1.0 - S; out.residual = residual; if (residual <= M.floor_residual_unbet) { markUnbet(); if (knownBet.some(Boolean)) for (let i = 0; i < n; i++) if (knownBet[i]) out.odds_eff[i] = NaN; return out; } if (residual < M.floor_residual_real) { out.ambiguous = true; nanAtFloor(); out.messages.push(`△ 単勝オッズの合計 Σ(1/od)=${S.toFixed(3)} がわずかに 1 を割っています` + `（残り ${(residual * 100).toFixed(1)}%）。オッズ ${fl} 表示の馬が未投票か` + '本命かを判別できないため、その馬は単勝の推奨から外します。'); return out; } const idx = []; for (let i = 0; i < n; i++) if (cand[i]) idx.push(i); if (idx.length === 1 && !knownBet.some(Boolean)) { out.odds_eff[idx[0]] = 1.0 / residual; out.messages.push(`⚠ オッズ ${fl} 表示の馬は「未投票」ではなく、プールの約 ${(residual * 100).toFixed(0)}% を` + `集めた大本命です（Σ(1/od)=${S.toFixed(3)}）。表示は下限に張り付いているだけなので、` + `本当のオッズ ≒ ${(1.0 / residual).toFixed(2)} 倍として計算します。`); } else { out.ambiguous = true; nanAtFloor(); out.messages.push(`⚠ オッズ ${fl} 表示の馬が ${atFloor.filter(Boolean).length}頭 あり、そのうち1頭が` + `プールの約 ${(residual * 100).toFixed(0)}% を集めた大本命です（Σ(1/od)=${S.toFixed(3)}）。` + `どの馬かはオッズだけでは判別できないため、${fl} 表示の馬は` + '単勝の推奨から外します（ゲーム画面の投票額を確認してください）。'); } return out; } function winBetPicksPool(names, winP, odds, pool, bankroll, kellyFrac, edgeMin, opts) { const o = opts || {}; const unit = +o.stakeUnit, totalUnits = +o.totalUnits, maxUnits = +o.maxUnits; const riskCapFrac = (o.riskCapFrac == null ? 0.10 : +o.riskCapFrac); const minP = (o.minProb == null ? 0.50 : +o.minProb); const skipP = (o.skipP == null ? 0.90 : +o.skipP); const skipOd = (o.skipOd == null ? 10.0 : +o.skipOd); const skipRatio = (o.skipRatio == null ? 3.0 : +o.skipRatio); const n = names.length; const od = [], p = [], unb = [], k0 = [], ok = []; for (let i = 0; i < n; i++) { od.push(+odds[i]); p.push(+winP[i]); unb.push(o.unbet ? !!o.unbet[i] : false); k0.push(o.myUnits && o.myUnits[i] != null ? Math.trunc(o.myUnits[i]) : 0); ok.push(Number.isFinite(od[i]) && p[i] >= minP && (od[i] > 1.0 || unb[i]) && !(skipP > 0 && p[i] >= skipP && od[i] >= skipOd && !unb[i]) && !(skipRatio > 0 && p[i] * od[i] >= skipRatio && !unb[i])); } if (pool == null || pool <= 0 || !ok.some(Boolean)) return [[], null]; const P_i = []; for (let i = 0; i < n; i++) P_i.push((ok[i] && !unb[i]) ? pool / (od[i] > 0 ? od[i] : 1.0) : 0.0); const k = od.map(() => 0); const already = k0.reduce((a, b) => a + b, 0); const riskUnits = Math.max(1, Math.floor(riskCapFrac * bankroll / unit)); const budget = Math.min(Math.trunc(totalUnits), riskUnits) - already; if (budget <= 0) return [[], { note: '既に上限まで購入済み' }]; const totalEv = kv => { let sk = 0; for (let i = 0; i < n; i++) sk += kv[i]; const Pnew = pool + sk * unit; let ev = 0; for (let i = 0; i < n; i++) { if (kv[i] <= 0) continue; const Pi = P_i[i] + kv[i] * unit; ev += kv[i] * unit * (p[i] * (Pi > 0 ? Pnew / Pi : 0.0) - 1.0); } return ev; }; const caps = od.map(() => 0); for (let i = 0; i < n; i++) { if (!ok[i]) continue; const eff1 = (pool + unit) / (P_i[i] + unit); const edge = p[i] * eff1 - 1; if (edge < edgeMin || eff1 <= 1) continue; const f = edge / (eff1 - 1); caps[i] = Math.max(0, Math.min(Math.floor(kellyFrac * f * bankroll / unit), Math.trunc(maxUnits))); } let base = totalEv(k), used = 0; while (used < budget) { let bestI = -1, bestGain = 1e-9; for (let i = 0; i < n; i++) { if (!ok[i] || k[i] + k0[i] >= caps[i]) continue; const trial = k.slice(); trial[i] += 1; const g = totalEv(trial) - base; if (g > bestGain) { bestGain = g; bestI = i; } } if (bestI < 0) break; k[bestI] += 1; base = totalEv(k); used += 1; } const units = k.reduce((a, b) => a + b, 0); const Pnew = pool + units * unit; const out = []; for (let i = 0; i < n; i++) { if (k[i] <= 0) continue; const eff = Pnew / (P_i[i] + k[i] * unit); out.push({ name: names[i], p: p[i], odds: (unb[i] ? null : od[i]), unbet: unb[i], eff_od: eff, edge: p[i] * eff - 1, units: k[i], stake: k[i] * unit, ev: k[i] * unit * (p[i] * eff - 1) }); } out.sort((a, b) => b.ev - a.ev); const summary = { units: units, invest: units * unit, ev: base, pool_before: pool, pool_after: Pnew, hit: out.reduce((s, r) => s + r.p, 0), unit: unit, max_units: Math.trunc(totalUnits), already: already }; return [out, summary]; } function optimalUnitsEv(p, od, pTot, stakeUnit, maxUnits) { if (p <= 0 || p >= 1 || !od || !Number.isFinite(od) || od <= 1) return [0, 0.0, od]; if (p <= 1.0 / od) return [0, 0.0, od]; if (pTot <= 0) return [1, (p * od - 1) * stakeUnit, od]; const pc = pTot / od; const inner = p * (od - 1) / (1.0 - p); const kRaw = (pTot / (od * stakeUnit)) * (Math.sqrt(inner) - 1); if (kRaw <= 0) return [0, 0.0, od]; let k; if (kRaw < 1) { const eff1 = (pTot + stakeUnit) / (pc + stakeUnit); if (p * eff1 > 1) k = 1; else return [0, 0.0, od]; } else { const ev = kk => { if (kk <= 0) return -1.0; const e = (pTot + kk * stakeUnit) / (pc + kk * stakeUnit); return (p * e - 1) * stakeUnit * kk; }; const kLo = Math.min(maxUnits, Math.trunc(kRaw)); const kHi = Math.min(maxUnits, kLo + 1); k = ev(kHi) > ev(kLo) ? kHi : kLo; } const effOd = (pTot + k * stakeUnit) / (pc + k * stakeUnit); return [k, (p * effOd - 1) * stakeUnit * k, effOd]; } function allocateUnitsStable(cands, pTotal, bankroll, kellyFrac, maxRiskFrac, edgeMin, opts) { const o = opts || {}; const stakeUnit = +o.stakeUnit; const budget = +o.budget; const maxPerCombo = (o.maxPerCombo == null ? budget : +o.maxPerCombo); const res = new Map(); if (pTotal <= 0 || bankroll <= 0) return res; const riskUnits = Math.max(1, Math.floor(maxRiskFrac * bankroll / stakeUnit)); const totalCap = Math.min(budget, riskUnits); const items = []; for (const c of cands) { const p = +c.p, od = +c.od; if (!od || !Number.isFinite(od) || od <= 1 || !(p > 0 && p < 1)) continue; const pc = pTotal / od; const eff1 = (pTotal + stakeUnit) / (pc + stakeUnit); const edge = p * eff1 - 1; if (edge < edgeMin) continue; const f = edge / (eff1 - 1); const kKelly = Math.floor(kellyFrac * f * bankroll / stakeUnit); const kEvmax = optimalUnitsEv(p, od, pTotal, stakeUnit, maxPerCombo)[0]; let cap = Math.min(kEvmax > 0 ? kEvmax : 0, maxPerCombo); cap = Math.min(cap, Math.max(1, kKelly)); if (cap >= 1) items.push({ key: c.key, p: p, od: od, cap: cap }); } if (!items.length) return res; const alloc = new Map(); for (const it of items) alloc.set(it.key, 0); const totalEv = () => { let totU = 0; for (const v of alloc.values()) totU += v; let s = 0.0; for (const it of items) { const k = alloc.get(it.key); if (k <= 0) continue; const pc = pTotal / it.od; const eff = (pTotal + totU * stakeUnit) / (pc + k * stakeUnit); s += (it.p * eff - 1) * stakeUnit * k; } return s; }; let used = 0, baseEv = 0.0; while (used < totalCap) { let best = null, bestM = 1e-9; for (const it of items) { if (alloc.get(it.key) >= it.cap) continue; alloc.set(it.key, alloc.get(it.key) + 1); const m = totalEv() - baseEv; alloc.set(it.key, alloc.get(it.key) - 1); if (m > bestM) { bestM = m; best = it.key; } } if (best === null) break; alloc.set(best, alloc.get(best) + 1); used += 1; baseEv += bestM; } for (const it of items) { const k = alloc.get(it.key); if (k > 0) { const pc = pTotal / it.od; const eff = (pTotal + used * stakeUnit) / (pc + k * stakeUnit); res.set(it.key, [k, (it.p * eff - 1) * stakeUnit * k, eff]); } } return res; } function unformedSleevePicks(comboProb, disp, odOf, pTotal, opts) { const o = opts || {}; const stakeUnit = +o.stakeUnit; const pMin = (o.pMin == null ? 0.05 : +o.pMin); const edgeMin = (o.edgeMin == null ? 0.30 : +o.edgeMin); const maxUnits = (o.maxUnits == null ? 5 : +o.maxUnits); const remainingBudget = +o.remainingBudget; const pScale = (o.pScale == null ? 1.0 : +o.pScale); if (pTotal <= 0 || maxUnits <= 0 || remainingBudget <= 0) return []; const eff = (pTotal + stakeUnit) / stakeUnit; const cand = []; for (const e of comboProb) { const p = e[1] * pScale; const names = e[0].map(i => disp[i]); if (odOf(names) != null) continue; if (p < pMin || (p * eff - 1) < edgeMin) continue; cand.push({ names: names, p: p, i: cand.length }); } cand.sort((a, b) => (b.p - a.p) || (a.i - b.i)); const cap = Math.min(Math.trunc(maxUnits), Math.trunc(remainingBudget)); return cand.slice(0, cap).map(c => [c.names, c.p, eff, 1]); } function marketFavPick(oddsByKey, minOd, units, already, maxOd) { let bk = null, bo = 0; for (const [k, v] of oddsByKey) { const o = +v; if (!(o > 0)) continue; if (bk === null || o < bo || (o === bo && String(k) < String(bk))) { bk = k; bo = o; } } if (bk === null) return null; const u = Math.trunc(units == null ? 1 : units); if (bo < (minOd == null ? 1.0 : minOd) || bo > (maxOd == null ? 1.5 : maxOd) || u < 1) return null; if (already && already.has && already.has(bk)) return null; return [bk, bo, u]; } const SIM_PH = ['序盤', '中盤', '終盤']; const SIM_CONS = /スタミナ消費量[^。]*?(\d+(?:\.\d+)?)[%％](増加|減少)/; const SIM_POS = ['duel', 'king', 'lead', 'solo', 'lone', 'low', 'over1', 'over2', 'hold1', 'hold2', 'lowst']; const SIM_CLAUSE = /[＋+]?\s*追加効果\s*[：:]|\n|。/; const SIM_NOISE = /乱数幅を(\d+(?:\.\d+)?)[%％]狭める/; const SIM_REC_PH = /(序盤|中盤|終盤)(?:突入|開始)時に[^。]*?(\d+(?:\.\d+)?)[%％]を?回復/; const SIM_REC_LOW = /残りスタミナが?(\d+(?:\.\d+)?)[%％]以下[^。]*?一度だけ[^。]*?(\d+(?:\.\d+)?)[%％]を?回復/; const SIM_STEVAL = /(序盤|中盤|終盤)のスタミナ評価が(\d+(?:\.\d+)?)[%％]上昇/; const SIM_RELIEF = /スタミナ不足による速度低下を(\d+(?:\.\d+)?)[%％]軽減/; const SIM_SURF_ST = /(芝|ダート)で[^。]*スタミナ/; const simTextScope = (t, S) => { if (t.includes('常時')) return ['always', null, 1]; if (t.includes('残り300m')) return ['tail300', null, 1]; const m = t.match(/(序盤|中盤|終盤)の/); if (m) return ['phase', m[1], 1]; if (/残りスタミナ\d/.test(t)) return ['lowst', null, S.lowst_duty]; if (t.includes('50m以内にライバルがいない')) return ['conditional', null, 0.101]; if (t.includes('下位半分')) return ['conditional', null, 0.527]; return null; }; const simPosKind = t => { if (/残りスタミナ\d+(?:\.\d+)?[%％]以下で/.test(t) && !t.includes('一度だけ')) return 'lowst'; if (t.includes('先頭から20m以内')) return 'king'; if (t.includes('50m以内に') && t.includes('いない')) return 'lone'; if (t.includes('追い抜かれてから200m')) return 'over2'; if (t.includes('追い抜かれた直後の100m')) return 'over1'; const m = t.match(/(中盤|終盤)(?:開始時に順位が|で)下位半分/); if (m) return m[1] === '中盤' ? 'hold1' : 'hold2'; if (t.includes('下位半分の間')) return 'low'; if (t.includes('20m以内')) return 'duel'; if (t.includes('2位と50m以上')) return 'solo'; if (t.includes('先頭の間')) return 'lead'; return null; }; function simProfile(h, dist, track, M, same) { const S = M.sim, ns = S.nseg[dist], n = ns[0] + ns[1] + ns[2]; const base = { speed: +h.speed, power: +h.power, stamina: +h.stamina }; let sInt = +h.stamina; const fx = [], cost = [1, 1, 1]; let gamble = null; const pos = {}; for (const k of SIM_POS) pos[k] = [{}, 1]; const posNm = {}, phNm = []; const dyn = new Set(S.pos_kinds || []), newPos = new Set(S.new_pos || []); let nz = 1, relief = 1; const rfx = []; const recPh = [0, 0, 0]; let recLow = null; let lstT = null; const addPos = (kind, m, cm, nm) => { for (const k of Object.keys(m)) pos[kind][0][k] = (pos[kind][0][k] == null ? 1 : pos[kind][0][k]) * m[k]; pos[kind][1] *= cm; if (nm) (posNm[kind] = posNm[kind] || []).push(nm); }; const posCost = (m, desc) => { let cm = 1; const mm = desc.match(SIM_CONS); if (mm) { const x = parseFloat(mm[1]) / 100; cm = mm[2] === '減少' ? 1 - x : 1 + x; delete m.stamina; } if (desc.includes('スタミナ消費も増加')) cm *= S.lead_cost_up; return cm; }; const avgCost = (kind, cm) => { for (let pi = 0; pi < 3; pi++) cost[pi] *= 1 + (cm - 1) * S.pos_duty[kind]; }; const clamp01 = d => Math.min(Math.max(d, 0), 1); const avg = (m, duty) => { for (const k of Object.keys(m)) if (k in base) { base[k] *= 1 + (m[k] - 1) * clamp01(duty); if (k === 'stamina') sInt = Math.floor(sInt * (1 + (m[k] - 1) * clamp01(duty)) + 1e-9); } }; const phase = (m, arg, duty) => { const pi = SIM_PH.indexOf(arg); if (pi < 0) { avg(m, duty); return; } const frac = ns[pi] / n, mm = {}; for (const k of Object.keys(m)) mm[k] = 1 + (m[k] - 1) * Math.min(1, duty / frac); fx.push([pi, mm]); }; const lowL = new Set(S.lowst_labels || []), leadL = new Set(S.lead_labels || []); let rocket = 1; const put = (m, sc, arg, duty, label) => { if (lowL.has(label) || sc === 'lowst') avg(m, S.lowst_duty); else if (leadL.has(label) || sc === 'lead') { const mm = {}; for (const k of Object.keys(m)) if (k !== 'stamina') mm[k] = m[k]; avg(mm, S.lead_duty); } else if (label === '二の脚') { phase(m, '中盤', 2 / n); phNm.push([label, 1, 0, 2]); } else if (sc === 'tail300') { phase(m, '終盤', 3 / n); phNm.push([label, 2, -3, 3]); } else if (sc === 'phase' || (sc === 'conditional' && SIM_PH.includes(arg))) { const nf = fx.length; phase(m, arg, duty); phNm.push([label, SIM_PH.indexOf(arg), 0, 99]); if (label === 'ロケットスタート' && fx.length > nf && fx[fx.length - 1][0] === 0) rocket *= fx[fx.length - 1][1].speed || 1; } else if (sc === 'aptitude') { if (arg === dist || arg === track) avg(m, 1); } else if (sc === 'learned' || sc === 'same_species' || sc === 'variance') return; else avg(m, sc !== 'always' ? duty : 1); }; for (const p of (h.passives || [])) { const sp = M.spec[p] || {}; const sx = (S.pas_special || {})[p]; if (sx) { if (sx.rec) { if (sx.rec[0] >= 0) recPh[sx.rec[0]] += sx.rec[2]; else if (!recLow) recLow = [sx.rec[1], sx.rec[2]]; } else if (sx.nz != null) nz *= sx.nz; else if (sx.relief != null) relief *= sx.relief; continue; } const m = Object.assign({}, sp.mult || {}); if (!Object.keys(m).length) continue; const sc = sp.scope; if (sc === 'aptitude' && sp.scope_arg !== dist && sp.scope_arg !== track) continue; if (sc === 'same_species' && !same) continue; if (p === S.gamble) { gamble = [sp.duty == null ? 0.05 : +sp.duty, m]; continue; } let pp = (S.pos_passives || {})[p]; if (pp && newPos.has(pp.kind) && !dyn.has(pp.kind)) pp = null; if (pp) { const mm = Object.assign({}, pp.mult); if (dyn.has(pp.kind)) { addPos(pp.kind, mm, pp.cost, p); continue; } avgCost(pp.kind, pp.cost); for (const k of Object.keys(m)) if (!(k in mm)) delete m[k]; if (!Object.keys(m).length) continue; } const cp = (S.cost_passives || {})[p]; if (cp && p === 'ロングスパート' && S.fix_ls) { let cnt = 0; for (let k = ns[0]; k < ns[0] + ns[1]; k++) if (k >= n / 2) cnt++; const fmid = cnt / ns[1]; cost[1] *= 1 + (cp[1] - 1) * fmid; cost[2] *= cp[1]; const m2 = {}, m1 = {}; for (const k of Object.keys(m)) if (k !== 'stamina') { m2[k] = +m[k]; m1[k] = 1 + (m[k] - 1) * fmid; } fx.push([2, m2]); fx.push([1, m1]); continue; } if (cp) { const pis = cp[0] ? [SIM_PH.indexOf(cp[0])] : [0, 1, 2]; for (const pi of pis) cost[pi] *= cp[1]; delete m.stamina; if (!Object.keys(m).length) continue; } if (sc === 'always' || sc === 'aptitude' || sc === 'same_species') avg(m, 1); else put(m, sc, sp.scope_arg, sp.duty == null ? 1 : +sp.duty, p); } const itemClause = (label, desc, key) => { if (/ばらつき|ブレ|乱数幅/.test(desc) && !Object.keys(pctMults(desc)).length) return; const m = pctMults(desc); let kind = simPosKind(desc); if (newPos.has(kind) && !dyn.has(kind)) kind = null; const cm = kind ? null : desc.match(SIM_CONS); if (kind) { const pcm = posCost(m, desc); if (dyn.has(kind)) { if (kind === 'lowst') { const mt = desc.match(/残りスタミナ(\d+(?:\.\d+)?)[%％]以下/); if (mt) lstT = Math.max(lstT == null ? 0 : lstT, parseFloat(mt[1]) / 100); } addPos(kind, m, pcm, label); return; } avgCost(kind, pcm); } if (cm) { const x = parseFloat(cm[1]) / 100; for (let pi = 0; pi < 3; pi++) cost[pi] *= cm[2] === '減少' ? 1 - x : 1 + x; delete m.stamina; } const ms = desc.match(SIM_SURF_ST); if (ms && m.stamina != null) { const x = +m.stamina; delete m.stamina; if (ms[1] === track) for (let pi = 0; pi < 3; pi++) rfx.push([pi, x]); } if (!Object.keys(m).length) return; const c = label ? (M.item_scope || {})[label] : null; let sc, arg, duty; if (c) { sc = c.scope; arg = c.scope_arg; duty = c.duty == null ? 1 : +c.duty; } else { const code = String(key || '').replace(/^(?:gear|charm|item)_/, ''); const alias = key ? ((M.code_map || {})[code] || (M.item_key_alias || {})[code]) : null; const a = alias ? (M.spec[alias] || {}) : null; if (a) { sc = a.scope || 'conditional'; arg = a.scope_arg; duty = a.duty == null ? 1 : +a.duty; } else { const ts = simTextScope(desc, S); if (!ts) return; [sc, arg, duty] = ts; } } put(m, sc, arg, duty, label); }; for (const it of [h.equipment, h.charm]) { if (!it || typeof it !== 'object') continue; const label = String(it.effect_label || '').trim().replace(/^[★☆]+/, ''); const texts = String(it.effect_description || '').split(SIM_CLAUSE).map(t => t.trim()).filter(Boolean); texts.forEach((t, j) => { let mm = t.match(SIM_NOISE); if (mm) { nz *= Math.max(0, 1 - parseFloat(mm[1]) / 100); return; } mm = t.match(SIM_REC_PH); if (mm) { recPh[SIM_PH.indexOf(mm[1])] += parseFloat(mm[2]) / 100; return; } mm = t.match(SIM_REC_LOW); if (mm) { if (!recLow) recLow = [parseFloat(mm[1]) / 100, parseFloat(mm[2]) / 100]; return; } mm = t.match(SIM_RELIEF); if (mm) { relief *= 1 - parseFloat(mm[1]) / 100; return; } mm = t.match(SIM_STEVAL); if (mm) { rfx.push([SIM_PH.indexOf(mm[1]), 1 + parseFloat(mm[2]) / 100]); return; } itemClause(j === 0 ? label : '', t, j === 0 ? String(it.effect_key || '') : ''); }); } for (const k of Object.keys(base)) base[k] = Math.max(base[k], 1); const e = Object.assign({}, base); for (const [pi, m] of fx) for (const k of Object.keys(m)) e[k] *= 1 + (m[k] - 1) * ns[pi] / n; for (const kd of SIM_POS) for (const k of Object.keys(pos[kd][0])) if (k !== 'stamina') e[k] *= 1 + (pos[kd][0][k] - 1) * S.pos_duty[kd]; const need = staminaBudget(e, dist, M, 1)[0]; const KS = ['speed', 'power', 'stamina']; const st = [0, 1, 2].map(() => KS.map(k => base[k])); for (const [pi, m] of fx) KS.forEach((k, j) => { if (k in m) st[pi][j] *= m[k]; }); for (const [pi, x] of rfx) st[pi][2] *= x; return { pos_nm: posNm, ph_nm: phNm, st: st, c0: need / n, cost: cost, s0: Math.floor(sInt * e.stamina / base.stamina + 1e-9), g_p: gamble ? gamble[0] : 0, g_m: KS.map(k => gamble ? (gamble[1][k] == null ? 1 : +gamble[1][k]) : 1), p_m: SIM_POS.map(kd => KS.map(k => pos[kd][0][k] == null ? 1 : pos[kd][0][k])), p_c: SIM_POS.map(kd => pos[kd][1]), nz: nz, relief: relief, rec_ph: recPh, rec_low: recLow || [0, 0], lowst_t: lstT || (S.lowst_t == null ? 0.3 : S.lowst_t), rocket: rocket }; } function simInputs(horses, dist, track, M) { const same = sameSpeciesFlags(horses); return horses.map((h, i) => simProfile(h, dist, track, M, same[i])); } function simRace(horses, dist, track, M, nSim, seed, opt) { const S = M.sim, ns = S.nseg[dist], H = horses.length; const prof = simInputs(horses, dist, track, M); const segPh = []; for (let pi = 0; pi < 3; pi++) for (let k = 0; k < ns[pi]; k++) segPh.push(pi); const nseg = segPh.length; const W = S.w[dist]; const hasP = prof.map(x => SIM_POS.map((_, j) => x.p_m[j].some(v => v !== 1) || x.p_c[j] !== 1)); const anyP = hasP.some(a => a.some(Boolean)); const pid = new Float64Array(H); const curse = prof.map(x => ((x.pos_nm || {}).lead || []).includes('首位の呪い')); const split = curse.some(Boolean) || prof.some(x => x.rocket !== 1); const rkB = S.rank_beta || [0, 0], rOrd = [...Array(horses.length).keys()], RM = new Float64Array(horses.length); const L = (M.stamina_cost_law || {})[dist] || { lo: 0, hi: Infinity }; const cMode = S.cost_mode || 'old'; const wcv = [0, 1, 2].map(j => M.phase_early[j] * ((M.dist_balance || {})[dist] || [1, 1, 1])[j]); const crw = prof.map(x => x.st.map(st => st[0] * wcv[0] + st[1] * wcv[1] + st[2] * wcv[2])); const clampC = v => Math.min(Math.max(v, L.lo), L.hi); const rcK = S.rc ? S.rc[dist + '|' + (H <= 5 ? 'small' : 'normal')] || null : null; const rcH = S.rc_h || 0, UR = new Float64Array(H); const cmS = prof.map(x => segPh.map(pi => x.cost[pi])); const remS = cmS.map(a => { const r = new Array(nseg); let acc = 0; for (let k = nseg - 1; k >= 0; k--) { acc += a[k]; r[k] = acc; } return r; }); const fqx = S.fqx, fqy = S.fqy; const fat = q => { if (q <= fqx[0]) return fqy[0]; for (let i = 1; i < fqx.length; i++) if (q <= fqx[i]) return fqy[i - 1] + (fqy[i] - fqy[i - 1]) * (q - fqx[i - 1]) / (fqx[i] - fqx[i - 1]); return fqy[fqy.length - 1]; }; const fatC = S.fat_c ? S.fat_c[dist] : null; const fatX = x => (x >= 1 ? Math.min(1.03, 1 + 0.02 * (x - 1)) : Math.max(0.65, 0.65 + 0.35 * x)); const cEx = !!(S.cost_exact && fatC); const randn = makeRng(seed == null ? 1 : seed); const NS = nSim || S.n_sim || 8000; const win = new Float64Array(H), combo = new Map(), T = new Float64Array(H); const C = new Float64Array(H), ON = new Uint8Array(H), Sv = new Float64Array(H), S0 = new Float64Array(H), DT = new Float64Array(H), RR = new Float64Array(H), RW = new Float64Array(H), CMU = new Float64Array(H); const HZ = new Float64Array(H).fill(1), RU = new Uint8Array(H), RF = new Float64Array(H); const RK = new Int32Array(H), RKP = new Int32Array(H), DROP = new Int32Array(H); const LOW = [new Uint8Array(H), new Uint8Array(H), new Uint8Array(H)]; const ord = [...Array(H).keys()]; const inRace = !!(S.horse_sd && S.horse_in_race); const mul = [1, 1, 1]; const sdR = S.cost_sd_r || 0, sdH = S.cost_sd_h == null ? S.cost_sd : S.cost_sd_h; const muC = S.cost_mu + (S.cost_mu_n || 0) * Math.log(H); const want = opt && opt.want != null ? opt.want : null; const TR = want == null ? null : new Float64Array((nseg + 1) * H), SR = want == null ? null : new Float64Array((nseg + 1) * H); const TM = want == null ? null : new Uint16Array(nseg * H); const TQ = want == null ? null : new Float64Array(nseg * H), TF = want == null ? null : new Float64Array(nseg * H); for (let it = 0; it < NS; it++) { RM.fill(1); const zr = sdR ? randn() : 0; const ur = rcK ? rcK[3] + rcK[4] * randn() : 0; for (let h = 0; h < H; h++) { const x = prof[h]; RF[h] = Math.exp(muC + sdR * zr + sdH * randn()); C[h] = x.c0 * RF[h]; DROP[h] = -10; ON[h] = x.g_p > 0 && randn() < S.gamble_z ? 1 : 0; Sv[h] = ON[h] ? Math.floor(x.s0 * x.g_m[2]) : x.s0; S0[h] = Math.max(Sv[h], 1); T[h] = 0; DT[h] = 1; RU[h] = 0; pid[h] = randn.u(); if (inRace) HZ[h] = Math.exp(S.horse_sd * randn()); if (rcK) UR[h] = ur + rcH * randn(); } if (TR) { TM.fill(0); for (let h = 0; h < H; h++) { TR[h] = 0; SR[h] = Sv[h] / S0[h]; } } let qs = -1, ln = 1; for (let k = 0; k < nseg; k++) for (let sub = 0; sub < (split && k === 0 ? 2 : 1); sub++) { const pi = segPh[k], lnP = ln, x0 = k + (sub ? 0.25 : 0); ln = split && k === 0 ? (sub ? 0.75 : 0.25) : 1; qs++; if (!rcK && H > 1 && (k === 0 || segPh[k - 1] !== pi) && rkB[Math.min(pi, 1)]) { rOrd.sort((a, b) => (T[a] - T[b]) || (pid[a] - pid[b])); for (let r = 0; r < H; r++) RM[rOrd[r]] = Math.exp(rkB[Math.min(pi, 1)] * (0.5 - r / (H - 1))); } let i1 = -1, i2 = -1; const ahead = (a, b) => T[a] < T[b] || (T[a] === T[b] && pid[a] < pid[b]); if (anyP) for (let h = 0; h < H; h++) { if (i1 < 0 || ahead(h, i1)) { i2 = i1; i1 = h; } else if (i2 < 0 || ahead(h, i2)) i2 = h; } const t1 = i1 >= 0 ? T[i1] : Infinity, t2 = i2 >= 0 ? T[i2] : Infinity; if (anyP) { ord.sort((a, b) => (T[a] - T[b]) || (pid[a] - pid[b])); for (let r = 0; r < H; r++) RK[ord[r]] = r; for (let h = 0; h < H; h++) { if (qs > 0 && RK[h] > RKP[h]) DROP[h] = qs; RKP[h] = RK[h]; if (k === 0 || segPh[k - 1] !== pi) LOW[pi][h] = RK[h] + 1 > H / 2 ? 1 : 0; } } for (let h = 0; h < H; h++) { const x = prof[h]; for (let j = 0; j < 3; j++) mul[j] = ON[h] ? x.g_m[j] : 1; let cmul = 1; if (anyP && hasP[h].some(Boolean)) { const spd = S.seg_m * lnP / DT[h]; let near = Infinity; for (let o = 0; o < H; o++) if (o !== h) near = Math.min(near, Math.abs(T[o] - T[h])); const lead = h === i1 && !(split && qs === 0 && curse[h]); const cond = [near * spd <= S.duel_m, !lead && (T[h] - t1) * spd <= S.duel_m, lead, lead && (t2 - T[h]) * spd >= S.solo_m, near * spd >= S.solo_m, RK[h] + 1 > H / 2, DROP[h] === qs, DROP[h] >= qs - 1, pi === 1 && LOW[1][h] === 1, pi === 2 && LOW[2][h] === 1, Sv[h] <= x.lowst_t * S0[h]]; for (let q = 0; q < SIM_POS.length; q++) if (hasP[h][q] && cond[q]) { if (TM) TM[k * H + h] |= 1 << q; for (let j = 0; j < 3; j++) mul[j] *= x.p_m[q][j]; cmul *= x.p_c[q]; } } if (k > 0 && segPh[k - 1] !== pi && x.rec_ph[pi]) Sv[h] = Math.min(Sv[h] + S0[h] * x.rec_ph[pi], S0[h]); if (x.rec_low[1] > 0 && !RU[h] && Sv[h] <= S0[h] * x.rec_low[0]) { Sv[h] = Math.min(Sv[h] + S0[h] * x.rec_low[1], S0[h]); RU[h] = 1; } const w = W[pi], st = x.st[pi]; const sp0 = split && qs === 0 ? st[0] / x.rocket : st[0]; const rRaw = Math.max(sp0 * w[0] * mul[0] + st[1] * w[1] * mul[1] + st[2] * w[2] * mul[2] + w[3], 1); const rv = Math.pow(rRaw, S.v_exp); if (cMode === 'clamp' || cMode === 'clampdyn') C[h] = clampC(RF[h] * x.c0); let f0 = fatC ? fatX(Sv[h] / (fatC * (nseg - x0))) : fat((Sv[h] - C[h] * remS[h][k]) / S0[h]); if (f0 < 1) f0 = 1 - (1 - f0) * x.relief; if (TQ) { TQ[k * H + h] = rRaw; TF[k * H + h] = f0; } const f = Math.pow(f0, S.f_exp); DT[h] = S.seg_uni ? HZ[h] / (rv * f) * (1 + S.seg_uni * x.nz * (2 * randn.u() - 1)) : HZ[h] / (rv * f * (1 + S.seg_noise * x.nz * randn())); RR[h] = rv; if (cEx) { RW[h] = rRaw; CMU[h] = cmul; continue; } if (rcK) C[h] = clampC(Math.exp(rcK[pi] + UR[h]) * rRaw); else if (cMode === 'clampdyn') { const r = (st[0] * wcv[0] * mul[0] + st[1] * wcv[1] * mul[1] + st[2] * wcv[2] * mul[2]) / crw[h][pi]; C[h] = clampC(RF[h] * x.c0 * r * RM[h]); } Sv[h] -= C[h] * cmS[h][k] * cmul * ln; } if (cEx) { let mW = 0; for (let h = 0; h < H; h++) mW += RW[h]; mW /= H; for (let h = 0; h < H; h++) { C[h] = clampC(fatC * RW[h] / mW); Sv[h] -= C[h] * cmS[h][k] * CMU[h] * ln; } } let mR = 0; for (let h = 0; h < H; h++) mR += RR[h]; mR /= H; for (let h = 0; h < H; h++) { DT[h] *= mR * ln; T[h] += DT[h]; } if (TR && x0 + ln === k + 1) for (let h = 0; h < H; h++) { TR[(k + 1) * H + h] = T[h]; SR[(k + 1) * H + h] = Sv[h] / S0[h]; } } if (S.horse_sd && !inRace) for (let h = 0; h < H; h++) T[h] *= Math.exp(S.horse_sd * randn()); let a = -1, b = -1, c3 = -1; for (let i = 0; i < H; i++) { const v = T[i]; if (a < 0 || v < T[a]) { c3 = b; b = a; a = i; } else if (b < 0 || v < T[b]) { c3 = b; b = i; } else if (c3 < 0 || v < T[c3]) { c3 = i; } } win[a]++; if (want != null && (H >= 3 ? (a * H + b) * H + c3 : a) === want) return { trace: { t: Array.from(TR), s: Array.from(SR), m: Array.from(TM), r: Array.from(TQ), f: Array.from(TF), on: Array.from(ON), H: H, nseg: nseg, segM: S.seg_m || 100, segPh: segPh, run: it, kinds: SIM_POS, pos_nm: prof.map(x => x.pos_nm), ph_nm: prof.map(x => x.ph_nm), gamble: S.gamble || '勝負師' } }; if (H >= 3) { const key = (a * H + b) * H + c3; combo.set(key, (combo.get(key) || 0) + 1); } } if (want != null) return { trace: null }; const comboP = []; for (const [k, v] of combo) comboP.push({ i: Math.floor(k / (H * H)), j: Math.floor(k / H) % H, k: k % H, p: v / NS }); comboP.sort((x, y) => y.p - x.p); return { win: Array.from(win, x => x / NS), combo: comboP, inputs: prof }; } function racePets(pets, M, dist, track, skipped) { return pets.map(h => applyItems({ name: h.display_name || h.name, species: h.adult_key || null, speed: h.speed, power: h.power, stamina: h.stamina, condition: h.condition_label || '普通', passives: [h.passive_skill, h.passive_skill_2] .map(c => (c && c !== 'none') ? (M.code_map[c] || null) : null).filter(Boolean), equipment: h.equipment, charm: h.charm, }, M, skipped || [], { dist: dist, track: track })); } const simHorses = (pets, horses) => pets.map((h, i) => ({ name: h.display_name || h.name, species: h.adult_key || null, pet_id: h.pet_id, speed: h.speed, power: h.power, stamina: h.stamina, passives: horses[i].passives, equipment: h.equipment, charm: h.charm, })); function predictSim(pets, horses, dist, track, M, sid) { const sr = simRace(simHorses(pets, horses), dist, track, M, M.sim.n_sim, sid); let combo = pets.length >= (M.min_field_trifecta || 8) ? sr.combo : []; const tc = M.sim.tri_calib; if (tc) combo = combo.map(c => { const q = Math.min(Math.max(c.p, 1e-4), 1 - 1e-4); return Object.assign({}, c, { p: 1 / (1 + Math.exp(-(tc[0] + tc[1] * Math.log(q / (1 - q))))) }); }); const H = pets.length, top = sr.combo[0] || null, w1 = sr.win.indexOf(Math.max(...sr.win)); const mode = top ? { want: (top.i * H + top.j) * H + top.k, order: [top.i, top.j, top.k], p: top.p } : { want: w1, order: [w1], p: sr.win[w1] }; const alts = top ? sr.combo.filter(c => c.p >= 0.005).slice(0, 6).map(c => ({ want: (c.i * H + c.j) * H + c.k, order: [c.i, c.j, c.k], p: c.p })) : sr.win.map((p, i) => ({ want: i, order: [i], p })).filter(a => a.p >= 0.005).sort((a, b) => b.p - a.p).slice(0, 6); return { win: sr.win, combo: combo, mode: mode, alts: alts.length ? alts : [mode] }; } function replaySim(pets, horses, dist, track, M, sid, want) { return simRace(simHorses(pets, horses), dist, track, M, M.sim.n_sim, sid, { want: want }).trace; } return { effectiveStats, sigmaMultiplier, rowFeatures, predictBase, marketFavPick, simInputs, simRace, racePets, predictSim, replaySim, sameSpeciesFlags, simulateTrifecta, horseSigmas, makeRng, pctMults, itemMult, applyItems, leadAdjustedBase, marketWinProb, diagnoseOddsFloor, winBetPicksPool, optimalUnitsEv, allocateUnitsStable, unformedSleevePicks }; })(); if (typeof module !== 'undefined' && module.exports) module.exports = OasisModel;
document.title="おあしすっち ダッシュボード";document.head.insertAdjacentHTML("beforeend","<style>\n:root {\n  --bg: #f6f7f9; --panel: #ffffff; --text: #1d2330; --muted: #6b7280; --line: #e3e6eb;\n  --buy: #e3f5e8; --buy-ink: #146c2e; --sleeve: #fdf3d8; --sleeve-ink: #8a5a00;\n  --dim: #9aa1ab; --accent: #2f6fd6; --warn: #b42318; --bar: #2f6fd6;\n}\n@media (prefers-color-scheme: dark) {\n  :root {\n    --bg: #12151b; --panel: #1b2029; --text: #e6e9ef; --muted: #98a1ae; --line: #2a313c;\n    --buy: #16341f; --buy-ink: #7fd99a; --sleeve: #3a2f12; --sleeve-ink: #f0c35a;\n    --dim: #6b7380; --accent: #6ea0ff; --warn: #ff8a80; --bar: #6ea0ff;\n  }\n}\n* { box-sizing: border-box; }\nbody { margin: 0; background: var(--bg); color: var(--text);\n       font: 14px/1.5 -apple-system, BlinkMacSystemFont, \"Hiragino Sans\", \"Noto Sans JP\", sans-serif; }\nmain { max-width: 980px; margin: 0 auto; padding: 16px; }\nh1 { font-size: 18px; margin: 0 0 2px; }\nh2 { font-size: 15px; margin: 0 0 8px; }\n.sub { color: var(--muted); font-size: 12px; }\n.panel { background: var(--panel); border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; margin-top: 12px; }\n.row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }\ninput[type=text] { flex: 1 1 320px; min-width: 0; padding: 8px 10px; border: 1px solid var(--line); border-radius: 8px;\n                   background: var(--bg); color: var(--text); font-size: 14px; }\nbutton { padding: 7px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--panel); color: var(--text);\n         cursor: pointer; font-size: 14px; }\nbutton.primary { background: var(--accent); border-color: var(--accent); color: #fff; }\nbutton:disabled { opacity: .5; cursor: default; }\nlabel { user-select: none; cursor: pointer; }\n#status { margin-top: 8px; color: var(--muted); font-size: 13px; min-height: 1.5em; }\n#status.err { color: var(--warn); }\n.race-head { display: flex; gap: 16px; flex-wrap: wrap; align-items: baseline; }\n.race-head .big { font-size: 20px; font-weight: 700; }\n.kv { color: var(--muted); }\n.kv b { color: var(--text); font-weight: 600; }\ntable { width: 100%; border-collapse: collapse; }\nth, td { padding: 6px 8px; border-bottom: 1px solid var(--line); text-align: right; white-space: nowrap; }\nth { color: var(--muted); font-weight: 500; font-size: 12px; }\ntd.name, th.name { text-align: left; white-space: normal; }\ntr.buy td { background: var(--buy); }\ntr.buy td.tag { color: var(--buy-ink); font-weight: 600; }\ntr.sleeve td { background: var(--sleeve); }\ntr.sleeve td.tag { color: var(--sleeve-ink); font-weight: 600; }\ntr.dim td { color: var(--dim); }\ntd.tag { text-align: left; font-size: 12px; }\n.pbar { display: inline-block; height: 6px; border-radius: 3px; background: var(--bar); vertical-align: middle; margin-right: 6px; opacity: .75; }\n.wrap { overflow-x: auto; }\n.legend { font-size: 12px; color: var(--muted); }\n.legend span { display: inline-block; padding: 1px 6px; border-radius: 4px; margin-right: 4px; }\n.lg-buy { background: var(--buy); color: var(--buy-ink); }\n.lg-sleeve { background: var(--sleeve); color: var(--sleeve-ink); }\n.note { font-size: 12px; color: var(--muted); margin-top: 6px; }\n#repCv { display: block; width: 100%; margin-top: 8px; border-radius: 10px; box-shadow: 0 2px 12px rgba(0,0,0,.25); }\n.rep-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin: 2px 0 8px; }\n.rep-tab { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 999px; font-size: 12px; max-width: 100%; }\n.rep-tab .rk { display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 50%; background: var(--line); font-size: 11px; font-weight: 700; }\n.rep-tab .pp { color: var(--muted); font-variant-numeric: tabular-nums; }\n.rep-tab.on { background: var(--accent); border-color: var(--accent); color: #fff; }\n.rep-tab.on .rk { background: rgba(255,255,255,.25); } .rep-tab.on .pp { color: #e8eefc; }\n#repSeek { flex: 1 1 160px; min-width: 0; }\n@media (max-width: 600px) { th, td { padding: 5px 4px; font-size: 13px; } .hide-sm { display: none; } }\n</style>");document.body.innerHTML="<main>\n  <h1>おあしすっち ダッシュボード</h1>\n  <div class=\"sub\">見るだけ（購入・試し買いはしません）。計算は bot と同じ model.js / model.json。<span id=\"build\"></span></div>\n\n  <div class=\"panel\">\n    <div class=\"row\">\n      <input type=\"text\" id=\"url\" placeholder=\"レースサイトのURL（トークン入りのまま貼ってOK・トークンは使いません）\" autocomplete=\"off\">\n      <button class=\"primary\" id=\"go\">読み込む</button>\n    </div>\n    <div class=\"row\" style=\"margin-top:8px\">\n      <button id=\"prev\" disabled>◀ 前のレース</button>\n      <span id=\"sidLabel\" class=\"kv\"></span>\n      <button id=\"next\" disabled>次のレース ▶</button>\n      <button id=\"refresh\" disabled>更新</button>\n      <label><input type=\"checkbox\" id=\"auto\"> 自動更新（30秒ごと）</label>\n    </div>\n    <div id=\"status\"></div>\n  </div>\n\n  <div class=\"panel\" id=\"racePanel\" hidden>\n    <div class=\"race-head\" id=\"raceHead\"></div>\n  </div>\n\n  <div class=\"panel\" id=\"triPanel\" hidden>\n    <h2>3連単（的中率が高い順）</h2>\n    <div class=\"kv\" id=\"triInfo\"></div>\n    <div class=\"wrap\"><table id=\"tri\"></table></div>\n    <div class=\"row\" style=\"margin-top:8px\"><button id=\"more\">もっと見る（+20組）</button></div>\n  </div>\n\n  <div class=\"panel\" id=\"winPanel\" hidden>\n    <h2>単勝（勝つ確率が高い順）</h2>\n    <div class=\"wrap\"><table id=\"win\"></table></div>\n    <div class=\"note\">単勝プールは試し買いしないと分からないので、bot の候補の判定は表示オッズで出しています（bot は実測したプールで計算します）。</div>\n  </div>\n\n  <div class=\"panel\" id=\"repPanel\" hidden>\n    <h2>レース再現</h2>\n    <div class=\"rep-tabs\" id=\"repTabs\" role=\"tablist\" aria-label=\"再生する並び\"></div>\n    <div class=\"kv\" id=\"repInfo\"></div>\n    <canvas id=\"repCv\" aria-label=\"レース再現のアニメーション\"></canvas>\n    <div class=\"row\" style=\"margin-top:8px\">\n      <button id=\"repPlay\">▶ 再生</button>\n      <button id=\"repRestart\">最初から</button>\n      <select id=\"repUnit\" aria-label=\"速さの表示\"><option value=\"kmh\">km/h</option><option value=\"rating\">RATING</option></select>\n      <select id=\"repSpeed\" aria-label=\"再生速度\"><option value=\"5\">×5</option><option value=\"10\" selected>×10</option><option value=\"15\">×15</option><option value=\"20\">×20</option><option value=\"30\">×30</option></select>\n      <input type=\"range\" id=\"repSeek\" min=\"0\" max=\"1000\" value=\"0\" aria-label=\"再生位置\">\n      <span class=\"kv\" id=\"repTime\"></span>\n    </div>\n    <div class=\"note\">上のタブはシミュレーションで多かった上位3頭の並び（％は全シミュ中の割合）。選んだ並びになった1回を再生します（その展開のよくある1例で、実際のレースとは違います）。\n      左の欄は早くゴールした順・数字は今の順位・緑の線は残りスタミナ。速さは km/h（そのレースの中での速さ。出走馬の平均 rating の馬が 60km/h）と RATING（効果込みの rating・疲れているときは ×疲労補正）を切り替えられます。馬の後ろのタグは発動中の効果（橙: 位置で発動・紫: フェーズで発動・金: 勝負師）。カメラは先頭集団を追い、大きく離れた馬は映しません。</div>\n  </div>\n\n  <div class=\"panel legend\">\n    <span class=\"lg-buy\">bot の候補</span>的中率・期待値が bot の買う条件を満たす（成立組・単勝）\n    <span class=\"lg-sleeve\">未成立の候補</span>誰も買っていない組で、bot の未成立枠の条件を満たす\n    ★ 的中率90%以上（bot は残りの口数を全部入れる）。\n    灰色は条件を満たさない組。実際の口数は予算と期待値の配分で決まるので、候補でも買わないことがあります。<br>3連単の的中率は組ごとに補正した値（bot と同じ）なので、足すと100%を超えることがあります。\n  </div>\n  <div class=\"panel legend\" id=\"bmPanel\">\n    <details><summary>📊 ブックマークレット版（このページで API に届かないとき）</summary>\n    レースサイトのページで押すと、そのページの上にこのダッシュボードを出します（戻るときはページを再読み込み）。下の1行をブックマークの URL に貼ってください。Safari では先頭の <code>javascript:</code> が消えていないか確認を。\n    <textarea readonly rows=\"4\" style=\"width:100%;margin-top:6px;font:12px monospace\" onclick=\"this.select()\">javascript:(t=&gt;{var s=document.createElement(&#x27;script&#x27;);s.src=&#x27;https://raw.githack.com/footao/oasis-app/main/dashboard/dash.bundle.js?&#x27;+t;s.onerror=function(){var b=document.createElement(&#x27;script&#x27;);b.src=&#x27;https://cdn.jsdelivr.net/gh/footao/oasis-app@main/dashboard/dash.bundle.js?&#x27;+t;document.body.appendChild(b)};document.body.appendChild(s)})(Date.now())</textarea>\n    </details>\n  </div>\n</main>";

'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pct = (p, d = 1) => Number.isFinite(p) ? (p * 100).toFixed(d) + '%' : '—';
const num = (v, d = 2) => Number.isFinite(v) ? (+v).toFixed(d) : '—';
const yen = v => Number.isFinite(v) ? Math.round(v).toLocaleString() : '—';
const LS = 'oasis_dashboard_v1';
// 3つの動き方: Mac 版（oasis_dashboard.py が中継）/ Web 版（GitHub Pages から API を直接呼ぶ）/
// ブックマークレット版（レースサイトのページの上に出す。API はそのページから呼ぶので必ず通る）
const EMBED = !!window.__OASIS_DASH_EMBED;
const ON_PC = !EMBED && /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
let API = ON_PC ? '' : null;          // null = まだ決まっていない（resolveApi で決める）
let apiTry = null;
const MODEL_JS = ON_PC ? '/model.js' : '../bookmarklets/src/model.js';   // Pages: …/oasis-app/dashboard/ から見たリポジトリ直下
const MODEL_JSON = ON_PC ? '/model.json' : '../model.json';
const PAR = 20, ODDS_MAX_REQ = 1200, AUTO_SEC = 30;

let M = null, AUTH = null, SID = null, busy = false, autoTimer = null, raceAt = null, showN = 20, view = null, gen = 0;

async function jget(u) {
  if (u.startsWith('/api/')) { if (API === null && !(await resolveApi())) return null; u = API + u; }
  try { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) return null; return await r.json(); }
  catch (e) { return null; }
}
// 通じる API の場所を探す（bot の resolveApi と同じ考え方）。最後に終わったはずのレースで確かめる
function resolveApi() {
  if (!apiTry) apiTry = (async () => {
    const cands = EMBED ? [location.origin, 'https://api.oasis.red'] : ['https://api.oasis.red', AUTH && AUTH.site].filter(Boolean);
    for (const b of cands) {
      try {
        const r = await fetch(`${b}/api/race/by-id/${encodeURIComponent(AUTH.guild)}/${estimateSid(Date.now(), true)}?user=${encodeURIComponent(AUTH.user)}`, { cache: 'no-store' });
        if (r.ok) { await r.json(); API = b; return true; }   // JSON の返事が来れば通じている（来なければ catch へ）
      } catch (e) {}
    }
    apiTry = null;                    // 次の更新でもう一度試す
    return false;
  })();
  return apiTry;
}
const NO_API = 'このページからはレースサイトの API に届きません。レースサイトのページを開いて「📊 ダッシュボード」ブックマークレットを押してください。';
function status(msg, err) { const s = $('status'); s.textContent = msg; s.className = err ? 'err' : ''; }
function store(obj) { try { localStorage.setItem(LS, JSON.stringify(obj)); } catch (e) {} }
function restore() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } }

// トークンは使わない（読み取りの API には要らない）ので、guild・user・race だけ取り出して捨てる
function parseUrl(s) {
  try {
    const u = new URL(String(s).trim());
    const p = u.searchParams;
    const a = { guild: p.get('guild'), user: p.get('user'), sid: parseInt(p.get('race') || p.get('schedule_id'), 10),
                site: /^https:/.test(u.origin) && !/github\.io$/.test(u.hostname) ? u.origin : (p.get('site') || null) };
    return (a.guild && a.user) ? a : null;
  } catch (e) { return null; }
}

// キャリーオーバー（全組を見て、賭け金で説明できない残り）。bot と同じ考え方で guild ごとに覚える
const coKey = () => `${LS}_co_${AUTH && AUTH.guild}`;
const getCO = () => { try { return Math.max(0, Math.round(Number(localStorage.getItem(coKey())) || 0)); } catch (e) { return 0; } };
const setCO = v => { try { localStorage.setItem(coKey(), String(Math.max(0, Math.round(v)))); } catch (e) {} };

const TRI_SHOW_MIN = 0.01;   // 3連単はこれ未満の的中率を表示しない
const D = () => (M && M.defaults) || {};
const TH = () => ({
  minP: D().min_prob ?? 0.10, edge: D().edge_min ?? 0.01,
  ufP: D().unformed_p_min ?? 0.10, ufEdge: D().unformed_edge_min ?? 0.30,
  winP: M.win_min_prob ?? 0.40, winEdge: D().win_edge_min ?? 0.05, big: 0.90,
  unbet: M.unbet_odds ?? 1.5, seed: M.trifecta_pool_seed ?? 200000, U: M.stake_unit || 10000,
});

async function loadModel() {
  if (typeof OasisModel === 'undefined') await new Promise((ok, ng) => {
    const s = document.createElement('script');
    s.src = `${MODEL_JS}?t=${Date.now()}`; s.onload = ok; s.onerror = () => ng(new Error('model.js を読めません'));
    document.head.appendChild(s);
  });
  M = window.__OASIS_MODEL || await jget(`${MODEL_JSON}?t=${Date.now()}`);
  if (!M || !M.sim || !M.sim.w) throw new Error('model.json を読めません');
  if (typeof OasisModel === 'undefined' || !OasisModel.predictSim) throw new Error('model.js が古いか読めません（predictSim がありません）');
  $('build').textContent = ` 学習 ${M.n_races}レース / build ${String(M.trained_at || '').replace('T', ' ').slice(0, 16)}`;
}

// 3連単のオッズ: 確率の高い組から20組ずつ。金の乗った組を取り切ったら止める（bot の fetchOdds と同じ打ち切り）
async function sweepOdds(myGen, sid, pets, combo, pool0, onBatch) {
  const t = TH();
  const out = { odds: new Map(), failed: new Set(), done: 0, confirmed: false, seen: 0 };
  const P = pool0 > 0 ? pool0 : t.seed;
  let CO = getCO();
  let BASE = Math.max(pool0 - t.seed - CO, 0);
  const q = (c, i) => `/api/trifecta/odds?guild=${encodeURIComponent(AUTH.guild)}&schedule_id=${sid}`
    + `&first=${pets[c.i].pet_id}&second=${pets[c.j].pet_id}&third=${pets[c.k].pet_id}`;
  const run = async (limit) => {
    const queue = combo.slice(out.done);
    while (queue.length && out.done < limit) {
      if (myGen !== gen) return false;
      const batch = queue.splice(0, PAR);
      const got = await Promise.all(batch.map(async c => { const d = await jget(q(c)); return { c, d }; }));
      for (const g of got) if (!g.d) g.d = await jget(q(g.c));        // 1回だけ取り直す
      for (const g of got) {
        const k = `${g.c.i}-${g.c.j}-${g.c.k}`;
        if (!g.d) { out.failed.add(k); continue; }
        if (typeof g.d.odds === 'number') out.odds.set(k, g.d.odds);
      }
      out.done += batch.length;
      out.seen = 0;
      for (const od of out.odds.values()) out.seen += Math.round(P / od / t.U) * t.U;
      onBatch(out);
      if (BASE > 0 && BASE - out.seen < t.U) { out.confirmed = !out.failed.size; return true; }
    }
    if (out.done >= combo.length) out.confirmed = !out.failed.size;
    return true;
  };
  if (BASE >= t.U) {
    await run(ODDS_MAX_REQ);
  } else {
    await run(PAR);                           // 「賭け0件」の裏取り（覚えていた CO が古いときに気づく）
    if (out.odds.size) { setCO(0); CO = 0; BASE = Math.max(pool0 - t.seed, 0); await run(ODDS_MAX_REQ); }
    else out.confirmed = !out.failed.size;
  }
  if (myGen === gen && out.done >= combo.length && out.odds.size && !out.failed.size) {
    setCO(Math.max(Math.round((pool0 - t.seed - out.seen) / t.U) * t.U, 0));
  }
  out.CO = getCO();
  return out;
}

function renderHead(info, sid) {
  const n = info.pets.length;
  raceAt = (info.race_date && info.race_time) ? new Date(`${info.race_date}T${String(info.race_time).padStart(5, '0')}:00+09:00`) : null;
  const phase = { entry: 'エントリー中', betting: '受付中', closed: '締切', finished: '終了' }[info.phase] || (info.phase || '—');
  $('raceHead').innerHTML =
    `<span class="big">R${sid}</span>`
    + `<span class="kv">${esc(info.race_date || '')} <b>${esc(info.race_time || '')}</b></span>`
    + `<span class="kv">${esc(info.distance || '')}・${esc(info.surface || '')}・<b>${n}頭</b></span>`
    + `<span class="kv">状態 <b>${esc(phase)}</b></span>`
    + `<span class="kv" id="countdown"></span>`;
  tick();
}
function tick() {
  const el = $('countdown');
  if (!el || !raceAt) return;
  const s = Math.round((raceAt - Date.now()) / 1000);
  el.innerHTML = s > 0 ? `発走まで <b>${Math.floor(s / 60)}分${String(s % 60).padStart(2, '0')}秒</b>` : '発走済み';
}

function renderWin(pets, win, open) {
  const t = TH();
  const ods = pets.map(h => +h.odds);
  const real = ods.filter(od => Number.isFinite(od) && od > 0 && od !== t.unbet);
  const inv = real.reduce((a, od) => a + 1 / od, 0);
  const idx = pets.map((_, i) => i).sort((a, b) => win[b] - win[a]);
  const maxP = Math.max(...win, 1e-9);
  let html = `<tr><th class="name">馬</th><th>勝率</th><th>${open ? '単勝オッズ' : '最終オッズ'}</th><th>期待値</th><th class="hide-sm">市場の勝率</th><th class="name"></th></tr>`;
  for (const i of idx) {
    const p = win[i], od = ods[i], unbet = od === t.unbet;
    const ev = (!unbet && Number.isFinite(od)) ? p * od : NaN;
    const cand = open && !unbet && p >= t.winP && ev - 1 >= t.winEdge;
    const cls = cand ? 'buy' : (p < 0.01 ? 'dim' : '');
    const mk = (!unbet && Number.isFinite(od) && inv > 0) ? (1 / od) / inv : NaN;
    html += `<tr class="${cls}"><td class="name">${esc(pets[i].display_name || pets[i].name)}</td>`
      + `<td><span class="pbar" style="width:${Math.round(40 * p / maxP)}px"></span>${pct(p)}</td>`
      + `<td>${unbet ? '<span class="sub">未投票</span>' : num(od)}</td>`
      + `<td>${Number.isFinite(ev) ? num(ev) : '—'}</td><td class="hide-sm">${pct(mk)}</td>`
      + `<td class="tag">${cand ? 'bot の候補' : ''}</td></tr>`;
  }
  $('win').innerHTML = html;
}

function renderTri() {
  if (!view || !view.triOk) return;
  const t = TH(), { pets, combo, pool0 } = view, sw = view.sweep;
  const P = pool0 > 0 ? pool0 : t.seed;
  const nm = i => esc(pets[i].display_name || pets[i].name);
  const f = (M.trifecta_seed_bug_active && pool0 > t.seed) ? pool0 / (pool0 - t.seed) : 1;
  let html = '<tr><th>#</th><th class="name">組（1着 → 2着 → 3着）</th><th>的中率</th><th>オッズ</th><th class="hide-sm">実効（1口）</th><th>期待値</th><th class="name"></th></tr>';
  const shown = combo.filter(c => c.p >= TRI_SHOW_MIN);   // 的中率の低い組は出さない
  if (!shown.length) html += `<tr><td colspan="7" class="sub">的中率${pct(TRI_SHOW_MIN, 0)}以上の組はありません</td></tr>`;
  shown.slice(0, showN).forEach((c, r) => {
    const k = `${c.i}-${c.j}-${c.k}`;
    const raw = sw ? sw.odds.get(k) : undefined;
    const od = raw ? raw * f : undefined;
    let oddsTxt, eff = NaN, cls = '', tag = '';
    const big = Math.round(c.p * 1000) / 1000 >= t.big;
    if (!view.open) {
      oddsTxt = '—';
    } else if (od) {
      eff = (P + t.U) / (P / od + t.U);
      oddsTxt = num(od, 1);
      if (c.p >= t.minP && c.p * eff - 1 >= t.edge) { cls = 'buy'; tag = 'bot の候補'; }
    } else if (sw && sw.failed.has(k)) {
      oddsTxt = '<span class="sub">取得失敗</span>';
    } else if (sw && sw.confirmed) {
      eff = (P + t.U) / t.U;
      oddsTxt = '未成立';
      if (c.p >= t.ufP && c.p * eff - 1 >= t.ufEdge) { cls = 'sleeve'; tag = '未成立の候補'; }
    } else {
      oddsTxt = `<span class="sub">${sw && r < sw.done ? 'オッズなし（確認中）' : '取得中…'}</span>`;
    }
    if (!cls && c.p < t.minP) cls = 'dim';
    if (big && (cls === 'buy' || cls === 'sleeve')) tag = '★ ' + tag;
    html += `<tr class="${cls}"><td>${r + 1}</td><td class="name">${nm(c.i)} → ${nm(c.j)} → ${nm(c.k)}</td>`
      + `<td><span class="pbar" style="width:${Math.round(40 * c.p / Math.max(combo[0].p, 1e-9))}px"></span>${pct(c.p)}</td>`
      + `<td>${oddsTxt}</td><td class="hide-sm">${Number.isFinite(eff) ? num(eff, 2) : '—'}</td>`
      + `<td>${Number.isFinite(eff) ? num(c.p * eff, 2) : '—'}</td><td class="tag">${tag}</td></tr>`;
  });
  $('tri').innerHTML = html;
  $('more').hidden = shown.length <= showN;
  const hid = combo.length - shown.length ? `・的中率${pct(TRI_SHOW_MIN, 0)}未満の${(combo.length - shown.length).toLocaleString()}組は省略` : '';
  const prog = sw ? `オッズ ${Math.min(sw.done, combo.length).toLocaleString()} / ${combo.length.toLocaleString()}組を確認`
    + (sw.confirmed ? '（金の乗った組は取り切り）' : '') + (sw.failed.size ? `・取得失敗 ${sw.failed.size}組` : '') : 'オッズを取得中…';
  if (!view.open) { $('triInfo').textContent = '受付中ではないので3連単のオッズは出しません（プールが初期値で返るため）。的中率だけ表示しています' + hid + '。'; return; }
  $('triInfo').innerHTML = `3連単プール <b>${yen(pool0)}</b> rrc`
    + (sw && sw.CO ? `（うちキャリーオーバー ${yen(sw.CO)}）` : '') + `・${prog}${hid}`;
}

async function refresh() {
  if (!AUTH || SID == null || busy) return;
  busy = true; const myGen = ++gen;
  ['refresh', 'prev', 'next', 'go'].forEach(id => $(id).disabled = true);
  status('レース情報を取得しています…');
  try {
    if (!M) await loadModel();
    const info = await jget(`/api/race/by-id/${encodeURIComponent(AUTH.guild)}/${SID}?user=${encodeURIComponent(AUTH.user)}`);
    if (API === null) { status(NO_API, true); return; }
    if (!info || !Array.isArray(info.pets) || !info.pets.length) {
      status(SID > estimateSid(Date.now(), true) ? `R${SID} はまだ出走馬が決まっていません`
             : `R${SID} のデータがありません（中止になったか、サイトに残っていないレースです）`, true);
      ['racePanel', 'winPanel', 'triPanel', 'repPanel'].forEach(id => $(id).hidden = true);
      return;
    }
    const pets = info.pets, dist = info.distance || '', track = info.surface || '';
    if (!M.sim.w[dist]) { status(`距離「${dist}」はモデルにありません`, true); return; }
    renderHead(info, SID);
    $('racePanel').hidden = false;
    status('計算しています…');
    await new Promise(r => setTimeout(r, 0));
    const skipped = [];
    const horses = OasisModel.racePets(pets, M, dist, track, skipped);
    const pr = OasisModel.predictSim(pets, horses, dist, track, M, SID);   // bot と同じ（乱数の種もレース番号）
    const open = info.phase === 'betting';   // 受付中以外は単勝が最終オッズ、3連単プールは初期値で返る
    renderWin(pets, pr.win, open);
    $('winPanel').hidden = false;
    setReplay(SID, { pets, horses, dist, track, alts: pr.alts || [pr.mode] });
    const triOk = pets.length >= (M.min_field_trifecta || 8);
    view = { pets, combo: pr.combo, triOk, open, pool0: 0, sweep: null };
    $('triPanel').hidden = !triOk;
    if (triOk && !open) renderTri();
    if (triOk && open) {
      const pj = await jget(`/api/trifecta/pool?guild=${encodeURIComponent(AUTH.guild)}&schedule_id=${SID}`);
      if (!pj) { status('3連単プールを取得できませんでした（確率だけ表示）', true); renderTri(); return; }
      view.pool0 = pj.pool || 0;
      renderTri();
      status('3連単のオッズを取得しています…');
      view.sweep = await sweepOdds(myGen, SID, pets, pr.combo, view.pool0, s => { if (myGen === gen) { view.sweep = s; renderTri(); } });
      if (myGen !== gen) return;
      renderTri();
    }
    const at = new Date().toLocaleTimeString('ja-JP');
    status(`最終更新 ${at}` + (skipped.length ? `・反映しなかった効果: ${[...new Set(skipped)].join(' / ')}` : '')
           + (triOk ? '' : '・8頭未満なので3連単はありません'));
  } catch (e) {
    status(`エラー: ${e.message || e}`, true);
  } finally {
    busy = false;
    ['refresh', 'prev', 'next', 'go'].forEach(id => $(id).disabled = !AUTH && id !== 'go');
    $('go').disabled = false;
  }
}

// ---- レース再現 ----
// 区間ごとの通過時刻（シミュの単位。×6 でゲームの秒）から各時刻の位置を線形補間して描く。
// カメラは先頭集団を追う（中継のように）。画面から大きく外れた馬は描かない
const REP_SEC = 6;   // ゲームの1区間の秒 = 6 × 場の平均 rating ÷（rating × 疲労補正）。シミュの時間 × 6 が秒
const KIND_JA = { duel: '競り合い', king: '王殺し', lead: '先頭', solo: '独走', lone: '孤影', low: '下位', over1: '追い抜かれ',
                  over2: '追い抜かれ', hold1: '下位', hold2: '下位', lowst: 'スタミナ低下' };
let rep = null;      // { sid, ctx, sel, tr, cache, t, playing, last, raf, cam }
function setReplay(sid, ctx) {
  const same = rep && rep.sid === sid && rep.ctx.alts.length === ctx.alts.length
               && rep.ctx.alts.every((a, i) => a.want === ctx.alts[i].want);
  if (rep) cancelAnimationFrame(rep.raf);
  const prev = same ? rep : null;
  rep = { sid, ctx, sel: prev ? prev.sel : 0, cache: prev ? prev.cache : new Map(), tr: null,
          t: prev ? prev.t : 0, playing: prev ? prev.playing : false, last: 0, raf: 0, cam: null };
  renderRepTabs();
  if (!selectAlt(rep.sel, true)) { $('repPanel').hidden = true; return; }
  $('repPanel').hidden = false;
  if (rep.playing) repLoop(); else drawReplay();
}
function altTrace(i) {
  const a = rep.ctx.alts[i], c = rep.ctx;
  if (!rep.cache.has(a.want)) rep.cache.set(a.want, OasisModel.replaySim(c.pets, c.horses, c.dist, c.track, M, rep.sid, a.want));
  return rep.cache.get(a.want);
}
function selectAlt(i, keepTime) {
  const tr = altTrace(i);
  if (!tr) {
    if (i === 0) return false;
    status(`この並びになった回がシミュの中に見つかりませんでした`, true); return true;
  }
  const H = tr.H, fin = tr.t.slice(tr.nseg * H, (tr.nseg + 1) * H);
  rep.sel = i; rep.tr = tr; rep.fin = fin; rep.cam = null;
  rep.lanes = [...Array(H).keys()].sort((a, b) => fin[a] - fin[b]);       // 早くゴールした順に並べる
  rep.end = Math.max(...fin) * REP_SEC + 1.5;
  if (!keepTime) { rep.t = 0; }
  const nm = k => esc(rep.ctx.pets[k].display_name || rep.ctx.pets[k].name);
  const a = rep.ctx.alts[i];
  $('repInfo').innerHTML = `再生中 <b>${a.order.map(nm).join(' → ')}</b>（シミュの ${pct(a.p)}）・${tr.nseg * tr.segM}m`;
  [...$('repTabs').children].forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-selected', j === i); });
  return true;
}
function renderRepTabs() {
  const nm = k => esc(rep.ctx.pets[k].display_name || rep.ctx.pets[k].name);
  $('repTabs').innerHTML = rep.ctx.alts.map((a, i) =>
    `<button class="rep-tab" role="tab" data-i="${i}"><span class="rk">${i + 1}</span>${a.order.map(nm).join('→')}<span class="pp">${pct(a.p, 0)}</span></button>`).join('');
  [...$('repTabs').children].forEach(b => b.onclick = () => {
    if (!rep) return;
    cancelAnimationFrame(rep.raf);
    if (selectAlt(+b.dataset.i, false)) { rep.playing = true; repLoop(); }
  });
}
function repSeg(h, tau) {          // tau 時点で h が走っている区間（ゴール後は nseg）
  const { t, H, nseg } = rep.tr;
  if (tau >= t[nseg * H + h]) return nseg;
  let k = 0; while (k < nseg - 1 && t[(k + 1) * H + h] <= tau) k++;
  return k;
}
function repPos(h, tau, k) {       // tau 時点の h の位置（m）
  const { t, H, nseg, segM } = rep.tr;
  if (k >= nseg) return nseg * segM;
  const a = t[k * H + h], b = t[(k + 1) * H + h];
  return segM * (k + Math.max(0, Math.min(1, (tau - a) / (b - a))));
}
function repEffects(h, k) {        // その区間で発動している効果の名前 [名前, 種類]
  const tr = rep.tr, out = [], seen = new Set();
  if (k >= tr.nseg) return out;
  const add = (n, c) => { if (n && !seen.has(n)) { seen.add(n); out.push([n, c]); } };
  const m = tr.m[k * tr.H + h];
  tr.kinds.forEach((kd, q) => { if (m & (1 << q)) ((tr.pos_nm[h] || {})[kd] || [KIND_JA[kd] || kd]).forEach(n => add(n, 'pos')); });
  const pi = tr.segPh[k], k0 = tr.segPh.indexOf(pi), len = tr.segPh.lastIndexOf(pi) - k0 + 1, idx = k - k0;
  for (const [n, ph, st, cnt] of (tr.ph_nm[h] || [])) {
    if (ph !== pi) continue;
    if (st >= 0 ? (idx >= st && idx < st + cnt) : idx >= len + st) add(n, 'ph');
  }
  if (tr.on[h]) add(tr.gamble, 'gold');
  return out;
}
const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
                                   c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
function drawReplay(dtFrame) {
  if (!rep || !rep.tr) return;
  const cv = $('repCv'), tr = rep.tr, pets = rep.ctx.pets;
  const { H, nseg, segM, segPh } = tr, total = nseg * segM;
  const W = cv.clientWidth || 600, narrow = W < 560;
  const hudH = 40, mapH = 18, laneH = narrow ? 36 : 40, top = hudH + mapH + 6, Hc = top + H * laneH + 8, dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(Hc * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(Hc * dpr); cv.style.height = Hc + 'px'; }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const tau = rep.t / REP_SEC;
  const segOf = [...Array(H).keys()].map(h => repSeg(h, tau)), pos = segOf.map((k, h) => repPos(h, tau, k));
  const done = h => tau >= rep.fin[h];
  const order = [...Array(H).keys()].sort((a, b) => (done(a) && done(b)) ? rep.fin[a] - rep.fin[b] : (pos[b] - pos[a]) || (rep.fin[a] - rep.fin[b]));
  const rank = new Array(H); order.forEach((h, r) => rank[h] = r + 1);
  // ---- カメラ: 先頭と3番手が入る幅（140〜320m）で、先頭を右寄りに置いて追う ----
  const lead = pos[order[0]], third = pos[order[Math.min(2, H - 1)]];
  // 位置は先頭にぴったり付ける（再生が速いと、ゆっくり追う方式では先頭が画面の外に出る）。幅の変化だけなめらかにする
  const viewT = Math.min(320, Math.max(140, lead - third + 70));
  rep.cam = (!rep.cam || !dtFrame) ? viewT : rep.cam + (viewT - rep.cam) * Math.min(1, dtFrame * 3);
  const view = rep.cam, camR = Math.max(lead + view * 0.2, view * 0.8), camL = camR - view;
  const L = narrow ? 118 : 196, R = 10, tw = W - L - R, X = m => L + tw * (m - camL) / (camR - camL);
  // ---- 背景 ----
  const g = c.createLinearGradient(0, 0, 0, Hc); g.addColorStop(0, '#0b1a12'); g.addColorStop(1, '#07110c');
  c.fillStyle = g; c.fillRect(0, 0, W, Hc);
  // HUD
  const pi = segPh[Math.min(nseg - 1, segOf[order[0]])], PH = ['序盤', '中盤', '終盤'], PHC = ['#3d8bfd', '#f2a93b', '#ef5a6f'];
  rrect(c, 8, 8, 52, 24, 12); c.fillStyle = segOf[order[0]] >= nseg ? '#9aa1ab' : PHC[pi]; c.fill();
  c.fillStyle = '#fff'; c.font = '700 13px sans-serif'; c.textAlign = 'center'; c.fillText(segOf[order[0]] >= nseg ? 'ゴール' : PH[pi], 34, 25);
  c.textAlign = 'left'; c.fillStyle = '#e8f5ec'; c.font = '700 15px sans-serif';
  const leftM = Math.max(0, total - lead);
  c.fillText(leftM > 0 ? `残り ${Math.ceil(leftM)}m` : '先頭ゴール', 70, 26);
  c.fillStyle = '#9fd3b0'; c.font = '12px sans-serif';
  if (!narrow) c.fillText(`先頭 ${String(pets[order[0]].display_name || pets[order[0]].name).slice(0, 12)}`, 180, 26);
  c.textAlign = 'right'; c.fillStyle = '#e8f5ec'; c.font = '700 15px ui-monospace, monospace';
  c.fillText(`${Math.min(rep.t, rep.end).toFixed(1)}秒`, W - 12, 26);
  // ミニマップ（全体のどこを映しているか）
  const my = hudH + 2, mx0 = 10, mw = W - 20;
  rrect(c, mx0, my, mw, 10, 5); c.fillStyle = '#16301f'; c.fill();
  for (let p = 0; p < 3; p++) { const k0 = segPh.indexOf(p), k1 = segPh.lastIndexOf(p) + 1;
    c.fillStyle = PHC[p]; c.globalAlpha = 0.35; c.fillRect(mx0 + mw * k0 * segM / total, my + 3, mw * (k1 - k0) * segM / total, 4); c.globalAlpha = 1; }
  c.strokeStyle = '#ffffffaa'; c.lineWidth = 1; rrect(c, mx0 + mw * Math.max(0, camL) / total, my - 1, mw * (Math.min(total, camR) - Math.max(0, camL)) / total, 12, 4); c.stroke();
  rep.lanes.forEach((h, li) => { c.fillStyle = `hsl(${Math.round(360 * li / H)} 80% 60%)`; c.beginPath(); c.arc(mx0 + mw * pos[h] / total, my + 5, 2.5, 0, 7); c.fill(); });
  // ---- 走路: 芝の縞（25m ごと・カメラと一緒に流れる）・距離の目印・フェーズの境目・ゴール ----
  c.save(); c.beginPath(); c.rect(L, top, tw, H * laneH); c.clip();
  for (let m = Math.floor(camL / 25) * 25; m < camR; m += 25) {
    c.fillStyle = (Math.floor(m / 25) % 2) ? '#1d5a34' : '#22663b'; c.fillRect(X(m), top, X(m + 25) - X(m) + 1, H * laneH);
  }
  for (let li = 1; li < H; li++) { c.strokeStyle = '#ffffff22'; c.lineWidth = 1; c.beginPath(); c.moveTo(L, top + li * laneH); c.lineTo(W - R, top + li * laneH); c.stroke(); }
  for (let m = Math.ceil(camL / 100) * 100; m <= camR; m += 100) {
    if (m < 0 || m > total) continue;
    c.strokeStyle = '#ffffff55'; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(X(m), top); c.lineTo(X(m), top + H * laneH); c.stroke(); c.setLineDash([]);
    if (m > 0 && m < total) { c.fillStyle = '#ffffffaa'; c.font = '10px sans-serif'; c.textAlign = 'center'; c.fillText(`${m}m`, X(m), top + 10); }
  }
  for (let p = 1; p < 3; p++) { const m = segPh.indexOf(p) * segM;
    if (m >= camL && m <= camR) { c.strokeStyle = PHC[p]; c.lineWidth = 2; c.beginPath(); c.moveTo(X(m), top); c.lineTo(X(m), top + H * laneH); c.stroke(); } }
  if (total >= camL && total <= camR + 20) {                  // ゴール（市松模様）
    const fx = X(total), sq = 6;
    for (let y = top, i = 0; y < top + H * laneH; y += sq, i++) for (let j = 0; j < 2; j++) {
      c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(fx + j * sq - sq, y, sq, sq);
    }
  }
  // ---- 馬（カメラの外に大きく出た馬は描かない）----
  // 馬は名前の札（最初の4文字）。札の右端が馬の位置。幅は全頭そろえる（一番長い札に合わせる）
  const tag = h => Array.from(String(pets[h].display_name || pets[h].name)).slice(0, 4).join('');
  c.font = '700 11px sans-serif';
  const PW = Math.max(30, ...rep.lanes.map(h => c.measureText(tag(h)).width)) + 14, PH2 = 10;
  rep.lanes.forEach((h, li) => {
    const y = top + li * laneH + laneH / 2, hue = Math.round(360 * li / H), x = X(pos[h]);
    if (pos[h] < camL - 15 || x > W + 30) return;
    const k = segOf[h], effs = repEffects(h, k);
    const vel = k < nseg ? segM / ((tr.t[(k + 1) * H + h] - tr.t[k * H + h]) * REP_SEC) : 0;
    const xl = x - PW;                                        // 札の左端
    if (!done(h)) {                                          // 速さに応じた残像（札の後ろに）
      const len = Math.min(40, vel * 0.8) * tw / (camR - camL);   // 0.8秒ぶんの残像
      const tg = c.createLinearGradient(xl - len, 0, xl, 0); tg.addColorStop(0, `hsla(${hue},90%,60%,0)`); tg.addColorStop(1, `hsla(${hue},90%,65%,0.75)`);
      c.fillStyle = tg; c.fillRect(xl - len, y - 4, len + 4, 8);
    }
    if (effs.length && !done(h)) { c.shadowColor = effs[0][1] === 'ph' ? '#c084fc' : '#ffb347'; c.shadowBlur = 16; }
    rrect(c, xl, y - PH2, PW, PH2 * 2, PH2); c.fillStyle = `hsl(${hue} 75% 42%)`; c.fill(); c.shadowBlur = 0;
    c.strokeStyle = ['#f5c542', '#e5e9ef', '#d08a4d'][rank[h] - 1] || '#ffffffcc'; c.lineWidth = rank[h] <= 3 ? 2.5 : 1.5; c.stroke();   // 1〜3位は金・銀・銅の縁
    c.fillStyle = '#fff'; c.font = '700 11px sans-serif'; c.textAlign = 'center'; c.fillText(tag(h), xl + PW / 2, y + 4);
    if (!done(h) && effs.length) {                            // 発動中の効果（札の後ろに）
      let ex = xl - 6; c.font = '700 10px sans-serif'; c.textAlign = 'right';
      for (const [n, cl] of effs.slice(0, 3)) {
        const w = c.measureText(n).width + 10, bx = ex - w;
        rrect(c, bx, y - 8, w, 16, 8); c.fillStyle = cl === 'ph' ? '#7c3aedcc' : cl === 'gold' ? '#b7791fdd' : '#ea580ccc'; c.fill();
        c.fillStyle = '#fff'; c.fillText(n, ex - 5, y + 4); ex = bx - 4;
      }
    }
  });
  c.restore();
  // ---- 左の情報欄（早くゴールした順）----
  const lw = L - 8;
  rep.lanes.forEach((h, li) => {
    const y0 = top + li * laneH, hue = Math.round(360 * li / H), k = segOf[h], d = done(h), r = rank[h];
    c.fillStyle = li % 2 ? '#0f2418' : '#12291c'; c.fillRect(4, y0 + 1, lw, laneH - 2);
    c.fillStyle = `hsl(${hue} 80% 55%)`; c.fillRect(4, y0 + 1, 4, laneH - 2);
    const medal = ['#f5c542', '#cfd6df', '#d08a4d'][r - 1];
    c.fillStyle = medal || '#2c4a37'; c.beginPath(); c.arc(22, y0 + laneH / 2, 10, 0, 7); c.fill();
    c.fillStyle = medal ? '#111' : '#cfe8d7'; c.font = '700 11px sans-serif'; c.textAlign = 'center'; c.fillText(String(r), 22, y0 + laneH / 2 + 4);
    const name = String(pets[h].display_name || pets[h].name);
    c.textAlign = 'left'; c.fillStyle = '#f2fbf5'; c.font = `${r <= 3 ? '700 ' : ''}12px sans-serif`;
    c.fillText(name.length > (narrow ? 6 : 11) ? name.slice(0, narrow ? 5 : 10) + '…' : name, 37, y0 + 15);
    c.font = '11px ui-monospace, monospace'; c.fillStyle = '#9fd3b0';
    let sub;
    if (d) sub = `${r}着 ${(rep.fin[h] * REP_SEC).toFixed(1)}秒`;
    else {
      const gap = pos[order[0]] - pos[h], gs = gap > 0.5 && !narrow ? `  -${gap.toFixed(0)}m` : '';
      if (REP_UNIT === 'rating') {          // 効果込みの rating（レースをまたいでも比べられる）。疲れて落ちているときは補正も
        const rt = tr.r[k * H + h], fa = tr.f[k * H + h];
        sub = `R ${rt.toFixed(0)}` + (fa < 0.995 ? ` ×${fa.toFixed(2)}` : '') + gs;
      } else {                               // このレースの中での速さ（60 × rating ÷ 場の平均 × 疲労）
        sub = `${(segM / ((tr.t[(k + 1) * H + h] - tr.t[k * H + h]) * REP_SEC) * 3.6).toFixed(1)}km/h` + gs;
      }
    }
    c.fillText(sub, 37, y0 + 29);
    if (!narrow) {                                           // 残りスタミナ
      const st = Math.max(0, tr.s[Math.min(k, nseg) * H + h]), bx = L - 52, bw = 40;
      c.fillStyle = '#ffffff22'; c.fillRect(bx, y0 + 24, bw, 4);
      c.fillStyle = st < 0.15 ? '#ef5a6f' : '#4ade80'; c.fillRect(bx, y0 + 24, bw * Math.min(1, st), 4);
    }
  });
  $('repTime').textContent = `${Math.min(rep.t, rep.end).toFixed(1)}秒`;
  $('repSeek').value = String(Math.round(1000 * Math.min(1, rep.t / rep.end)));
  $('repPlay').textContent = rep.playing ? '❚❚ 一時停止' : '▶ 再生';
}
function repLoop() {
  if (!rep) return;
  cancelAnimationFrame(rep.raf); rep.last = 0;
  const step = now => {
    if (!rep || !rep.playing) return;
    const dt = rep.last ? (now - rep.last) / 1000 : 0;
    rep.t += dt * (+$('repSpeed').value || 10);
    rep.last = now;
    if (rep.t >= rep.end) { rep.t = rep.end; rep.playing = false; }
    drawReplay(dt);
    if (rep.playing) rep.raf = requestAnimationFrame(step);
  };
  rep.raf = requestAnimationFrame(step);
}
$('repPlay').onclick = () => { if (!rep) return; if (rep.t >= rep.end) rep.t = 0; rep.playing = !rep.playing; rep.playing ? repLoop() : drawReplay(); };
$('repRestart').onclick = () => { if (!rep) return; rep.t = 0; rep.cam = null; rep.playing = true; repLoop(); };
$('repSeek').oninput = e => { if (!rep) return; rep.t = rep.end * (+e.target.value) / 1000; drawReplay(); };
window.addEventListener('resize', () => drawReplay());
// 速さの表示: km/h（そのレースの中での速さ）/ RATING（効果込みの rating。レースをまたいで比べられる）。このブラウザに覚える
let REP_UNIT = 'kmh';
try { REP_UNIT = localStorage.getItem(`${LS}_unit`) === 'rating' ? 'rating' : 'kmh'; } catch (e) {}
$('repUnit').value = REP_UNIT;
$('repUnit').onchange = e => { REP_UNIT = e.target.value; try { localStorage.setItem(`${LS}_unit`, REP_UNIT); } catch (e2) {} drawReplay(); };

// 今の時刻から「次に走るレース」（last なら「最後に始まったレース」）の番号を見積もる。レースは JST 9〜19時の2時間おき（12/11〜）、
// 土日は種族限定杯の21・23時が増える。12/11 9時 = R3436（時刻変更で番号が飛んだ）。見積もりがずれても findOpen が先へ探して受付中のレースに合わせる
// shortcut: 番号が1日12ずつ進むのは変更前の実績。変更後の進み方は未確認なので、数日分の番号が出たら PER_DAY / ANCHOR を直す
const PER_DAY = 12, ANCHOR = { sid: 3436, day: Date.UTC(2026, 11, 11) };
const slotsOf = day => [0, 6].includes(new Date(day).getUTCDay()) ? [9, 11, 13, 15, 17, 19, 21, 23] : [9, 11, 13, 15, 17, 19];
function estimateSid(now, last) {
  const j = new Date(now + 9 * 3600e3);                       // JST の日付・時刻を UTC の欄で読む
  const h = j.getUTCHours();
  let day = Date.UTC(j.getUTCFullYear(), j.getUTCMonth(), j.getUTCDate());
  const SLOTS = slotsOf(day);
  let slot = last ? SLOTS.filter(s => s <= h).length - 1      // last: もう始まった最後のレース
                  : SLOTS.findIndex(s => h < s);              // 既定: まだ始まっていない最初のレース
  if (!last && slot < 0) { slot = 0; day += 864e5; }         // 最後のレースを過ぎたら翌日の9時
  if (last && slot < 0) { day -= 864e5; slot = slotsOf(day).length - 1; }   // 9時より前なら前日の最後
  return ANCHOR.sid + PER_DAY * Math.round((day - ANCHOR.day) / 864e5) + slot;
}
// 開くレースを決める: 受付中のレースがあればそれ（見積もりから10レース先まで）。
// なければ（夜中など開催していない時間）一つ前の、もう組まれているレース。
// 受付は発走の1時間前から。それより前は先を探しても無いので、問い合わせを省いてすぐ前のレースへ
const OPEN_MIN = 60;
async function findOpen(now) {
  const j = new Date(now + 9 * 3600e3), m = j.getUTCHours() * 60 + j.getUTCMinutes();
  const SLOTS = slotsOf(Date.UTC(j.getUTCFullYear(), j.getUTCMonth(), j.getUTCDate()));
  const nextStart = (SLOTS.find(h => m < h * 60) ?? SLOTS[0] + 24) * 60;
  const opened = nextStart - m <= OPEN_MIN + 10;             // 時計のずれに10分の余裕
  const next = estimateSid(now), prev = estimateSid(now, true);
  const info = sid => jget(`/api/race/by-id/${encodeURIComponent(AUTH.guild)}/${sid}?user=${encodeURIComponent(AUTH.user)}`);
  const has = r => r && Array.isArray(r.pets) && r.pets.length;
  for (let d = 0; opened && d <= 10; d++) {
    const r = await info(next + d);
    if (has(r) && r.phase === 'betting') return next + d;
  }
  for (let d = 0; d <= PER_DAY; d++) if (has(await info(prev - d))) return prev - d;
  return prev;
}

function setSid(sid) {
  SID = sid; showN = 20;
  $('sidLabel').textContent = `R${sid}`;
  store({ guild: AUTH.guild, user: AUTH.user, sid: sid, site: AUTH.site || null });
  // このページの URL にも guild・user・race だけ載せる（トークンは載せない）。ブックマークすれば次からそのまま開ける
  const q = new URLSearchParams({ guild: AUTH.guild, user: AUTH.user, race: String(sid) });
  if (AUTH.site) q.set('site', AUTH.site);
  if (!EMBED) try { history.replaceState(null, '', `${location.pathname}?${q}`); } catch (e) {}   // レースサイトの URL は触らない
  refresh();
}

$('go').onclick = () => {
  const a = parseUrl($('url').value);
  if (!a) { status('URL から guild と user を読み取れませんでした（レースサイトのリンクをそのまま貼ってください）', true); return; }
  $('url').value = '';               // トークン入りの URL を画面に残さない
  AUTH = { guild: a.guild, user: a.user, site: a.site || (AUTH && AUTH.site) || null };
  setSid(Number.isFinite(a.sid) ? a.sid : (SID || 0));
};
$('url').addEventListener('keydown', e => { if (e.key === 'Enter') $('go').click(); });
$('refresh').onclick = () => refresh();
// 番号は1日12ずつ進むが、使うのはその日のレースの数（平日6・土日8）だけ。残りは欠番なので飛ばす
const stepSid = (sid, dir) => {
  const off = s => ((s - ANCHOR.sid) % PER_DAY + PER_DAY) % PER_DAY;
  const dayOf = s => ANCHOR.day + Math.floor((s - ANCHOR.sid) / PER_DAY) * 864e5;
  do sid += dir; while (off(sid) >= slotsOf(dayOf(sid)).length);
  return sid;
};
$('prev').onclick = () => { if (SID > 0) setSid(stepSid(SID, -1)); };
$('next').onclick = () => setSid(stepSid(SID, 1));
$('more').onclick = () => { showN += 20; renderTri(); };
$('auto').onchange = () => {
  clearInterval(autoTimer); autoTimer = null;
  if ($('auto').checked) autoTimer = setInterval(() => { if (!busy) refresh(); }, AUTO_SEC * 1000);
};
if (EMBED) $('bmPanel').hidden = true;
setInterval(tick, 1000);

(async () => {
  try { await loadModel(); } catch (e) { status(`エラー: ${e.message || e}`, true); return; }
  // 開いた URL（ブックマーク）か、このブラウザに覚えている guild・user で、今の時刻の最新レースを開く。トークンは使わない
  const a = parseUrl(location.href) || restore();
  if (a && a.guild && a.user) {
    AUTH = { guild: a.guild, user: a.user, site: a.site || null };
    if (!EMBED) try { history.replaceState(null, '', location.pathname); } catch (e) {}   // トークンを早めにアドレスバーから消す
    status('最新のレースを探しています…');
    if (API === null && !(await resolveApi())) { $('sidLabel').textContent = ''; status(NO_API, true); return; }
    setSid(await findOpen(Date.now()));
  } else {
    status('レースサイトのURLを貼って「読み込む」を押してください');
  }
})();

})();
