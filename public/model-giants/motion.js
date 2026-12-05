"use strict";

// Coordinates are on the original 200 × 268 contact print. One transparent
// canvas follows the selected illustration. The underlying print always works.
function createGiantMotion(stage, button) {
  const width = 200;
  const height = 268;
  const tau = 2 * Math.PI;
  const canvas = document.createElement("canvas");
  canvas.className = "living-ink";
  canvas.setAttribute("aria-hidden", "true");
  const pen = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let windowEl = null;
  let image = null;
  let id = null;
  let near = true;
  let paused = false;
  let manualPlay = false;
  let frame = 0;
  let last = null;
  let time = 0;
  try { paused = sessionStorage.getItem("xiami-giants-paused") === "yes"; } catch {}

  const phase = (t, period) => (t % period) / period;
  const wave = (t, period) => Math.sin(phase(t, period) * tau);

  function glow(x, y, radius, color, opacity) {
    pen.save();
    pen.globalAlpha = opacity;
    const light = pen.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, "transparent");
    pen.fillStyle = light;
    pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    pen.restore();
  }

  function line(x1, y1, x2, y2, color, weight = 1) {
    pen.beginPath();
    pen.strokeStyle = color;
    pen.lineWidth = weight;
    pen.moveTo(x1, y1);
    pen.lineTo(x2, y2);
    pen.stroke();
  }

  // Re-draw only the moving part of the actual print. The edges of the patch
  // stay registered to the static artwork, including when opened from file://.
  function flex(left, right, top, hinge, bottom, lift) {
    const sx = image.naturalWidth / width;
    const sy = image.naturalHeight / height;
    for (let x = left; x < right; x += 3) {
      const strip = Math.min(3, right - x);
      const weight = Math.sin(Math.PI * (x + strip / 2 - left) / (right - left));
      const target = hinge + lift * weight * weight;
      pen.drawImage(image, x*sx, top*sy, strip*sx, (hinge-top)*sy, x, top, strip, target-top);
      pen.drawImage(image, x*sx, hinge*sy, strip*sx, (bottom-hinge)*sy, x, target, strip, bottom-target);
    }
  }

  function ripple(x, y, radius, flatten, rotation, progress, color) {
    pen.save();
    pen.globalAlpha = Math.sin(progress * Math.PI) * .82;
    pen.strokeStyle = color;
    pen.lineWidth = 1.25 - progress * .6;
    pen.beginPath();
    pen.ellipse(x, y, 2 + radius * progress, (2 + radius * progress) * flatten, rotation, 0, tau);
    pen.stroke();
    pen.restore();
  }

  function glint(x, y, intensity, color) {
    glow(x, y, 8, color, intensity * .8);
    pen.save();
    pen.globalAlpha = intensity;
    line(x-4, y, x+4, y, color, .8);
    line(x, y-5, x, y+5, color, .8);
    pen.restore();
  }

  function streak(x1, y1, x2, y2, t, color) {
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    pen.save();
    pen.globalAlpha = Math.sin(t * Math.PI);
    line(x - (x2-x1)*.09, y - (y2-y1)*.09, x, y, color, 1.4);
    glow(x, y, 3, color, .85);
    pen.restore();
  }

  const paintings = {
    deepseek(t) {
      flex(11, 157, 32, 116, 188, 2.8 * wave(t, 5.8));
      const landing = 144 + 8 * wave(t, 5.8);
      pen.beginPath();
      pen.moveTo(144, 178);
      pen.lineTo(landing - 7, 200);
      pen.lineTo(landing + 8, 197);
      pen.fillStyle = "rgba(255,213,122,.20)";
      pen.fill();
      glow(landing, 198, 11, "#ffcc56", .74);
      for (let i = 0; i < 4; i++) {
        const p = phase(t+i*1.6, 6.4);
        ripple(156+i*7+2*Math.sin(p*tau), 164-p*63, 2.1, 1, 0, p, "#c2fff4");
      }
    },
    "deepseek-r1"(t) {
      flex(18, 193, 2, 72, 190, -3.0 * wave(t, 6.2));
      const p = phase(t, 4.6);
      ripple(89, 154, 39, .64, -.45, p, "#e7bd62");
      ripple(89, 154, 39, .64, -.45, (p + .22) % 1, "#ffd890");
      glow(89, 154, 5, "#ffcc68", .55 + .23 * wave(t, 4.6));
    },
    gpt(t) {
      const press = (1 - Math.cos(t*tau/4.2)) / 2;
      flex(93, 151, 132, 188, 211, 3.4 * press);
      streak(106, 155, 133, 197, phase(t, 4.2), "#fff6ce");
      glint(134, 200, press**3, "#ffdb97");
    },
    "gpt-4o"(t) {
      flex(1, 107, 5, 60, 121, 2.5 * wave(t, 3.9));
      for (let i = 0; i < 3; i++) {
        const p = phase(t + i*.45, 3.9);
        ripple(48 - p*35, 59 - p*6, 53, .52, -.98, p, "#ffdfae");
      }
    },
    gemini(t) {
      const p = phase(t, 3.8);
      streak(68, 157, 119, 88, p, "#6fe9ff");
      streak(119, 88, 178, 36, (p+.46)%1, "#ffe896");
      streak(119, 88, 182, 173, (p+.46)%1, "#f8b5ff");
      glint(119, 88, .48+.4*wave(t, 3.8), "#fff3d4");
    },
    "gemini-25-flash"(t) {
      flex(3, 189, 48, 122, 171, 3.5 * wave(t, 4.8));
      streak(3, 4, 116, 74, phase(t, 2.7), "#ffc5ef");
      streak(21, 115, 171, 153, phase(t+.6, 2.7), "#a7e8ff");
    },
    claude(t) {
      const p = phase(t, 3.6);
      flex(85, 161, 127, 180, 206, 2.4 * Math.sin(p*Math.PI));
      const hot = Math.sin(p*Math.PI)**6;
      glow(131.5, 202, 14, "#ffb337", .4+.6*hot);
      for (let i = 0; i < 6; i++) {
        const angle = -.25 - i*.49;
        const d = 3 + phase(t+i*.27, .85)*12;
        pen.save();
        pen.globalAlpha = hot*(1-d/19);
        line(131.5+Math.cos(angle)*d, 202+Math.sin(angle)*d,
          131.5+Math.cos(angle)*(d+3), 202+Math.sin(angle)*(d+3), "#fff3ba", 1);
        pen.restore();
      }
    },
    "claude-35-sonnet"(t) {
      flex(77, 195, 109, 155, 186, 3.7 * wave(t, 5));
      streak(83, 115, 112, 138, phase(t, 3.3), "#fff0bb");
      streak(115, 152, 176, 171, phase(t+1.7, 3.3), "#ffe6b8");
    },
    kimi(t) {
      const hoist = (1 - Math.cos(t*tau/5.2))/2;
      flex(87, 154, 79, 118, 157, -4.8*hoist);
      streak(98, 62, 113, 98, phase(t, 5.2), "#ffd78c");
      glow(143, 125 - 3*hoist, 5, "#ffdb92", .38 + .58*hoist);
      glint(110, 94 - 3*hoist, .32 + .45*hoist, "#ffdb85");
    },
    "kimi-k2-5"(t) {
      const lift = -4.3 * wave(t, 4.8);
      flex(0, 92, 3, 73, 194, lift);
      flex(108, 200, 3, 73, 194, lift);
      glow(100.5, 100, 6, "#8abfff", .48+.4*wave(t, 4.8));
      streak(29, 42, 88, 91, phase(t, 4.8), "#c2e6ff");
      streak(172, 42, 112, 91, phase(t, 4.8), "#c2e6ff");
    },
    qwen(t) {
      for (let i = 0; i < 3; i++) {
        const p = phase(t+i*1.18, 3.54);
        const x = 62 + 43*p, y = 149 - 25*p + 3*Math.sin(p*Math.PI);
        pen.save();
        pen.translate(x,y);
        pen.rotate(-.61 + .38*p);
        pen.globalAlpha = .72*Math.sin(p*Math.PI);
        pen.fillStyle = "#ffe4a5";
        pen.fillRect(-3,-1.8,6,3.6);
        pen.restore();
      }
      glow(103, 124, 10, "#ffd27c", .42+.34*wave(t, 3.54));
    },
    "qwen25-coder"(t) {
      const shuttle = (1 - Math.cos(t*tau/3.8))/2;
      flex(76, 163, 107, 143, 170, 2.9 * wave(t, 3.8));
      const x = 106+49*shuttle, y = 154-15*shuttle;
      line(x-5,y+1.6,x+5,y-1.6,"#ffe9a5",2);
      glow(x,y,6,"#ffcd69",.86);
    }
  };

  function enabled() {
    return !paused && (!reduced.matches || manualPlay);
  }

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = null;
  }

  function paint() {
    pen.clearRect(0, 0, width, height);
    paintings[id](time);
  }

  function tick(stamp) {
    if (last === null) last = stamp - 40;
    const elapsed = stamp - last;
    if (elapsed >= 40) {
      time += Math.min(elapsed, 100) / 1000;
      paint();
      last = stamp;
    }
    frame = requestAnimationFrame(tick);
  }

  function size() {
    if (!windowEl || !pen) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(windowEl.clientWidth * ratio));
    const h = Math.max(1, Math.round(windowEl.clientHeight * ratio));
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    pen.setTransform(w/width, 0, 0, h/height, 0, 0);
    if (image && image.naturalWidth && time > 0) paint();
  }

  function sync() {
    const available = Boolean(pen && windowEl);
    button.hidden = !available;
    const playing = enabled();
    button.dataset.playing = String(playing);
    const label = playing ? "暂停卡面动效" : "播放卡面动效";
    button.title = label;
    button.setAttribute("aria-label", label);
    if (available && playing && near && !document.hidden && image.complete && image.naturalWidth) {
      size();
      if (!frame) frame = requestAnimationFrame(tick);
    } else stop();
  }

  const resize = new ResizeObserver(size);
  const visibility = new IntersectionObserver(entries => {
    near = entries[entries.length-1].isIntersecting;
    sync();
  });
  visibility.observe(stage);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", () => {
    manualPlay = false;
    if (reduced.matches && pen) {
      time = 0;
      pen.clearRect(0, 0, width, height);
    }
    sync();
  });
  button.addEventListener("click", () => {
    paused = enabled();
    manualPlay = !paused;
    try { sessionStorage.setItem("xiami-giants-paused", paused ? "yes" : "no"); } catch {}
    sync();
  });

  return {
    show(next, nextId) {
      if (windowEl === next) return;
      stop();
      if (image) image.removeEventListener("load", sync);
      resize.disconnect();
      canvas.remove();
      if (pen) pen.clearRect(0, 0, width, height);
      windowEl = next;
      image = next && next.querySelector("img");
      id = nextId;
      time = 0;
      if (next && pen) {
        canvas.dataset.card = id;
        next.append(canvas);
        resize.observe(next);
        image.addEventListener("load", sync);
      }
      sync();
    }
  };
}
