// L.E.I.L.A. eye: boot animation + "alive" gaze tracking.
// Desktop (fine pointer): follows the mouse.
// Touch screens: follows phone tilt (DeviceOrientation: gamma/beta, i.e. gyroscope + accelerometer fusion);
//   iOS 13+ asks permission on the first tap anywhere on the page.
// No input for a while: small random saccades so the eye never looks frozen.
// prefers-reduced-motion: no tracking, no boot animation (static final state).
// No dependencies. Usage: initLeilaEye(svgElement, { boot: 'a' | 'b' | 'c', max: 7 })

const clamp = (v, a = -1, b = 1) => Math.max(a, Math.min(b, v));

export function initLeilaEye(svg, opts = {}) {
  const look = svg.querySelector('[data-look]');
  const max = opts.max ?? 7; // viewBox units the pupil may travel
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('pref-still'); // і налаштування сайту «Анімації та рух»
  const ac = new AbortController();
  const on = (t, ev, fn, o = {}) => t.addEventListener(ev, fn, { ...o, signal: ac.signal });

  const boot = (name = opts.boot) => {
    if (!name || reduce) return;
    svg.classList.remove('boot-a', 'boot-b', 'boot-c');
    void svg.getBoundingClientRect(); // restart CSS animations
    svg.classList.add('boot-' + name);
  };
  boot();
  if (reduce || !look) return { boot, destroy: () => ac.abort() };

  let tx = 0, ty = 0, cx = 0, cy = 0, last = performance.now(), wanderAt = 0, touchUntil = 0;
  let sensorOn = false, b0 = null, g0 = null, raf = 0, visible = true;

  const aim = (x, y) => { tx = clamp(x); ty = clamp(y); last = performance.now(); };
  const towards = (px, py) => {
    const r = svg.getBoundingClientRect();
    const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 300);
    aim((dx / d) * k, (dy / d) * k);
  };

  // mouse / pen
  on(window, 'pointermove', e => {
    if (e.pointerType === 'touch') return;
    towards(e.clientX, e.clientY);
  }, { passive: true });
  // a finger on the screen wins over tilt for a moment
  on(window, 'pointerdown', e => {
    if (e.pointerType === 'touch') { touchUntil = performance.now() + 1800; towards(e.clientX, e.clientY); }
  }, { passive: true });

  // phone tilt
  const onOrient = e => {
    if (e.beta == null || e.gamma == null) return;
    sensorOn = true;
    let beta = e.beta, gamma = e.gamma;
    const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    if (ang === 90) [beta, gamma] = [-gamma, beta];
    else if (ang === -90 || ang === 270) [beta, gamma] = [gamma, -beta];
    if (b0 === null) { b0 = beta; g0 = gamma; }
    b0 += (beta - b0) * 0.004; // neutral pose slowly follows how the phone is held
    g0 += (gamma - g0) * 0.004;
    if (performance.now() < touchUntil) return;
    aim((gamma - g0) / 22, (beta - b0) / 22);
  };
  const startSensors = () => on(window, 'deviceorientation', onOrient, { passive: true });
  const DOE = window.DeviceOrientationEvent;
  if (DOE && typeof DOE.requestPermission === 'function') {
    // iOS: must be asked from a user gesture
    on(window, 'pointerup', () => {
      DOE.requestPermission().then(s => { if (s === 'granted') startSensors(); }).catch(() => {});
    }, { once: true });
  } else if (DOE && matchMedia('(any-pointer: coarse)').matches) {
    startSensors();
  }

  // faster iris while hovered / focused
  const host = svg.closest('button, a') || svg;
  on(host, 'pointerenter', () => svg.classList.add('fast'));
  on(host, 'pointerleave', () => svg.classList.remove('fast'));
  on(host, 'focus', () => svg.classList.add('fast'));
  on(host, 'blur', () => svg.classList.remove('fast'));

  // pause when off screen or tab hidden
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) loop(); }) : null;
  io && io.observe(svg);
  on(document, 'visibilitychange', () => { if (!document.hidden) loop(); });

  function loop() {
    if (raf) return;
    raf = requestAnimationFrame(function step(t) {
      raf = 0;
      if (document.hidden || !visible) return;
      // idle: small random saccades
      if (t - last > 3500 && t > wanderAt) {
        tx = (Math.random() * 2 - 1) * 0.55; ty = (Math.random() * 2 - 1) * 0.4;
        wanderAt = t + 1200 + Math.random() * 2600;
      }
      cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
      look.setAttribute('transform', `translate(${(cx * max).toFixed(2)} ${(cy * max).toFixed(2)})`);
      raf = requestAnimationFrame(step);
    });
  }
  loop();

  return {
    boot,
    get sensors() { return sensorOn; },
    destroy() { ac.abort(); io && io.disconnect(); cancelAnimationFrame(raf); }
  };
}
