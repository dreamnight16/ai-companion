/* DNDL 2.0.0 shared behaviour: camera, reveal, toast, copy, small utilities. */
const DNDL = (() => {
  let toastEl = null;
  let toastTimer = 0;
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse = () => matchMedia("(pointer: coarse)").matches;
  function toast(msg, ms = 2200) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "d-toast"; document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add("on"); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("on"), ms);
  }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast("COPIED / " + text.slice(0, 28)); return true; }
    catch (e) { toast("COPY BLOCKED / SELECT MANUALLY"); return false; }
  }
  function download(name, blob) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function reveal(root = document) {
    const els = [...root.querySelectorAll(".reveal")];
    if (!els.length) return;
    if (reduced()) { els.forEach(e => e.classList.add("in")); return; }
    const io = new IntersectionObserver(entries => { for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }, { rootMargin: "0px 0px -8% 0px", threshold: .05 });
    els.forEach(e => io.observe(e));
  }
  function space(){
    const maps = {
      signal: [[".sig-head",.28,-10],[".sig-toolbar",.4,-8],[".shelf",.72,-22],[".sig-program",.58,-16],[".deck",.9,-26]],
      shot: [[".shot-top",.18,-6],[".shot-tools",.34,-10],[".shot-work",.62,-20],[".shot-inspect",.46,-14],[".shot-history",.78,-22]],
      lab: [[".lab-side",.2,-8],[".lab-hero",.25,-10],[".lab-kpis",.4,-12],[".lab-chart",.58,-18],[".lab-config",.5,-16],[".lab-runs",.74,-24]],
      dream: [[".drm-title-wrap",.5,-14],[".drm-aperture",.9,-28],[".drm-works",.55,-18],[".drm-about",.35,-12],[".drm-contact",.28,-10]]
    };
    const product = document.body.getAttribute("data-product");
    (maps[product] || []).forEach(function(item){
      const el = document.querySelector(item[0]); if (!el) return;
      if (!el.classList.contains("cam-tilt")) el.classList.add("cam");
      el.setAttribute("data-cam", "1");
      el.style.setProperty("--d", item[1]);
      el.style.setProperty("--z", item[2] + "px");
    });
  }
  function camera(){
    if (reduced() || coarse() || innerWidth <= 900) return;
    const root = document.documentElement;
    let raf = 0, tx = 0, ty = 0, rx = 0, ry = 0, x = 0, y = 0, ax = 0, ay = 0;
    let scroll = 0, scrollTarget = 0;
    function write(){
      root.style.setProperty("--cam-x", x.toFixed(2) + "px");
      root.style.setProperty("--cam-y", y.toFixed(2) + "px");
      root.style.setProperty("--cam-rx", ax.toFixed(3) + "deg");
      root.style.setProperty("--cam-ry", ay.toFixed(3) + "deg");
      root.style.setProperty("--cam-roll", scroll.toFixed(2) + "px");
    }
    function frame(){
      x += (tx - x) * .12; y += (ty - y) * .12;
      ax += (rx - ax) * .1; ay += (ry - ay) * .1;
      scroll += (scrollTarget - scroll) * .1; write();
      if (Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(rx - ax) + Math.abs(ry - ay) + Math.abs(scrollTarget - scroll) > .03) raf = requestAnimationFrame(frame); else raf = 0;
    }
    function kick(){ if (!raf) raf = requestAnimationFrame(frame); }
    addEventListener("pointermove", function(e){
      const nx = (e.clientX / innerWidth - .5) * 2, ny = (e.clientY / innerHeight - .5) * 2;
      tx = nx * 12; ty = ny * 9; rx = ny * -.8; ry = nx * 1.1; kick();
    }, { passive: true });
    addEventListener("pointerleave", function(){ tx = 0; ty = 0; rx = 0; ry = 0; kick(); });
    addEventListener("scroll", function(){ scrollTarget = -Math.min(26, scrollY * .042); kick(); }, { passive: true });
    write();
  }
  function fly(fromEl, toEl, text, bg, color){
    if (!fromEl || !toEl || reduced() || coarse() || innerWidth < 760) return;
    const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
    const el = document.createElement("div");
    el.className = "d-fly"; el.textContent = text;
    el.style.cssText = "position:fixed;left:" + a.left + "px;top:" + a.top + "px;width:" + a.width + "px;height:" + a.height + "px;display:grid;place-items:center;background:" + bg + ";color:" + color + ";border:1.5px solid var(--sys-ink);border-radius:14px;font-family:var(--type-jp);font-weight:900;font-size:24px;z-index:9999;pointer-events:none;transform-origin:top left;transition:transform 500ms cubic-bezier(.38,1.21,.22,1.00),border-radius 500ms cubic-bezier(.38,1.21,.22,1.00);";
    document.body.appendChild(el);
    requestAnimationFrame(function(){
      el.style.transform = "translate(" + (b.left - a.left) + "px," + (b.top - a.top) + "px) scale(" + (b.width / a.width) + ")";
      el.style.borderRadius = "22px";
    });
    setTimeout(function(){ el.remove(); }, 560);
  }
  const motion = (() => {
    const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
    const E = {
      spatial: "cubic-bezier(.38,1.21,.22,1.00)",
      fastSpatial: "cubic-bezier(.42,1.67,.21,.90)",
      slowSpatial: "cubic-bezier(.39,1.29,.35,.98)",
      effects: "cubic-bezier(.34,.80,.34,1.00)",
      out: "cubic-bezier(.16,1,.30,1)",
      pop: "cubic-bezier(.34,1.56,.64,1)"
    };
    function run(el, frames, opts) {
      if (!el || reduce() || !el.animate) return null;
      return el.animate(frames, Object.assign({ duration: 500, easing: E.spatial, fill: "both" }, opts || {}));
    }
    function pop(el, opts) {
      if (!el) return null;
      if (reduce()) return null;
      return run(el, [
        { opacity: 0, transform: "scale(.965) translateY(12px)" },
        { opacity: 1, transform: "scale(1.012) translateY(-1px)", offset: .58 },
        { opacity: 1, transform: "scale(1) translateY(0)" }
      ], Object.assign({ duration: 420, easing: E.pop }, opts || {}));
    }
    function scale(el, from, opts) {
      if (!el || reduce()) return null;
      return run(el, [{ transform: "scale(" + (from || .92) + ")" }, { transform: "scale(1.045)", offset: .56 }, { transform: "scale(1)" }], Object.assign({ duration: 360, easing: E.pop }, opts || {}));
    }
    function press(el) {
      if (!el || reduce()) return null;
      return run(el, [{ transform: "scale(1)" }, { transform: "scale(.955)" }, { transform: "scale(1)" }], { duration: 220, easing: E.effects });
    }
    function expand(el, open, opts) {
      if (!el) return null;
      if (reduce()) { el.style.height = open ? "" : "0px"; el.style.overflow = "hidden"; return null; }
      var from = el.getBoundingClientRect().height;
      el.style.overflow = "hidden";
      el.style.height = "auto";
      var to = open ? el.scrollHeight : 0;
      el.style.height = from + "px";
      void el.offsetHeight;
      var anim = el.animate([{ height: from + "px" }, { height: to + "px" }], Object.assign({ duration: open ? 500 : 380, easing: open ? E.spatial : "cubic-bezier(.55,0,.85,.36)", fill: "both" }, opts || {}));
      anim.onfinish = function(){ el.style.height = open ? "" : "0px"; };
      return anim;
    }
    function enter(el, opts) {
      if (!el || reduce()) return null;
      var to = el.scrollHeight;
      el.style.overflow = "hidden"; el.style.height = "0px";
      var a = run(el, [{ height: "0px", opacity: 0 }, { height: to + "px", opacity: 1 }], Object.assign({ duration: 520, easing: E.spatial }, opts || {}));
      if (a) a.onfinish = function(){ el.style.height = ""; el.style.overflow = ""; };
      return a;
    }
    function stagger(root) {
      if (reduce()) return;
      (root || document).querySelectorAll("[data-stagger]").forEach(function(group) {
        Array.prototype.forEach.call(group.children, function(el, i) {
          el.style.setProperty("--i", i);
          run(el, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 560, delay: i * 55, easing: E.spatial });
        });
      });
    }
    function swap(el, fn) {
      if (!el || reduce() || !el.animate) { fn(); return; }
      var a = el.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.985) translateY(6px)" }], { duration: 150, easing: E.effects, fill: "both" });
      a.onfinish = function() { fn(); el.animate([{ opacity: 0, transform: "scale(.99) translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: E.spatial, fill: "both" }); };
    }
    function draw(path, opts) {
      if (!path || reduce() || !path.getTotalLength) return;
      var len = path.getTotalLength();
      path.style.strokeDasharray = len + " " + len;
      path.style.strokeDashoffset = len;
      return run(path, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], Object.assign({ duration: 1100, easing: E.out }, opts || {}));
    }
    return { run: run, pop: pop, scale: scale, press: press, expand: expand, enter: enter, stagger: stagger, swap: swap, draw: draw, reduced: reduce, easing: E };
  })();
  function fmt(sec) { const m = Math.floor(sec / 60); const s = Math.floor(sec % 60); return m + ":" + String(s).padStart(2, "0"); }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
  function init() { space(); reveal(); camera(); motion.stagger(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  return { toast, copy, download, reveal, fly, fmt, esc, init, motion };
})();
window.DNDL = DNDL;