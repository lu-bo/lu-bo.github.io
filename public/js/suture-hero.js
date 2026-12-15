/* Homepage hero, one instrument tie:
   1. The needle driver follows the needle straight through the wound.
   2. Forceps appear, grasp the exited tail, and lift it.
   3. That tail wraps once around the driver.
   4. The driver grasps the upper strand; the forceps move with it.
   5. The two instruments pull apart and the wound closes.
   Pauses off-screen. One still frame if motion is reduced. */
(function () {
  'use strict';

  var canvas = document.getElementById('suture-hero');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var box = canvas.parentNode;

  var W = 1440;
  var H = 560;
  var BITE_X = 740;
  var ENTER = 2.3;
  var EXIT = 5.2;
  var SETTLE = 6.6;
  var GRAB = 8.6;
  var LIFT = 10.6;
  var WRAP = 13.4;
  var REACH = 15.2;
  var TIGHT = 17.4;
  var HOLD = 18.8;
  var END = 20.6;
  var STILL = 17.6;
  var MID = 292;
  var POST = [590, 138];
  var GRAB_AT = [742, 146];
  var A0 = 0.35;
  var LOOP_R = 58;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SILK = '#f0d7a6';
  var METAL = '#ece6dc';
  var GOLD = '#e2be76';
  var INK = '#171717';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ramp(t, a, b) { return clamp((t - a) / (b - a), 0, 1); }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function opening(x) {
    var u = (x - BITE_X) / 210;
    var e = Math.max(0, 1 - u * u);
    return e * e;
  }

  function closure(t) {
    return smooth(ramp(t, REACH + 0.15, TIGHT)) * (1 - smooth(ramp(t, HOLD + 0.45, END)));
  }

  function upperY(x, t) {
    var y = MID - (1 - closure(t)) * 96 * opening(x);
    var press = 0;
    if (t >= 0.6 && t <= EXIT) press = Math.sin(ramp(t, 0.6, EXIT) * Math.PI);
    return y + press * 16 * Math.exp(-Math.pow((x - BITE_X) / 32, 2));
  }

  function lowerY(x, t) {
    var y = MID + (1 - closure(t)) * 96 * opening(x);
    var press = 0;
    if (t >= ENTER && t <= GRAB) press = Math.sin(ramp(t, ENTER, GRAB) * Math.PI);
    return y - press * 14 * Math.exp(-Math.pow((x - BITE_X) / 32, 2));
  }

  function entryPt(t) { return [BITE_X, upperY(BITE_X, t)]; }
  function exitPt(t) { return [BITE_X, lowerY(BITE_X, t)]; }

  function tailPt(t) {
    var exit = exitPt(t);
    return [BITE_X, exit[1] + 46];
  }

  function wrapOffset() {
    return [Math.cos(A0) * LOOP_R, Math.sin(A0) * LOOP_R];
  }

  function samples(fn, t) {
    var pts = [];
    var x;
    for (x = 280; x <= 1180; x += 14) pts.push([x, fn(x, t)]);
    return pts;
  }

  function tipAt(t) {
    var entry = entryPt(t);
    var tail = tailPt(t);
    if (t < ENTER) {
      var k = smooth(ramp(t, 0.45, ENTER));
      return [lerp(540, BITE_X, k), lerp(150, entry[1], k)];
    }
    if (t < EXIT) {
      var k2 = smooth(ramp(t, ENTER, EXIT));
      return [BITE_X, lerp(entry[1], tail[1], k2)];
    }
    return tail;
  }

  function followJaw(t) {
    var tip = tipAt(t);
    if (t < ENTER) {
      var k = smooth(ramp(t, 0.35, ENTER));
      return [lerp(400, tip[0] - 36, k), lerp(92, tip[1] - 30, k)];
    }
    var k2 = smooth(ramp(t, ENTER, EXIT));
    return [lerp(tip[0] - 36, tip[0] - 26, k2), tip[1] - 32];
  }

  function upperFree(t) {
    var entry = entryPt(t);
    return [BITE_X + 6, entry[1] - 58];
  }

  function driverJaw(t) {
    if (t < EXIT) return followJaw(t);
    var left = followJaw(EXIT);
    if (t < SETTLE) {
      var k = smooth(ramp(t, EXIT, SETTLE));
      return [lerp(left[0], POST[0], k), lerp(left[1], POST[1], k)];
    }
    if (t < WRAP) return POST.slice();
    if (t < REACH) {
      var k2 = smooth(ramp(t, WRAP, REACH));
      return [lerp(POST[0], GRAB_AT[0], k2), lerp(POST[1], GRAB_AT[1], k2)];
    }
    var k3 = smooth(ramp(t, REACH, TIGHT));
    return [lerp(GRAB_AT[0], 390, k3), lerp(GRAB_AT[1], 86, k3)];
  }

  function forcepsPinch(t) {
    var tail = tailPt(t);
    var wait = [1200, 210];
    var off = wrapOffset();
    if (t < SETTLE) return wait;
    if (t < GRAB) {
      var k = smooth(ramp(t, SETTLE, GRAB));
      return [lerp(wait[0], tail[0], k), lerp(wait[1], tail[1], k)];
    }
    if (t < LIFT) {
      var k2 = smooth(ramp(t, GRAB, LIFT));
      var lifted = [POST[0] + off[0], POST[1] + off[1]];
      return [lerp(tail[0], lifted[0], k2), lerp(tail[1], lifted[1], k2)];
    }
    if (t < WRAP) {
      var turns = smooth(ramp(t, LIFT, WRAP));
      var ang = A0 + turns * Math.PI * 2;
      return [POST[0] + Math.cos(ang) * LOOP_R, POST[1] + Math.sin(ang) * LOOP_R];
    }
    var jaw = driverJaw(t);
    if (t < REACH) return [jaw[0] + off[0], jaw[1] + off[1]];
    var atReach = [GRAB_AT[0] + off[0], GRAB_AT[1] + off[1]];
    var k3 = smooth(ramp(t, REACH, TIGHT));
    return [lerp(atReach[0], 1120, k3), lerp(atReach[1], 268, k3)];
  }

  function upperEnd(t) {
    var free = upperFree(t);
    if (t < WRAP) return free;
    var jaw = driverJaw(t);
    var k = smooth(ramp(t, WRAP, REACH));
    return [lerp(free[0], jaw[0] + 8, k), lerp(free[1], jaw[1], k)];
  }

  function loopGeom(t) {
    var jaw = t < WRAP ? POST : driverJaw(t);
    var turns = smooth(ramp(t, LIFT, WRAP));
    var cinch = smooth(ramp(t, REACH, TIGHT));
    var a0 = A0;
    return {
      cx: lerp(jaw[0], BITE_X, cinch),
      cy: lerp(jaw[1], MID, cinch),
      radius: lerp(LOOP_R, 6, cinch),
      a0: a0,
      a1: a0 + turns * Math.PI * 2,
      turns: turns,
      cinch: cinch
    };
  }

  function paintSilk(trace) {
    trace();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    trace();
    ctx.strokeStyle = SILK;
    ctx.lineWidth = 3.1;
    ctx.stroke();
  }

  function drawThread(t) {
    var entry = entryPt(t);
    var exit = exitPt(t);
    var tip = tipAt(t);
    var jaw = driverJaw(t);
    if (t < 0.7) return;

    if (t < EXIT) {
      paintSilk(function () {
        ctx.beginPath();
        ctx.moveTo(jaw[0], jaw[1]);
        ctx.quadraticCurveTo((jaw[0] + entry[0]) / 2, jaw[1] + 8, entry[0], entry[1]);
        ctx.lineTo(BITE_X, Math.max(entry[1], tip[1]));
      });
      return;
    }

    if (t < LIFT) {
      var end = t < GRAB ? tailPt(t) : forcepsPinch(t);
      var free = upperFree(t);
      var release = smooth(ramp(t, EXIT, SETTLE));
      paintSilk(function () {
        var hx = lerp(jaw[0], free[0], release);
        var hy = lerp(jaw[1], free[1], release);
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(entry[0], entry[1]);
        ctx.lineTo(BITE_X, exit[1]);
        ctx.lineTo(end[0], end[1]);
      });
      return;
    }

    if (t < REACH) {
      var loop = loopGeom(t);
      var up = upperEnd(t);
      var pinch = forcepsPinch(t);
      paintSilk(function () {
        var sx = loop.cx + Math.cos(loop.a0) * loop.radius;
        var sy = loop.cy + Math.sin(loop.a0) * loop.radius;
        ctx.beginPath();
        ctx.moveTo(up[0], up[1]);
        ctx.lineTo(entry[0], entry[1]);
        ctx.lineTo(BITE_X, exit[1]);
        ctx.quadraticCurveTo(BITE_X + 80, (exit[1] + sy) / 2, sx, sy);
        if (loop.turns > 0.02) ctx.arc(loop.cx, loop.cy, Math.max(1, loop.radius), loop.a0, loop.a1);
        ctx.lineTo(pinch[0], pinch[1]);
      });
      return;
    }

    var knot = [BITE_X, MID];
    var pinch2 = forcepsPinch(t);
    var loop2 = loopGeom(t);
    paintSilk(function () {
      ctx.beginPath();
      ctx.moveTo(jaw[0], jaw[1]);
      ctx.quadraticCurveTo((jaw[0] + knot[0]) / 2, jaw[1] + 30, knot[0], knot[1]);
      ctx.lineTo(pinch2[0], pinch2[1]);
    });
    if (loop2.radius > 8 && loop2.cinch < 0.92) {
      paintSilk(function () {
        ctx.beginPath();
        ctx.arc(loop2.cx, loop2.cy, loop2.radius, 0, Math.PI * 2);
      });
    }
  }

  function drawNeedle(jaw, tip) {
    ctx.strokeStyle = '#f7f4ee';
    ctx.lineWidth = 2.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(jaw[0] + 4, jaw[1] + 2);
    ctx.quadraticCurveTo((jaw[0] + tip[0]) / 2 - 6, (jaw[1] + tip[1]) / 2, tip[0], tip[1]);
    ctx.stroke();
  }

  function drawJaws(x, y, angle, open, length) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = METAL;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -3 - open * 9);
    ctx.lineTo(length, -1.5 - open * 13);
    ctx.moveTo(0, 3 + open * 9);
    ctx.lineTo(length, 1.5 + open * 13);
    ctx.stroke();
    ctx.restore();
  }

  function drawDriver(jaw, t) {
    var tip = tipAt(t);
    var aim;
    if (t < EXIT) aim = Math.atan2(tip[1] - jaw[1], tip[0] - jaw[0]);
    else if (t < REACH) aim = Math.atan2(upperFree(t)[1] - jaw[1], upperFree(t)[0] - jaw[0]);
    else aim = 0.55;
    var spread = t < EXIT ? 0.06 : t < WRAP ? 0.45 : lerp(1, 0.06, smooth(ramp(t, WRAP + 0.25, REACH)));
    var bx = jaw[0] - Math.cos(aim) * 8;
    var by = jaw[1] - Math.sin(aim) * 8;
    ctx.strokeStyle = METAL;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(150, 50);
    ctx.quadraticCurveTo(jaw[0] - 70, 62, bx, by);
    ctx.stroke();
    drawJaws(bx, by, aim, spread, 28);
    if (t < EXIT) drawNeedle(jaw, tip);
  }

  function drawForceps(pinch, open, aimAt) {
    var angle = Math.atan2(aimAt[1] - pinch[1], aimAt[0] - pinch[0]);
    var bx = pinch[0] - Math.cos(angle) * 34;
    var by = pinch[1] - Math.sin(angle) * 34;
    ctx.strokeStyle = METAL;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(1360, 54);
    ctx.quadraticCurveTo(Math.max(bx + 90, 1000), Math.min(by, 80), bx, by);
    ctx.stroke();
    drawJaws(bx, by, angle, open, 40);
  }

  function draw(t) {
    var upper = samples(upperY, t);
    var lower = samples(lowerY, t);
    var jaw = driverJaw(t);
    var pinch = forcepsPinch(t);
    var tip = tipAt(t);
    var show = ramp(t, 0.15, 0.8) * (1 - ramp(t, END - 1.05, END));
    var forcepsShow = smooth(ramp(t, SETTLE - 0.15, SETTLE + 0.45)) * (1 - ramp(t, END - 1.05, END));
    var openForceps = t < GRAB ? 1 : 0.08;
    var knot = smooth(ramp(t, REACH + 0.8, TIGHT)) * (1 - smooth(ramp(t, HOLD + 0.3, END)));
    var i, x, y, label, aimAt;

    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, W, H);

    ctx.beginPath();
    ctx.moveTo(240, 168);
    ctx.lineTo(1200, 168);
    for (i = upper.length - 1; i >= 0; i--) ctx.lineTo(upper[i][0], upper[i][1]);
    ctx.closePath();
    ctx.fillStyle = '#2c2825';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(lower[0][0], lower[0][1]);
    for (i = 1; i < lower.length; i++) ctx.lineTo(lower[i][0], lower[i][1]);
    ctx.lineTo(1200, 430);
    ctx.lineTo(240, 430);
    ctx.closePath();
    ctx.fillStyle = '#26221f';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(upper[0][0], upper[0][1]);
    for (i = 1; i < upper.length; i++) ctx.lineTo(upper[i][0], upper[i][1]);
    for (i = lower.length - 1; i >= 0; i--) ctx.lineTo(lower[i][0], lower[i][1]);
    ctx.closePath();
    ctx.fillStyle = '#140f0e';
    ctx.fill();

    ctx.strokeStyle = 'rgba(184, 96, 82, 0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (i = 0; i < upper.length; i++) {
      if (i) ctx.lineTo(upper[i][0], upper[i][1]);
      else ctx.moveTo(upper[i][0], upper[i][1]);
    }
    ctx.stroke();
    ctx.beginPath();
    for (i = 0; i < lower.length; i++) {
      if (i) ctx.lineTo(lower[i][0], lower[i][1]);
      else ctx.moveTo(lower[i][0], lower[i][1]);
    }
    ctx.stroke();

    ctx.fillStyle = 'rgba(238, 228, 212, 0.32)';
    for (x = 320; x <= 1140; x += 16) {
      for (i = 0; i < 3; i++) {
        y = upperY(x, t) - 16 - i * 15;
        if (y > 176) {
          ctx.beginPath();
          ctx.arc(x, y, 1.45, 0, Math.PI * 2);
          ctx.fill();
        }
        y = lowerY(x, t) + 16 + i * 15;
        if (y < 420) {
          ctx.beginPath();
          ctx.arc(x + 4, y, 1.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.globalAlpha = show;
    if (t < HOLD + 1) drawDriver(jaw, t);
    ctx.globalAlpha = 1;

    if (t > 0.55) drawThread(t);

    if (t >= EXIT && t < GRAB) {
      ctx.strokeStyle = '#f7f4ee';
      ctx.lineWidth = 2.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tip[0], tip[1] - 14);
      ctx.quadraticCurveTo(tip[0] - 8, tip[1] - 4, tip[0], tip[1]);
      ctx.stroke();
    }

    if (knot > 0.45) {
      ctx.globalAlpha = smooth(ramp(knot, 0.45, 1));
      ctx.fillStyle = SILK;
      ctx.beginPath();
      ctx.arc(BITE_X, MID, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (t > SETTLE - 0.2 && t < HOLD + 1) {
      aimAt = t < LIFT ? tailPt(t) : t < TIGHT ? jaw : [BITE_X, MID];
      ctx.globalAlpha = forcepsShow;
      drawForceps(pinch, openForceps, aimAt);
      ctx.globalAlpha = 1;
    }

    label = t < EXIT ? 'Bite' : t < LIFT ? 'Grasp' : t < WRAP ? 'Wrap' : t < REACH ? 'Tie' : 'Knot';
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = GOLD;
    ctx.font = '600 28px "EB Garamond", Georgia, serif';
    ctx.fillText(label, 64, 72);
    ctx.globalAlpha = 1;
  }

  var scale = 1;
  var offX = 0;
  var offY = 0;
  var seek = /(?:\?|&)frame=([\d.]+)/.exec(window.location.search);
  var time = seek ? parseFloat(seek[1]) : (reduce ? STILL : 0.2);

  function paint() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offX, offY);
    draw(time);
  }

  function resize() {
    var cw = box.clientWidth;
    var ch = box.clientHeight;
    var dpr, s;
    if (!cw || !ch) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(cw * dpr));
    canvas.height = Math.max(1, Math.round(ch * dpr));
    s = Math.min(cw / W, ch / H);
    scale = s * dpr;
    offX = ((cw - W * s) / 2) * dpr;
    offY = ((ch - H * s) / 2) * dpr;
    paint();
  }

  var raf = 0;
  var last = null;
  var inView = true;

  function tick(ts) {
    if (last == null) last = ts;
    time = (time + Math.min(0.05, (ts - last) / 1000)) % END;
    last = ts;
    paint();
    raf = window.requestAnimationFrame(tick);
  }
  function start() {
    if (reduce || seek || raf || !inView || document.hidden) return;
    last = null;
    raf = window.requestAnimationFrame(tick);
  }
  function stop() {
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  }

  resize();
  if (window.ResizeObserver) new ResizeObserver(resize).observe(box);
  else window.addEventListener('resize', resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(paint);
  if (reduce || seek) return;
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) start();
      else stop();
    }).observe(box);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else start();
  });
  start();
})();
