(function () {
  var sidebar = document.querySelector('.sidebar');
  if (!sidebar || sidebar.querySelector('.tech-bg-layer')) return;

  var layer = document.createElement('div');
  layer.className = 'tech-bg-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML =
    '<div class="tech-bg-grid"></div>' +
    '<div class="tech-bg-glow"></div>' +
    '<canvas class="tech-bg-canvas"></canvas>';
  sidebar.prepend(layer);

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion) return;

  var canvas = layer.querySelector('.tech-bg-canvas');
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var width = 0;
  var height = 0;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var mouse = { x: null, y: null };
  var particles = [];
  var MAX_DIST = 110;
  var MOUSE_DIST = 135;

  function targetCount() {
    var area = width * height;
    return Math.max(24, Math.min(55, Math.round(area / 12000)));
  }

  function createParticle() {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.34,
      vy: (Math.random() - 0.5) * 0.34 - 0.06,
      r: Math.random() * 1.4 + 0.8,
      color: Math.random() > 0.35 ? '56, 189, 248' : '129, 140, 248'
    };
  }

  function resize() {
    var rect = sidebar.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var desired = targetCount();
    while (particles.length < desired) particles.push(createParticle());
    if (particles.length > desired) particles.length = desired;
  }

  sidebar.addEventListener('mousemove', function (e) {
    var rect = sidebar.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });

  sidebar.addEventListener('mouseleave', function () {
    mouse.x = null;
    mouse.y = null;
  });

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + p.color + ', 0.65)';
      ctx.fill();

      for (var j = i + 1; j < particles.length; j++) {
        var q = particles[j];
        var dx = p.x - q.x;
        var dy = p.y - q.y;
        var dist = Math.hypot(dx, dy);
        if (dist < MAX_DIST) {
          var alpha = (1 - dist / MAX_DIST) * 0.24;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = 'rgba(56, 189, 248, ' + alpha.toFixed(3) + ')';
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }

      if (mouse.x !== null) {
        var mdx = p.x - mouse.x;
        var mdy = p.y - mouse.y;
        var mdist = Math.hypot(mdx, mdy);
        if (mdist < MOUSE_DIST) {
          var malpha = (1 - mdist / MOUSE_DIST) * 0.42;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = 'rgba(125, 211, 252, ' + malpha.toFixed(3) + ')';
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(draw);
  }

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(resize).observe(sidebar);
  } else {
    window.addEventListener('resize', resize);
  }

  resize();
  draw();
})();
