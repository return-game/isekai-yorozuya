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
    // No.609: アクスタ(クレーンの橋渡し)。親(本編)の TBL_ACS: get()={got:{人:回数},all}・add(人, 回数)・all()。親が無い時は null(台が端末に残す)
    acs: (function () { try { return inT && window.parent.TBL_ACS || null; } catch (e) { return null; } })(),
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
  // No.589: 重い絵と形(games/a/big_….js)。先には落とさず、その台を開いた時に取る(sw.js の LAZY がしまうので、2回目からは通信なし)。
  // big(台の名前, [[ファイル, 大きさ]]) は、全部そろって window に入ったら終わる。幕は #ov(最初の窓)が出たら消える。読めない時は「もう一度」と「学院に戻る」。
  TBL.big = function (name, files) {
    var tot = files.reduce(function (a, f) { return a + f[1]; }, 0), got = files.map(function () { return 0; }), txt = files.map(function () { return null; });
    var v = document.createElement('div'), ready = false, timer = 0; v.id = 'bigv';
    v.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:#0a0608;color:#f7ecd4;text-align:center;padding:16px;font-family:inherit';
    v.innerHTML = '<div style="width:min(420px,86vw)"><div style="font-size:26px;font-weight:700;margin-bottom:14px"></div><div style="height:14px;border-radius:8px;background:#2a1c18;border:1px solid #a97f3d;overflow:hidden"><i style="display:block;height:100%;width:0;background:linear-gradient(90deg,#a8641c,#ffd75e)"></i></div><p style="margin:12px 0 0;font-size:16px;line-height:1.7"></p><div style="display:none;gap:10px;justify-content:center;margin-top:14px;flex-wrap:wrap"></div></div>';
    var box = v.firstChild, bar = box.children[1], fill = bar.firstChild, msg = box.children[2], btn = box.children[3]; box.children[0].textContent = name;
    function add() { if (document.body) document.body.appendChild(v); else document.addEventListener('DOMContentLoaded', add); } add();
    function b(t, f) { var e = document.createElement('button'); e.textContent = t; e.style.cssText = 'font:inherit;font-size:17px;font-weight:700;padding:10px 22px;border-radius:12px;border:2px solid #d9a95a;background:#3a2218;color:#ffe9b8;cursor:pointer'; e.onclick = f; btn.appendChild(e); }
    function mb(n) { return (n / 1048576).toFixed(1); }
    function show() { var n = got.reduce(function (a, x) { return a + x; }, 0), p = Math.min(1, n / tot); fill.style.width = (p * 100).toFixed(1) + '%'; msg.innerHTML = '台を運んでいます… ' + Math.floor(p * 100) + '%(' + mb(Math.min(n, tot)) + ' / ' + mb(tot) + 'MB)'; }
    function fail(again, t) { if (ready) return; msg.innerHTML = t; btn.innerHTML = ''; b('もう一度', again); if (inT) b('学院に戻る', function () { TBL.close(); }); btn.style.display = 'flex'; }
    function one(i) {   // 30秒なにも届かなければ、読めなかった事にする
      if (txt[i] !== null) return Promise.resolve();
      var ac = new AbortController(), t = 0, beat = function () { clearTimeout(t); t = setTimeout(function () { ac.abort(); }, 30000); }; got[i] = 0; beat();
      if (location.protocol === 'file:') return new Promise(function (ok, ng) {   // PC で直に開いた時は fetch が使えないので <script> で読む
        var e = document.createElement('script'); TBL.bigIn = function (n, d) { txt[n] = d; got[n] = files[n][1]; }; e.src = files[i][0];
        e.onload = function () { clearTimeout(t); e.remove(); show(); txt[i] ? ok() : ng(); }; e.onerror = function () { clearTimeout(t); e.remove(); ng(); }; document.head.appendChild(e);
      });
      return fetch(files[i][0], { signal: ac.signal }).then(function (r) {
        if (!r.ok) throw new Error(files[i][0] + ' ' + r.status);
        if (!r.body || !r.body.getReader) return r.text();
        var rd = r.body.getReader(), dec = new TextDecoder(), s = [];
        return (function next() { return rd.read().then(function (x) { if (x.done) { s.push(dec.decode()); return s.join(''); } beat(); got[i] += x.value.length; s.push(dec.decode(x.value, { stream: true })); show(); return next(); }); })();
      }).then(function (s) { txt[i] = JSON.parse(s.slice(s.indexOf(',') + 1, s.lastIndexOf(')')))   /* 中身は TBL.bigIn(番号,…); */; got[i] = files[i][1]; show(); }).finally(function () { clearTimeout(t); });
    }
    function put() {
      txt.forEach(function (L) { L.forEach(function (e) { var o = window, q = e[0], n = q.length - 1; for (var i = 0; i < n; i++) o = o[q[i]] = o[q[i]] || {}; o[q[n]] = e[1]; }); }); txt = null;
      msg.textContent = '台を組み立てています…';
      // 組み立ての途中で止まった時(WebGL が使えないなど)。間に合えば幕はそのまま消える
      var stop = function () { fail(function () { location.reload(); }, '台を開けませんでした。'); };
      addEventListener('error', function (e) { if (e.error) stop(); }); addEventListener('unhandledrejection', stop); timer = setTimeout(stop, 90000);
      var ov = document.getElementById('ov'), done = function () { if (ready || !ov.classList.contains('on')) return; ready = true; clearTimeout(timer); mo.disconnect(); v.remove(); }, mo = new MutationObserver(done);
      mo.observe(ov, { attributes: true, attributeFilter: ['class'] });
      return new Promise(function (ok) { requestAnimationFrame(function () { setTimeout(ok, 0); }); });   // 言葉を1回描いてから組み立てる
    }
    return new Promise(function (ok) {
      (function go() { btn.style.display = 'none'; show(); Promise.all(files.map(function (_, i) { return one(i); })).then(function () { put().then(ok); }, function () { fail(go, '台を読み込めませんでした。<br>通信を確かめて、もう一度お試しください。'); }); })();
    });
  };
  // No.590: 台を開いた後で足す重い物を1つ読む(クレーンの「迷宮もぐり」の敵)。more(言葉, [ファイル, 大きさ]) → 中身。10秒なにも届かない・全部で60秒を超えた時は null(台は止めずに、前の絵で続ける)
  TBL.more = function (word, f) {
    var v = document.createElement('div'), ac = new AbortController(), t = 0, all = 0, late, key = function (e) { e.stopPropagation(); e.preventDefault(); };
    v.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:#0a0608;color:#f7ecd4;font-size:18px;opacity:0'; v.textContent = word; document.body.appendChild(v); addEventListener('keydown', key, true);
    late = setTimeout(function () { v.style.opacity = 1; }, 300);   // しまってある時は一瞬なので、出さない
    var beat = function () { clearTimeout(t); t = setTimeout(function () { ac.abort(); }, 10000); }; beat(); all = setTimeout(function () { ac.abort(); }, 60000);
    var stop = new Promise(function (_, ng) { ac.signal.addEventListener('abort', function () { ng(new Error('late')); }); });
    var get = location.protocol === 'file:' ? new Promise(function (ok, ng) { var e = document.createElement('script'), d = null; TBL.bigIn = function (n, o) { d = o; }; e.src = f[0]; e.onload = function () { e.remove(); d ? ok(d) : ng(); }; e.onerror = function () { e.remove(); ng(); }; document.head.appendChild(e); })
      : fetch(f[0], { signal: ac.signal }).then(function (r) {
        if (!r.ok) throw new Error(f[0] + ' ' + r.status); var rd = r.body.getReader(), dec = new TextDecoder(), s = '', n = 0;
        return (function next() { return rd.read().then(function (x) { if (x.done) { s += dec.decode(); return JSON.parse(s.slice(s.indexOf(',') + 1, s.lastIndexOf(')'))); } beat(); n += x.value.length; s += dec.decode(x.value, { stream: true }); v.textContent = word + ' ' + Math.min(100, Math.floor(n / f[1] * 100)) + '%'; return next(); }); })();
      });
    return Promise.race([get, stop]).catch(function () { return null; }).then(function (d) { clearTimeout(t); clearTimeout(all); clearTimeout(late); removeEventListener('keydown', key, true); v.remove(); return d; });
  };
})();
