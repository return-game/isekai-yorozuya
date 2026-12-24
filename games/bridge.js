// 遊技場の台と本編(灯り亭)をつなぐ(No.490)。本編は iframe で games/<台>.html#<JSON> を開く。
// 本編の絵を使う台は、写しを持たずに本編から受け取る(TBL.lux など・No.502)。
// JSON: { game, met:[会った住人のid], first:[最初の相手] }。台は TBL.ok(id) で相手を絞り、TBL.result(結果)・TBL.close() で本編へ返す。
(function () {
  var P = {}; try { P = JSON.parse(decodeURIComponent(window.krArgs || location.hash.slice(1))) || {}; } catch (e) { }
  var inT = false; try { inT = window.parent !== window; } catch (e) { }
  function send(o) { if (!inT) return; o.tbl = P.game || ''; try { window.parent.postMessage(o, location.origin === 'null' ? '*' : location.origin); } catch (e) { } }
  window.TBL = {
    practice: P.practice === true,   // No.562: 駆け抜けの遊び方の窓から「練習の道を走る」
    inT: inT, game: P.game || '', met: Array.isArray(P.met) ? P.met : null, first: Array.isArray(P.first) ? P.first : null,
    place: P.place || null,   // No.569: 台を開いた場所('desk'=商人ギルドの帳場・'treasury'=王家の宝物庫)
    // No.569: 宝の目利きの途中の勝負と印。親(本編)の TBL_MEK が店のセーブ(G.tbl.mek)へ入れる。get()=写し・set(o)
    mek: (function () { try { return inT && window.parent.TBL_MEK || null; } catch (e) { return null; } })(),
    ok: function (id) { return !this.met || this.met.indexOf(id) >= 0; },
    result: function (r) { send({ type: 'result', r: r }); },
    close: function () { send({ type: 'close' }); },
    // No.502: 本編の贅沢品(絵・名前・区分・d・王家)。親(本編)の TBL_LUX から受け取る。親が無い時(単体で開いた時)は ../lux.js の絵だけ({img})。
    // No.518: 本編の絵を写さずに読む。品のアイコン(px)=親の __PX/贅沢品(lx)=親の LX_IMG(開く前に本編が読み込む)。
    //   単体で開いた時は正本の assets を見る(本編の dist には無い)。
    px: function (n) { try { var P = inT && window.parent.__PX; if (P && P[n]) return P[n]; } catch (e) { } return '../assets/px/' + n + '.png'; },
    // No.523: 本編の音(効果音 se_…・曲)を写さずに読む。本編の bgm/ は games/ の隣(PC 直下・GitHub Pages とも)
    snd: function (n) { return '../bgm/' + n; },
    // No.526: 港のクラブのカジノ(竜のパチンコ)。親(本編)の TBL_CAS: coins()・lend(枚)=借りられたら true・pay(玉, 差し引き)=戻した枚数・set()=今夜の設定・save()/keep(o)=途中の台
    cas: (function () { try { return inT && window.parent.TBL_CAS || null; } catch (e) { return null; } })(),
    // No.562: 冒険者の駆け抜け。帳面は本編のセーブ(src/run.js の TBL_RUN): state()・start()・gate(道, 何番目)・keep()・end()・trade(道, レア)・pref()
    run: (function () { try { return inT && window.parent.TBL_RUN || null; } catch (e) { return null; } })(),
    lx: function (n) { try { var L = inT && window.parent.LX_IMG; if (L && L[n]) return L[n]; } catch (e) { } return '../assets/lux/' + n + '.webp'; },
    // No.518: ガンツの穴掘り。dig(段)=その盤に埋める品 {left, items:[{id,n,img,rare}]}・digEnd(品のid)=持ち帰り(倉庫へ){ok:[…], left}
    dig: function (li) { try { if (inT && window.parent.TBL_DIG) return window.parent.TBL_DIG(li); } catch (e) { } return null; },
    digEnd: function (ids) { try { if (inT && window.parent.TBL_DIGEND) return window.parent.TBL_DIGEND(ids); } catch (e) { } return null; },
    lux: function () {
      try { if (inT && window.parent.TBL_LUX) return Promise.resolve(window.parent.TBL_LUX()).catch(function () { return null; }); } catch (e) { }
      return new Promise(function (ok) { var s = document.createElement('script'); s.src = '../lux.js'; s.onload = s.onerror = function () { ok(window.LX_IMG ? { img: window.LX_IMG } : null); }; document.head.appendChild(s); });
    }
  };
})();
