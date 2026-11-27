/* ============================================================
   SHA-256 en JavaScript puro.
   Se usa para guardar las contraseñas cifradas (hash + sal),
   nunca en texto plano.
   ============================================================ */
window.App = window.App || {};

(function () {
  "use strict";

  function primos(cantidad) {
    var lista = [];
    for (var n = 2; lista.length < cantidad; n++) {
      var esPrimo = true;
      for (var i = 0; i < lista.length && lista[i] * lista[i] <= n; i++) {
        if (n % lista[i] === 0) { esPrimo = false; break; }
      }
      if (esPrimo) lista.push(n);
    }
    return lista;
  }

  function fraccion32(x) { return ((x - Math.floor(x)) * 4294967296) >>> 0; }

  var P = primos(64);
  var K = P.map(function (p) { return fraccion32(Math.cbrt(p)); });
  var H0 = P.slice(0, 8).map(function (p) { return fraccion32(Math.sqrt(p)); });

  function rotar(x, n) { return (x >>> n) | (x << (32 - n)); }

  function sha256(texto) {
    var utf8 = unescape(encodeURIComponent(String(texto)));
    var bytes = [];
    for (var i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));
    var bits = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var alto = Math.floor(bits / 4294967296), bajo = bits >>> 0;
    for (i = 3; i >= 0; i--) bytes.push((alto >>> (i * 8)) & 255);
    for (i = 3; i >= 0; i--) bytes.push((bajo >>> (i * 8)) & 255);

    var H = H0.slice();
    var w = new Array(64);
    for (var off = 0; off < bytes.length; off += 64) {
      for (i = 0; i < 16; i++) {
        var j = off + i * 4;
        w[i] = (bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3];
      }
      for (i = 16; i < 64; i++) {
        var s0 = rotar(w[i - 15], 7) ^ rotar(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        var s1 = rotar(w[i - 2], 17) ^ rotar(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = rotar(e, 6) ^ rotar(e, 11) ^ rotar(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        var S0 = rotar(a, 2) ^ rotar(a, 13) ^ rotar(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (x) { return ("00000000" + (x >>> 0).toString(16)).slice(-8); }).join("");
  }

  App.sha256 = sha256;
})();
