// Animated infinity favicon: Chrome and Safari show only the first frame of an SVG favicon,
// so a light runs along the loop here by redrawing a small canvas into the tab icon.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var link = document.querySelector('link[rel="icon"][href*="infinity.svg"]');
  if (!link) return;
  var S = 64, c = document.createElement('canvas');
  c.width = c.height = S;
  var g = c.getContext('2d');
  if (!g) return;
  var N = 96, pts = [];
  for (var i = 0; i < N; i++) {
    var t = 2 * Math.PI * i / N, d = 1 + Math.sin(t) * Math.sin(t);
    pts.push([S / 2 + S * 0.31 * Math.cos(t) / d, S / 2 + S * 0.36 * Math.sin(t) * Math.cos(t) / d]);
  }
  var bg = g.createRadialGradient(S * .35, S * .3, 1, S / 2, S / 2, S * .6);
  bg.addColorStop(0, '#3b1d6e'); bg.addColorStop(.55, '#1a0b33'); bg.addColorStop(1, '#0a0418');
  var ink = g.createLinearGradient(0, 0, S, S);
  ink.addColorStop(0, '#c084fc'); ink.addColorStop(.5, '#f0abfc'); ink.addColorStop(1, '#67e8f9');
  function loop(from, count) {
    g.beginPath();
    for (var k = 0; k <= count; k++) {
      var p = pts[(from + k) % N];
      k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
    }
  }
  var head = 0;
  function draw() {
    g.clearRect(0, 0, S, S);
    g.fillStyle = bg; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 1, 0, 7); g.fill();
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = ink; g.lineWidth = S * .075; loop(0, N); g.closePath(); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = S * .05; loop(head, 13); g.stroke();
    link.href = c.toDataURL('image/png');
    head = (head + 3) % N;
  }
  link.type = 'image/png';
  draw();
  setInterval(draw, 90);
})();
