// Rounded-rectangle light positioning adapted from React Bits Specular Button.
// https://github.com/DavidHDev/react-bits/tree/main/src/content/Components/SpecularButton
// License: assets/React-Bits-LICENSE.md
(() => {
  const targets = ".button, .cookie-banner [data-cookie-choice], .retry-button";
  const motion = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const views = new Map();
  const pointer = { x: 0, y: 0, known: false };
  const padding = 12;
  let frameId = 0;
  let previousTime = 0;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const wrap = value => value - Math.floor(value);
  const smooth = (from, to, value) => {
    const t = clamp((value - from) / (to - from), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function loopPosition(x, y, halfX, halfY, radius) {
    const innerX = halfX - radius;
    const innerY = halfY - radius;
    const arc = Math.PI / 2 * radius;
    const quarter = innerX + innerY + arc;
    const ax = Math.abs(x);
    const ay = Math.abs(y);
    const qx = ax - innerX;
    const qy = ay - innerY;
    let distance;
    if (qx > 0 && qy > 0) distance = innerY + Math.atan2(qy, qx) * radius;
    else if (qx > qy) distance = Math.min(ay, innerY);
    else distance = innerY + arc + innerX - Math.min(ax, innerX);
    if (x < 0) distance = y >= 0 ? 2 * quarter - distance : 2 * quarter + distance;
    else if (y < 0) distance = 4 * quarter - distance;
    return wrap(distance / Math.max(4 * quarter, .0001));
  }

  function rimPoint(position, halfX, halfY, radius) {
    const innerX = halfX - radius;
    const innerY = halfY - radius;
    const arc = Math.PI / 2 * radius;
    const quarter = innerX + innerY + arc;
    let distance = wrap(position) * 4 * quarter;
    let signX = 1;
    let signY = 1;
    if (distance > 3 * quarter) {
      distance = 4 * quarter - distance;
      signY = -1;
    } else if (distance > 2 * quarter) {
      distance -= 2 * quarter;
      signX = -1;
      signY = -1;
    } else if (distance > quarter) {
      distance = 2 * quarter - distance;
      signX = -1;
    }
    let x = innerX - (distance - innerY - arc);
    let y = halfY;
    if (distance <= innerY) {
      x = halfX;
      y = distance;
    } else if (distance <= innerY + arc) {
      const angle = (distance - innerY) / Math.max(radius, .0001);
      x = innerX + Math.cos(angle) * radius;
      y = innerY + Math.sin(angle) * radius;
    }
    return [x * signX, y * signY];
  }

  function restSpot(view) {
    const inset = view.radius * (1 - Math.SQRT1_2);
    return loopPosition(inset - view.width / 2, view.height / 2 - inset,
      view.width / 2, view.height / 2, view.radius);
  }

  function aim(view, bounds) {
    if (!motion.matches || !pointer.known || view.button.disabled) return null;
    const scale = bounds.width / view.width || 1;
    const halfX = view.width / 2;
    const halfY = view.height / 2;
    const x = (pointer.x - bounds.left - bounds.width / 2) / scale;
    const y = (bounds.top + bounds.height / 2 - pointer.y) / scale;
    const distance = Math.hypot(Math.max(Math.abs(x) - halfX, 0), Math.max(Math.abs(y) - halfY, 0));
    const near = smooth(0, 1, 1 - distance / 250);
    const nearest = loopPosition(x, y, halfX, halfY, view.radius);
    if (distance > 0) return { spot: nearest, near };
    const depth = clamp(Math.min(halfX - Math.abs(x), halfY - Math.abs(y)) / (halfY * .8), 0, 1);
    const sway = restSpot(view) - x / halfX * .06 - y / halfY * .02;
    const offset = sway - nearest - Math.round(sway - nearest);
    return { spot: wrap(nearest + offset * depth * depth * (3 - 2 * depth)), near };
  }

  function draw(view) {
    const { context, canvas, width, height, radius, ratio, spot, level, press, button } = view;
    if (!width || !height) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, canvas.width / ratio, canvas.height / ratio);
    const lightTheme = document.documentElement.dataset.theme === "light" && !button.closest(".hero");
    const color = lightTheme ? "35, 93, 128" : "236, 247, 255";
    const halfX = width / 2;
    const halfY = height / 2;
    const quarter = halfX + halfY - 2 * radius + Math.PI / 2 * radius;
    const intensity = clamp(level + press * .8, 0, 1);
    context.lineWidth = 1.2;
    const left = padding + .6;
    const top = padding + .6;
    const right = padding + width - .6;
    const bottom = padding + height - .6;
    const corner = Math.max(0, radius - .6);
    context.beginPath();
    context.moveTo(left + corner, top);
    context.lineTo(right - corner, top);
    context.arcTo(right, top, right, top + corner, corner);
    context.lineTo(right, bottom - corner);
    context.arcTo(right, bottom, right - corner, bottom, corner);
    context.lineTo(left + corner, bottom);
    context.arcTo(left, bottom, left, bottom - corner, corner);
    context.lineTo(left, top + corner);
    context.arcTo(left, top, left + corner, top, corner);
    context.closePath();

    const reach = clamp(quarter * 4 * 44 / 360, 25, 65);
    for (const [position, strength] of [[spot, 1], [spot + .5, .45]]) {
      const [x, y] = rimPoint(position, halfX, halfY, radius);
      const centerX = padding + halfX + x;
      const centerY = padding + halfY - y;
      const glow = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, reach);
      glow.addColorStop(0, `rgba(${color}, ${intensity * strength})`);
      glow.addColorStop(.35, `rgba(${color}, ${intensity * strength * .55})`);
      glow.addColorStop(1, `rgba(${color}, 0)`);
      context.strokeStyle = glow;
      context.stroke();
    }
  }

  function wake() {
    if (!frameId && !document.hidden) frameId = requestAnimationFrame(frame);
  }

  function frame(now) {
    frameId = 0;
    if (document.hidden) return;
    const dt = previousTime ? Math.min(.05, (now - previousTime) / 1000) : 1 / 60;
    previousTime = now;
    let settling = false;
    for (const view of views.values()) {
      if (!view.button.isConnected) {
        observer.unobserve(view.button);
        views.delete(view.button);
        continue;
      }
      const bounds = view.button.getBoundingClientRect();
      if (!bounds.width || !bounds.height) continue;
      if (bounds.bottom < -250 || bounds.top > window.innerHeight + 250) continue;
      const target = aim(view, bounds);
      const desiredSpot = target && target.near > 0 ? target.spot : restSpot(view);
      let difference = desiredSpot - view.spot;
      difference -= Math.round(difference);
      view.spot = wrap(view.spot + difference * (1 - Math.exp(-dt * 8)));
      const desiredLevel = .35 + .65 * (target ? target.near : 0);
      view.level += (desiredLevel - view.level) * (1 - Math.exp(-dt * 7));
      view.press *= Math.exp(-dt * 5);
      draw(view);
      if (Math.abs(difference) > .0002 || Math.abs(desiredLevel - view.level) > .001 || view.press > .002) settling = true;
    }
    if (settling && motion.matches) frameId = requestAnimationFrame(frame);
    else previousTime = 0;
  }

  function measure(view) {
    const width = view.button.offsetWidth;
    const height = view.button.offsetHeight;
    if (!width || !height) return;
    view.width = width;
    view.height = height;
    view.radius = Math.min(parseFloat(getComputedStyle(view.button).borderTopLeftRadius) || 0, width / 2, height / 2);
    view.ratio = Math.min(window.devicePixelRatio || 1, 2);
    view.canvas.width = Math.round((width + padding * 2) * view.ratio);
    view.canvas.height = Math.round((height + padding * 2) * view.ratio);
    if (!view.ready) {
      view.spot = restSpot(view);
      view.ready = true;
    }
    draw(view);
    wake();
  }

  const observer = new ResizeObserver(entries => {
    entries.forEach(entry => {
      const view = views.get(entry.target);
      if (view) measure(view);
    });
  });

  function mount(button) {
    if (views.has(button)) return;
    const canvas = document.createElement("canvas");
    canvas.className = "specular-rim";
    canvas.setAttribute("aria-hidden", "true");
    const context = canvas.getContext("2d");
    if (!context) return;
    const view = { button, canvas, context, width: 0, height: 0, radius: 0, ratio: 1, spot: 0, level: .35, press: 0, ready: false };
    views.set(button, view);
    button.append(canvas);
    observer.observe(button);
    measure(view);
  }

  document.querySelectorAll(targets).forEach(mount);
  document.addEventListener("pointermove", event => {
    if (!motion.matches || event.pointerType === "touch") return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.known = true;
    if (event.target instanceof Element) {
      const button = event.target.closest(targets);
      if (button) mount(button);
    }
    wake();
  }, { passive: true });
  document.addEventListener("pointerdown", event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest(targets);
    if (!button || button.disabled) return;
    mount(button);
    const view = views.get(button);
    if (!view || !motion.matches) return;
    view.press = 1;
    wake();
  }, { passive: true });
  document.addEventListener("focusin", event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest(targets);
    if (button) mount(button);
  });
  document.documentElement.addEventListener("pointerleave", () => {
    pointer.known = false;
    wake();
  });
  document.addEventListener("pointerover", event => {
    if (!(event.target instanceof HTMLIFrameElement)) return;
    pointer.known = false;
    wake();
  }, { passive: true });
  window.addEventListener("scroll", () => { if (pointer.known) wake(); }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frameId);
      frameId = 0;
      previousTime = 0;
    } else wake();
  });
  motion.addEventListener("change", () => {
    pointer.known = false;
    if (motion.matches) {
      wake();
      return;
    }
    views.forEach(view => {
      if (!view.ready) return;
      view.spot = restSpot(view);
      view.level = .35;
      view.press = 0;
      draw(view);
    });
  });
  new MutationObserver(() => { views.forEach(draw); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
})();
