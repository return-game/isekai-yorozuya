// 遊技場の台と本編(灯り亭)をつなぐ(No.490)。本編は iframe で games/<台>.html#<JSON> を開く。
// JSON: { game, met:[会った住人のid], first:[最初の相手] }。台は TBL.ok(id) で相手を絞り、TBL.result(結果)・TBL.close() で本編へ返す。
(function () {
  var P = {}; try { P = JSON.parse(decodeURIComponent(location.hash.slice(1))) || {}; } catch (e) { }
  var inT = false; try { inT = window.parent !== window; } catch (e) { }
  function send(o) { if (!inT) return; o.tbl = P.game || ''; try { window.parent.postMessage(o, location.origin === 'null' ? '*' : location.origin); } catch (e) { } }
  window.TBL = {
    inT: inT, game: P.game || '', met: Array.isArray(P.met) ? P.met : null, first: Array.isArray(P.first) ? P.first : null,
    ok: function (id) { return !this.met || this.met.indexOf(id) >= 0; },
    result: function (r) { send({ type: 'result', r: r }); },
    close: function () { send({ type: 'close' }); }
  };
})();
