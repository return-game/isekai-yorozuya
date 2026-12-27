// クレーン「迷宮もぐり」の敵(No.590)。探索の戦いの敵(d3/src/foe.js)から、絵をゆがめる式と見せ方だけを写した小さな物。探索の d3/ とはつながっていない。
// 描き手(WebGL)はクレーンの画面と同じ物を使う: 画面を描く前に、同じ描き手の隅に敵を描き、#foe の中の <canvas> へ写す。
// 絵は games/a/big_crane_foe_….js(tools/tbl590_foe.py)。「迷宮もぐり」を選んだ時に読む。読めない時は今までのドット絵(#foe img)のまま。
(function () {
  var T = null, R = null, D = null, cur = null, sc = null, cam = null, dot = null, no = 0;
  var img = document.querySelector('#foe img'), cv = document.createElement('canvas'), x2 = cv.getContext('2d');
  cv.style.cssText = 'position:absolute;z-index:-1;display:none;pointer-events:none'; img.parentNode.insertBefore(cv, img);
  var clamp = function (v, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, v)); }, lerp = function (a, b, k) { return a + (b - a) * k; }, sm = function (a, b, v) { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  // 形をゆがめる式(探索と同じ)
  var DEF = `uniform float uH,uW,uSq,uLean,uWob,uPit,uT,uSoft;
vec3 deform(vec3 p){float h=clamp(p.y/uH,0.,1.),x=p.x/uW;float k=1./sqrt(max(.2,uSq));p.x*=mix(mix(k,1.,h*.5),k,.35)*(1.+uSoft*.03*sin(uT*1.7+h*3.));
 p.y*=uSq;p.x+=uW*uWob*(sin(h*5.2-uT*15.)*.055*h+sin(x*9.+uT*13.)*.016);p.y+=uH*uWob*(sin(x*6.5+uT*14.)*.045*(.3+h));
 p.x+=uLean*h*h*uH;p.z+=(1.-4.*x*x)*(.35+.65*sqrt(max(0.,h*(1.3-h))))*.10+uPit*h*h*uH;return p;}`;
  var END = '\n#include <colorspace_fragment>\n}';
  function clear() { if (!cur) return; sc.remove(cur.q, cur.pt, cur.sh); [cur.q, cur.pt, cur.sh].forEach(function (m) { m.geometry.dispose(); m.material.dispose(); }); cur.tex.dispose(); cur = null; }
  function off() { clear(); no++; cv.style.display = 'none'; img.style.visibility = ''; }
  function make(k, boss, im) {   // D[k] = {i:絵, l:浮く, s:やわらかい}
    var d = D[k], a = im.width / im.height, mh = boss ? 1.40 : 1.24, mw = boss ? 1.725 : 1.5, H = Math.min(mh, mw / a), W = H * a, lift = d.l > .6 ? Math.min(.35, mh - H) : d.l ? Math.min(.08, mh - H + .02) : 0;   // 1.5 = 前の絵の四角の1辺
    var t = new T.Texture(im); t.colorSpace = 'srgb'; t.anisotropy = 4; t.needsUpdate = true;
    var u = { uH: { value: H }, uW: { value: W }, uSq: { value: 1 }, uLean: { value: 0 }, uWob: { value: 0 }, uPit: { value: 0 }, uT: { value: 0 }, uSoft: { value: d.s ? 1 : 0 }, tS: { value: t }, uHit: { value: 0 }, uDis: { value: 0 }, uFade: { value: 0 } };
    var q = new T.Mesh(new T.PlaneGeometry(W, H, 26, 20).translate(0, H / 2, 0), new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: DEF + 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(deform(position),1.);}', fragmentShader: `uniform sampler2D tS;uniform float uHit,uDis,uFade,uT;varying vec2 vU;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
void main(){vec4 t=texture2D(tS,vU);if(t.a<.02)discard;vec2 q=vU*2.-1.;vec3 n=normalize(vec3(q.x*.9,q.y*.8,.75));vec3 c=t.rgb*(.86+.34*max(0.,dot(n,normalize(vec3(-.5,.7,.5)))))*vec3(1.05,1.,.94)*1.06;   // 絵に丸みの陰を足す
 float e=texture2D(tS,vU+vec2(-.012,.016)).a;c+=vec3(1.,.72,.42)*(1.-e)*t.a*t.rgb*.35;c=mix(c,vec3(1.3,1.2,1.),uHit);float al=t.a*uFade;
 if(uDis>0.){float d=n2(vU*vec2(26.,20.))*.55+n2(vU*vec2(9.,7.))*.25+(1.-vU.y)*.35-uDis*1.25+.08;if(d<0.)discard;c+=mix(t.rgb*1.5,vec3(1.,.95,.7),.6)*smoothstep(.16,.0,d)*2.2;c=mix(c,t.rgb*1.6+.2,smoothstep(0.,.35,uDis)*.6);}
 gl_FragColor=vec4(c,al);${END}` }));
    q.frustumCulled = false; q.renderOrder = 2;
    // 足元の影
    var sh = new T.Mesh(new T.PlaneGeometry(W * .95, W * .20), new T.ShaderMaterial({ uniforms: { f: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float f;void main(){float r=dot(v,v);gl_FragColor=vec4(0.,0.,0.,f*pow(max(0.,1.-r),1.6));}' })); sh.renderOrder = 1;
    // 光の粒: 絵の色をそのまま拾う
    var nx = innerWidth < 1000 ? 40 : 64, ny = Math.max(4, Math.round(nx / a)), c = document.createElement('canvas'), ps = [], cs = [], rs = []; c.width = nx; c.height = ny;
    var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, nx, ny); var px = x.getImageData(0, 0, nx, ny).data;
    for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) { var o = (j * nx + i) * 4; if (px[o + 3] < 128) continue; ps.push(((i + .5) / nx - .5) * W, (1 - (j + .5) / ny) * H, .1); cs.push(Math.pow(px[o] / 255, 2.2), Math.pow(px[o + 1] / 255, 2.2), Math.pow(px[o + 2] / 255, 2.2)); rs.push(Math.random(), Math.random()); }
    var g = new T.BufferGeometry(), at = function (L, n) { return new T.BufferAttribute(new Float32Array(L), n); }; g.setAttribute('position', at(ps, 3)); g.setAttribute('c', at(cs, 3)); g.setAttribute('r', at(rs, 2));
    var pt = new T.Points(g, new T.ShaderMaterial({ uniforms: { uD: { value: 0 }, uPx: { value: 400 }, uH: { value: H } }, transparent: true, depthTest: false, depthWrite: false, blending: 2, vertexShader: `attribute vec3 c;attribute vec2 r;uniform float uD,uPx,uH;varying vec3 vC;varying float a;void main(){float h=position.y/uH,t=uD*2.6-((1.-h)*.55+r.x*.45);float k=clamp(t/(1.1+r.y),0.,1.);vec3 p=position;p.y+=k*k*(.35+r.x*.8);p.x+=sin(k*5.+r.x*30.)*(.05+k*.24)+position.x*k*.25;p.z+=k*(r.y-.3)*.7;a=step(.001,t)*smoothstep(0.,.08,k)*pow(1.-k,1.3);vC=mix(c*1.6,vec3(1.,.93,.62),.35+.4*r.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=uPx*(.022+.04*r.y)*(1.-.5*k)/gl_Position.w;}`,
      fragmentShader: 'varying vec3 vC;varying float a;void main(){float r=length(gl_PointCoord*2.-1.),b=pow(max(0.,1.-r),1.6);gl_FragColor=vec4(vC*1.5+vec3(.6)*pow(b,3.),b*a);' + END }));
    pt.frustumCulled = false; pt.renderOrder = 3; pt.visible = false; sc.add(sh, q, pt);
    cur = { k: k, boss: boss, q: q, u: u, pt: pt, sh: sh, tex: t, H: H, W: W, lift: lift, soft: !!d.s, ph: Math.random() * 6, sq: .8, vs: 0, lean: 0, vl: 0, wob: 0, hit: 0, push: 0, fade: 0, dis: -1, atk: -1, t: 0 };
  }
  // 置く所: PC では箱の右の柱と画面の右端の間に収める(前の絵の真ん中から、はみ出す分だけ右へ)。スマホは前の絵の所のまま。返す=[大きさの倍率, 右へずらす px]
  var LP = { k: '' };
  function place(B) {
    var W = innerWidth, H = innerHeight, k = W + ',' + H + ',' + B + ',' + cur.W + ',' + cur.k; if (LP.k === k) return LP; LP = { k: k, g: 1, x: 0 }; if (W < 1000 || W / H < 1) return LP;
    // 箱の右の柱(3.02, 4.1, 1.5)が画面のどこに来るか。crane.html の fit() と同じカメラ(ゆれは入れない)
    var a = W / H, d = Math.max(11.2, 11.2 * 1.17 / a), cy = d * .52 + 1.2, cz = d * .84, fy = 1.45 - cy, l = Math.hypot(fy, cz), z = ((4.1 - cy) * fy + (1.5 - cz) * -cz) / l, L = W / 2 + 3.02 / z / Math.tan(Math.PI / 10) * H / 2 + 8, r = W - 12;
    var c = img.parentNode.getBoundingClientRect(), mid = c.left + c.width / 2, w = cur.W * B / 1.5, g = clamp((r - L) * (cur.boss ? 1 : .9) / w, .62, 1); w *= g; LP.g = g; LP.x = Math.min(r - w / 2, Math.max(mid, L + w / 2)) - mid; return LP;
  }
  function step(dt) {
    var f = cur, u = f.u, dead = f.dis >= 0; f.t += dt; f.ph += dt * (f.soft ? 1.55 : 1.1) * 1.3; f.fade = Math.min(1, f.fade + dt * 5);
    var tq = 1 + (dead ? 0 : Math.sin(f.ph) * (f.soft ? .032 : .017)), tl = dead ? 0 : Math.sin(f.ph * .5) * (f.soft ? .020 : .014), tz = 0, ty = 0, tx = 0, pit = 0, R0 = 1.05;
    if (f.atk >= 0) {   // 0〜.27 身を縮める → .45 で当たる → .82 までに戻る。前の動き(0.4秒・0.2秒で当たる)に合わせて 2.2倍の速さ
      f.atk += dt * 2.2; var a = f.atk, j = f.soft ? .30 : .12, v;
      if (a < .27) { v = sm(.03, .27, a); tq -= v * (f.soft ? .30 : .12); tz = -.25 * v; pit = -.10 * v; }
      else if (a < .45) { v = (a - .27) / .18; tq += .16 * Math.sin(v * 2.4); tz = lerp(-.25, R0, v * v); ty = Math.sin(v * Math.PI * .8) * j; pit = lerp(-.10, .22, v); }
      else { v = sm(.50, .86, a); tz = lerp(R0, 0, v); tq -= .22 * (1 - v) * (f.soft ? 1 : .4); pit = .22 * (1 - v); ty = Math.sin(Math.min(1, v) * Math.PI) * j * .35; if (a > .86) { f.atk = -1; f.wob += f.soft ? .4 : 0; } }
      tx = -.16 * Math.max(0, tz); ty -= .14 * Math.max(0, tz);   // 手前(箱の方)へ
    }
    var ks = f.soft ? 150 : 260, cs = f.soft ? 11 : 24, at = f.atk >= 0;
    for (var i = 0; i < 4; i++) { var h = dt / 4; f.vs += ((tq - f.sq) * (at ? ks * 6 : ks) - f.vs * (at ? cs * 3 : cs)) * h; f.sq = clamp(f.sq + f.vs * h, .45, 1.4); f.vl += ((tl - f.lean) * (f.soft ? 120 : 220) - f.vl * (f.soft ? 8 : 18)) * h; f.lean += f.vl * h; }
    f.wob *= Math.exp(-dt * (f.soft ? 2.6 : 6)); f.hit *= Math.exp(-dt * (dead ? 3 : 9)); f.push *= Math.exp(-dt * 7);
    if (dead) { f.dis += dt * 2.1; f.pt.visible = f.dis < 1.6; f.pt.material.uniforms.uD.value = f.dis; f.q.visible = f.dis < 1; }
    u.uSq.value = f.sq; u.uLean.value = clamp(f.lean, -.3, .3); u.uWob.value = f.wob * .75; u.uPit.value = pit - f.push * .35; u.uT.value = f.t; u.uHit.value = clamp(f.hit) * .55; u.uFade.value = f.fade; u.uDis.value = Math.max(0, f.dis);
    f.q.position.set(tx, ty + f.lift * (1 + (dead ? 0 : .14 * Math.sin(f.ph * .8))), tz - f.push); f.pt.position.set(0, f.lift, 0);
    f.sh.position.set(tx, .02 - .14 * Math.max(0, tz), tz * .9); f.sh.material.uniforms.f.value = f.fade * (dead ? Math.max(0, 1 - f.dis * 1.4) : 1) * .62 * (1 - clamp(ty, 0, .5) * .7) * (f.lift > .1 ? .6 : 1);
  }
  window.CFOE = {
    file: null, ok: false,
    init: function (o) { T = o; sc = new T.Scene(); cam = new T.PerspectiveCamera(36.8699, 1, .1, 30); cam.position.set(0, .75, 4.5); cam.updateMatrixWorld(); },
    load: function () { return TBL.more('魔物を呼んでいます…', this.file).then(function (d) { D = d; CFOE.ok = !!d; }); },   // 読めなくても終わる(ドット絵で出る)
    url: function (k) { return D && D[k] ? D[k].i : ''; },
    show: function (k, boss) {
      off(); if (!T || !D || !D[k]) return; var n = no, im = new Image(); img.style.visibility = 'hidden';
      im.onload = function () { if (n !== no) return; try { make(k, boss, im); } catch (e) { off(); } }; im.onerror = function () { if (n === no) off(); }; im.src = D[k].i;
    },
    hit: function (d) { var f = cur; if (!f || f.dis >= 0) return; var k = clamp(.45 + d / 22, .5, 1.4); f.hit = Math.min(1, .55 + .35 * k); f.vl += (Math.random() < .5 ? -1 : 1) * k * (f.soft ? 1.6 : .9); f.vs -= k * (f.soft ? 3.4 : 1.3); f.wob = Math.min(1.6, f.wob + k * (f.soft ? .75 : .10)); f.push += k * (f.soft ? .5 : .38); },
    atk: function () { if (cur && cur.dis < 0) cur.atk = 0; },
    die: function () { if (cur && cur.dis < 0) { cur.dis = 0; cur.atk = -1; } },
    draw: function (R, dt) {   // クレーンの画面を描く直前に呼ばれる
      if (!cur || !img.parentNode.classList.contains('on')) { if (cv.style.display !== 'none') cv.style.display = 'none'; return; }
      if (cur.dis > 1.6) { off(); img.style.visibility = 'hidden'; return; }
      var B = img.offsetWidth; if (!B) return; step(dt); var lay = place(B); sc.scale.setScalar(lay.g); sc.updateMatrixWorld();
      var s = { set: function (x, y) { this.x = x; this.y = y; return this; } }; R.getSize(s); var pr = R.getPixelRatio(), n = Math.floor(Math.min(2 * B, s.x, s.y)), p = Math.floor(n * pr), top = img.offsetTop + (img.offsetHeight - B) / 2;
      if (cv.width !== p) cv.width = cv.height = p; else x2.clearRect(0, 0, p, p);
      var st = cv.style; st.display = 'block'; st.width = st.height = 2 * B + 'px'; st.left = img.offsetLeft - B / 2 + lay.x + 'px'; st.top = top - B / 2 + 'px'; cur.pt.material.uniforms.uPx.value = p * 1.5;
      R.setScissorTest(true); R.setScissor(0, 0, n, n); R.setViewport(0, 0, n, n); R.render(sc, cam); x2.drawImage(R.domElement, 0, R.domElement.height - p, p, p, 0, 0, p, p);
      R.setScissorTest(false); R.setViewport(0, 0, s.x, s.y);
    }
  };
})();
