// No.609: クレーン「橋渡し」の箱入りアクスタ。台(crane.html)の中から CACS を呼ぶ(tools/tbl609_crane.py が呼ぶ所を足す)。
// 形は ../acs/acst.js(倉庫の飾り棚と同じ物)。人の絵は本編の ../img/ch_<ID>_normal.webp を、箱を出す時にその人の分だけ読む。
// 読めない時は、前の紙の箱(old)で遊べる。つかむ計算・箱の大きさ・重さには触らない。
(function () {
  if (!window.ACST || location.protocol === 'file:') return;   // PC で直に開いた時は、絵を立体に貼れないので紙の箱
  var T, env, IM = {}, nxt = null, cur = null, wait = false, S = null, seq = 0, sc2, cam2, veil, txt;
  function load(k) { return IM[k] = IM[k] || ACST.img('../img/ch_' + k + '_normal.webp').then(function (i) { IM[k].im = i; return i; }, function () { delete IM[k]; return null; }); }
  function keep(L) { Object.keys(IM).forEach(function (k) { if (L.indexOf(k) < 0) delete IM[k]; }); }
  function build(k, im) { var f = ACST.stand(k, im), b = ACST.box(k, f), g = new T.Group(); b.rotation.x = -Math.PI / 2; g.add(b); return { k: k, g: g, box: b, fig: f }; }
  function drop() { if (cur) { ACST.free(cur.g); cur = null; } }
  function rnd(L) { return L[Math.random() * L.length | 0]; }
  var CACS = window.CACS = {
    init: function (t, scene) { T = t; T.Texture = t.Texture; ACST.init(t); env = scene; },
    get wait() { return wait; },
    // 次の人を先に決めて、絵を読んでおく(箱が出る時に待たせない)
    pre: function (L) { if (L.length) { if (!nxt || L.indexOf(nxt) < 0) nxt = rnd(L); load(nxt); } },
    who: function (L) { var k = nxt && L.indexOf(nxt) >= 0 ? nxt : rnd(L); nxt = null; return k; },
    // 箱を出す。絵が届くまでは箱を見せず、つかむのも待つ。6秒で紙の箱に
    put: function (k, old) {
      drop(); var me = ++seq, h = new T.Group(), p = load(k); keep([k]); wait = false;
      function on(im) { if (me !== seq) return; wait = false; try { if (!im) throw 0; cur = build(k, im); h.add(cur.box.parent); } catch (e) { drop(); h.add(old()); } }
      if (p.im) on(p.im); else { wait = true; var t = setTimeout(function () { on(null); me = -1; }, 6000); p.then(function (i) { clearTimeout(t); on(i); }); }
      return h;
    },
    pic: function (k) { var p = ACST.pic(k); return p ? '../acs/pic/' + p : ''; },
    // 初めて取った時: 箱が手前に来る → 前が開く → 出てきて1回転 → 台詞。押すと飛ばす。{end} が終わったら次の箱
    show: function (k, n, line, name) {
      if (!cur || cur.k !== k || S) return null;
      if (!sc2) { sc2 = ACST.scene(null); cam2 = new T.PerspectiveCamera(26, 1, .1, 60); veil = new T.Mesh(new T.PlaneGeometry(90, 90), new T.MeshBasicMaterial({ color: '#0b0709', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); veil.position.z = -6; veil.renderOrder = -9; sc2.add(veil); }
      sc2.environment = env.environment; var c = cur; cur = null; var g = new T.Group(), b = c.box; b.rotation.x = 0; g.add(b); sc2.add(g); var f = b.userData.fig, h = new T.Group(); 
      txt = document.createElement('div'); txt.id = 'acst'; txt.innerHTML = '<b></b><span></span><i></i>'; txt.children[0].textContent = name; txt.children[1].textContent = n + '回で取った'; document.body.appendChild(txt);
      var ok, end = new Promise(function (r) { ok = r; }); S = { t: 0, g: g, b: b, f: f, h: h, c: c, ok: ok, line: line, k: k, st: 0, fy: f.position.y, fk: f.scale.x };
      addEventListener('pointerdown', tap, true); addEventListener('keydown', tap, true); return { end: end };
    },
    stop: function () { nxt = null; seq++; wait = false; fin(); drop(); keep([]); },
    draw: function (ren, dt) {
      if (!S) return; S.t += dt; var t = S.t, el = ren.domElement, w = el.width, h = el.height, a = w / h, e = function (x, y) { var q = Math.max(0, Math.min(1, (t - x) / (y - x))); return q * q * (3 - 2 * q); };
      var A = e(0, .5), B = e(.5, .92), C = e(.82, 1.35), D = e(1.3, 2.35), H = Math.max(3.1, 1.9 / a);
      cam2.aspect = a; cam2.fov = 2 * Math.atan(H / 2 / 9) * 57.2958; cam2.updateProjectionMatrix(); cam2.position.set(0, .55, 9); cam2.lookAt(0, -.05, 0);
      veil.material.opacity = .72 * Math.min(1, t / .3);
      S.g.position.set(0, -2.2 * (1 - A) - .0 * C, -3 * (1 - A) - 1.5 * C); S.g.rotation.set(-1.1 * (1 - A), -.30 * A + 5.2 * (1 - A), 0); S.b.userData.open(B);
      var q = S.f; q.position.set(.727 * C, S.fy + (-.94 - S.fy) * C, 2.35 * C); q.scale.setScalar(S.fk + (1 - S.fk) * C); q.rotation.y = .30 * C + D * 6.2832;
      if (S.st < 1 && t > .5) { S.st = 1; STG.se('cas_chip', .5); }
      if (S.st < 2 && t > .95) { S.st = 2; STG.se('cas_bonus', .6); STG.se('rc_cheer', .5); STG.FX.conf(2); txt.className = 'on'; }
      if (S.st < 3 && t > 1.5) say();
      if (S.st < 4 && t > 2.2) { S.st = 4; if (window.TBL && TBL.acs) { txt.children[2].textContent = '倉庫の「アクスタ」に飾った'; txt.className = 'on two'; } }
      var ac = ren.autoClear; ren.autoClear = false; ren.clearDepth(); ren.render(sc2, cam2); ren.autoClear = ac;
      if (t > 3.3) fin();
    }
  };
  function say() { S.st = 3; STG.say(S.line, 'sm', 4, S.k); }
  function tap(e) {   // 押すとすぐ終わる(「やめる」と音のボタンは、そのまま押せる)
    if (!S || S.t < .15 || (e.target.closest && e.target.closest('#qt,#sd')) || (e.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter' && e.key !== 'Escape')) return;
    e.stopPropagation(); e.preventDefault(); if (S.st < 3) say(); if (window.TBL && TBL.acs) STG.pop('倉庫の「アクスタ」に飾った', 'white', .4, 1.4); fin();
  }
  function fin() { if (!S) return; var s = S; S = null; removeEventListener('pointerdown', tap, true); removeEventListener('keydown', tap, true); sc2.remove(s.g); ACST.free(s.c.box); if (txt) { txt.remove(); txt = null; } s.ok(); }
})();
