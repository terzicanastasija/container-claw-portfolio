/* ==========================================================
   ANASTASIJA'S PORTFOLIO · claw + container logic (vanilla JS)
   ========================================================== */
(() => {
  "use strict";

  /* ---------- Data: the seven containers ---------- */
  const CONTAINERS = [
    { id: "portfolio", tex: "1", color: "#a91f1b", label: ["Port", "folio"], tag: "ANASTASIJA",
      kicker: "01 / Hello", title: ["Hi, I’m ", "Anastasija"],
      body: `<p>A social media manager and video editor exploring vibe coding to bring new digital experiences to life.</p>
             <p>Dig through the pile: every container holds a piece of my work.</p>` },
    { id: "work", tex: "2", color: "#b84a10", label: ["The", "work"], tag: "02",
      kicker: "02 / Selected work", title: ["The ", "work"],
      body: `<p class="soon">Selected projects are coming soon.</p>` },
    { id: "about", tex: "3", color: "#123a9c", label: ["About", "me"], tag: "03",
      kicker: "03 / About me", title: ["A little ", "about me."],
      body: `<p>I manage social media and edit videos, and I’m currently learning to design with AI as my creative partner, combining Claude, code, Perplexity and a lot of heart.</p>` },
    { id: "process", tex: "4", color: "#c08a0a", label: ["Pro", "cess"], tag: "04",
      kicker: "04 / Process", title: ["How I ", "create?"],
      body: `<ol class="steps">
               <li><b>01 Talk</b><span>We start with your story, goals and audience.</span></li>
               <li><b>02 Concept &amp; Edit</b><span>We shape the visuals, flow and vibe together.</span></li>
               <li><b>03 Ship &amp; Grow</b><span>Publish, test and keep refining.</span></li>
             </ol>` },
    { id: "toolkit", tex: "5", color: "#6c7682", label: ["Tool", "kit"], tag: "05",
      kicker: "05 / Toolkit", title: ["What’s in the ", "box?"],
      body: `<ul class="chips">${["Premiere Pro", "DaVinci Resolve", "Meta Business Suite", "Ads Manager", "Canva", "Claude", "Perplexity", "React", "CSS", "Motion"].map(t => `<li>${t}</li>`).join("")}</ul>` },
    { id: "whatido", tex: "6", color: "#a91f1b", label: ["What", "I do"], tag: "06",
      kicker: "06 / What I do", title: ["What I can do ", "for you?"],
      body: `<ul class="offers">
               <li><b>Scroll-stopping video</b><span>Reels and TikToks edited to hook in the first two seconds.</span></li>
               <li><b>Social media that sells</b><span>Content plans built around your launches, offers and audience.</span></li>
               <li><b>Ads that convert</b><span>Meta ad creatives, set up and tested in Ads Manager.</span></li>
               <li><b>Websites with a wow</b><span>Playful, vibe-coded landing pages, like this one.</span></li>
             </ul>
             <button type="button" class="mail-pill cta" data-pick="6">Let’s make your brand impossible to scroll past →</button>` },
    { id: "hello", tex: "7", color: "#172f80", label: ["Say", "hello"], tag: "07",
      kicker: "07 / Say hello", title: ["Got an ", "idea?"],
      body: `<p>Have a project in mind, a half-formed idea, or just want to say hi?</p>
             <p><a class="mail-pill" href="mailto:anastasijaswork@gmail.com">anastasijaswork@gmail.com ↗</a></p>` },
  ];

  /* pile poses: x, y fractions of stage + rotateX, rotateY, rotateZ */
  const PILE_DESKTOP = [
    [.48, .66, -14, -24,   6],
    [.13, .86, -16,  28,  16],
    [.36, .90, -12, -20, -10],
    [.60, .88, -14,  24,  12],
    [.86, .86, -16, -30, -14],
    [.25, .68, -14,  30, -12],
    [.73, .68, -14, -26,  16],
  ];
  const PILE_PHONE_XY = [[.50, .64], [.17, .91], [.50, .93], [.84, .90], [.20, .77], [.52, .79], [.82, .76]];

  /* ---------- Constants ---------- */
  const PERSPECTIVE = 1100;
  const HELD_TILT = { rx: -7, ry: -11, rz: 0 };
  const HEAD_GAP = 8, HEAD_H = 34;          // finger arms sit 8px above box top, head is 34px tall
  const RAIL_TOP = 18, CARRIAGE_BOTTOM = 9 + 34;
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const T = REDUCED ? 0.02 : 1;            // time multiplier

  /* ---------- Easing ---------- */
  function bezier(p1x, p1y, p2x, p2y) {
    const cx = 3 * p1x, bx = 3 * (p2x - p1x) - cx, ax = 1 - cx - bx;
    const cy = 3 * p1y, by = 3 * (p2y - p1y) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t;
    const sy = t => ((ay * t + by) * t + cy) * t;
    const dx = t => (3 * ax * t + 2 * bx) * t + cx;
    return x => {
      let t = x;
      for (let i = 0; i < 8; i++) {
        const e = sx(t) - x, d = dx(t);
        if (Math.abs(e) < 1e-5) break;
        if (Math.abs(d) < 1e-6) break;
        t -= e / d;
      }
      t = Math.min(1, Math.max(0, t));
      return sy(t);
    };
  }
  const EASE = bezier(.55, 0, .25, 1);
  const wait = s => new Promise(r => setTimeout(r, s * 1000 * T));
  const lerp = (a, b, t) => a + (b - a) * t;
  function tween(seconds, from, to, apply) {
    return new Promise(resolve => {
      const dur = Math.max(1, seconds * 1000 * T), t0 = performance.now();
      const keys = Object.keys(to);
      const step = now => {
        const p = Math.min(1, (now - t0) / dur), e = EASE(p);
        const cur = {};
        for (const k of keys) cur[k] = lerp(from[k], to[k], e);
        apply(cur);
        if (p < 1) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- DOM ---------- */
  const stage = document.getElementById("stage");
  const pileEl = document.getElementById("pile");
  const clawFront = document.getElementById("clawFront");
  const clawBack = document.getElementById("clawBack");
  const grips = [clawFront.querySelector(".grip"), clawBack.querySelector(".grip")];
  const carriage = clawFront.querySelector(".carriage");
  const rod = clawFront.querySelector(".rod");
  const status = document.getElementById("status");
  const navBtns = [...document.querySelectorAll("[data-pick]")];

  const boxes = CONTAINERS.map((c, i) => {
    const el = document.createElement("div");
    el.className = "box is-pile";
    el.style.setProperty("--c", c.color);
    el.style.setProperty("--tex", `url("${new URL(`assets/textures/${c.tex}.jpg`, document.baseURI).href}")`);
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-label", `Open ${c.label.join(" ").replace(/\s+/g, " ")} container`);
    const label = `<p class="label">${c.label[0]}<br>${c.label[1]}</p>`;
    el.innerHTML = `
      <div class="face face--back face--skin"></div>
      <div class="face face--end face--left"></div>
      <div class="face face--end face--right"></div>
      <div class="face face--top face--skin"></div>
      <div class="face face--bottom"></div>
      <div class="inside">
        <div class="inside__content" id="content-${c.id}" inert>
          <p class="inside__kicker">${c.kicker}</p>
          <h2 class="inside__title" tabindex="-1">${c.title[0]}<span class="accent">${c.title[1]}</span>${c.title[2] || ""}</h2>
          ${c.body}
        </div>
      </div>
      <div class="face face--front">
        <div class="door door--l"><div class="door__out face--skin">${label}</div><div class="door__in"></div></div>
        <div class="door door--r"><div class="door__out face--skin">${label}<span class="tag${c.tag.length > 3 ? " tag--long" : ""}">${c.tag}</span></div><div class="door__in"></div></div>
      </div>`;
    pileEl.appendChild(el);
    const box = { i, el, data: c, pose: null, home: null };
    el.addEventListener("click", e => {
      const cta = e.target.closest("[data-pick]");
      if (cta) { e.stopPropagation(); request(+cta.dataset.pick); return; }
      request(i);
    });
    el.addEventListener("keydown", e => {
      if ((e.key === "Enter" || e.key === " ") && e.target === el) { e.preventDefault(); request(i); }
    });
    return box;
  });

  /* ---------- Layout ---------- */
  let L = {};            // layout metrics
  function measure() {
    const sw = stage.clientWidth, sh = stage.clientHeight;
    const phone = window.innerWidth <= 720;
    let W, hr, dr, grow;
    if (phone) { W = Math.min(150, sw * .34); hr = .78; dr = .65; grow = 2.7; }
    else { W = Math.min(250, Math.max(170, sw * .17)); hr = .68; dr = .55; grow = 1.95; }
    const H = W * hr, D = W * dr;
    // keep the held container on screen (top area of the stage)
    const maxHeldW = sw * (phone ? .98 : .6);
    const maxHeldH = sh * (phone ? .56 : .5);
    grow = Math.min(grow, maxHeldW / W, maxHeldH / H);
    L = { sw, sh, phone, W, H, D, grow };
    boxes.forEach((b, i) => {
      const [x, y, rx, ry, rz] = PILE_DESKTOP[i];
      const xy = phone ? [.5 + (PILE_PHONE_XY[i][0] - .5) * .86, PILE_PHONE_XY[i][1]] : [x, y];   // tighter heap on phones
      b.home = { x: xy[0] * sw, y: xy[1] * sh, rx, ry, rz, k: 1 };
      // lower containers sit in front of higher ones
      b.z = 10 + Math.round(xy[1] * 30);
    });
  }
  const heldPose = () => {
    const h = L.H * L.grow;
    return { x: L.sw / 2, y: CARRIAGE_BOTTOM + 22 + HEAD_H + HEAD_GAP + h / 2 + 6, ...HELD_TILT, k: L.grow };
  };
  const raisedY = k => CARRIAGE_BOTTOM + 34 + HEAD_H + HEAD_GAP + (L.H * k) / 2;

  /* ---------- Rendering ---------- */
  const tf = p => `perspective(${PERSPECTIVE}px) rotateX(${p.rx}deg) rotateY(${p.ry}deg) rotateZ(${p.rz}deg)`;
  function dims(el, k) {
    el.style.setProperty("--w", `${L.W * k}px`);
    el.style.setProperty("--h", `${L.H * k}px`);
    el.style.setProperty("--d", `${L.D * k}px`);
  }
  function renderBox(b, p) {
    b.pose = { ...p };
    const el = b.el;
    dims(el, p.k);
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
    el.style.transform = `translate(-50%, -50%) translateY(var(--lift)) ${tf(p)}`;
  }

  /* project a point given in the grip frame (relative to its centre) to stage coords */
  function project(p, pt) {
    const r = Math.PI / 180;
    let [x, y, z] = pt;
    // CSS applies the right-most rotation first: rotateZ, then rotateY, then rotateX
    let a = p.rz * r; [x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    a = p.ry * r; [x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
    a = p.rx * r; [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
    const s = PERSPECTIVE / (PERSPECTIVE - z);
    return { x: p.x + x * s, y: p.y + y * s };
  }

  const claw = { pose: null };
  function renderClaw(p) {
    claw.pose = { ...p };
    for (const g of grips) {
      dims(g.parentElement, p.k);
      g.style.left = `${p.x}px`;
      g.style.top = `${p.y}px`;
      g.style.transform = `translate(-50%, -50%) ${tf(p)}`;
    }
    const top = project(p, [0, -(L.H * p.k) / 2 - HEAD_GAP - HEAD_H + 2, 0]);
    carriage.style.left = `${top.x}px`;
    rod.style.left = `${top.x}px`;
    rod.style.top = `${CARRIAGE_BOTTOM - 4}px`;
    rod.style.height = `${Math.max(6, top.y - CARRIAGE_BOTTOM + 4)}px`;
  }
  const setOpen = open => [clawFront, clawBack].forEach(c => c.classList.toggle("is-open", open));
  const setClear = on => clawFront.classList.toggle("is-clear", on);

  /* ---------- The pick sequence ---------- */
  let held = null, busy = false, queued = null, firstRun = true;

  function request(i) {
    if (busy) { queued = i; return; }
    run(i);
  }

  const HOME = "home";
  const startPose = () => ({ x: L.sw / 2, y: raisedY(1), rx: -10, ry: 0, rz: 0, k: 1 });

  // close the held container and lower it back to its spot in the pile
  async function putBack() {
    if (!held) { setOpen(true); return; }
    const b = held;
    b.el.querySelector(".inside__content").inert = true;
    b.el.classList.remove("is-open");
    setClear(false);
    await wait(.45);
    b.el.classList.remove("is-held");
    await tween(.85, b.pose, b.home, p => { renderBox(b, p); renderClaw(p); });
    setOpen(true);
    await wait(.24);
    b.el.style.zIndex = b.z;
    b.el.classList.add("is-pile");
    b.el.setAttribute("tabindex", "0");
    b.el.setAttribute("role", "button");
    held = null;
  }

  async function run(i) {
    busy = true;
    if (i === HOME) {
      markNav(-1);
      const was = held;
      await putBack();
      await tween(.75, claw.pose, startPose(), renderClaw);
      if (was) status.textContent = "Claw back at the start";
      busy = false;
      if (queued !== null) { const q = queued; queued = null; request(q); }
      return;
    }
    const target = boxes[i];
    markNav(i);
    if (held !== target) {
      // 1. put back the one we're holding
      await putBack();
      // 2. travel along the rail, fingers open
      const h = target.home;
      const above = { ...h, y: raisedY(1) };
      await tween(firstRun ? .6 : .75, claw.pose, above, renderClaw);
      firstRun = false;
      // 3. drop onto the container
      target.el.style.zIndex = 50;
      target.el.classList.remove("is-pile");
      target.el.removeAttribute("tabindex");
      target.el.removeAttribute("role");
      await tween(.56, claw.pose, h, renderClaw);
      // 4. grip
      setOpen(false);
      await wait(.24);
      // 5. lift to top centre, straighten, grow
      target.el.classList.add("is-held");
      held = target;
      await tween(.95, target.pose, heldPose(), p => { renderBox(target, p); renderClaw(p); });
      // 6. doors swing open, content fades in
      setClear(true);
      target.el.classList.add("is-open");
      target.el.querySelector(".inside__content").inert = false;
      status.textContent = `${target.data.title.join("")} opened`;
      await wait(.75);
      // 7. focus the heading
      const hd = target.el.querySelector(".inside__title");
      if (!firstLoadPick) hd.focus({ preventScroll: true });
      firstLoadPick = false;
    }
    busy = false;
    if (queued !== null) { const q = queued; queued = null; if (boxes[q] !== held) request(q); }
  }
  let firstLoadPick = false;

  function markNav(i) {
    navBtns.forEach(b => b.setAttribute("aria-current", String(+b.dataset.pick === i)));
  }

  /* ---------- Init & resize ---------- */
  /* the HELLO … MEET ANASTASIJA sentence sits above the pile, below the resting claw */
  function placeBackdrop() {
    const bd = document.getElementById("backdrop");
    bd.style.fontSize = "";
    const pileTop = Math.min(...boxes.map(b => b.home.y - (L.H / 2) * 1.2)) - (L.phone ? 10 : 16);
    const minTop = CARRIAGE_BOTTOM + 34 + HEAD_H + HEAD_GAP + 24;   // just under the resting claw head
    let h = bd.offsetHeight;
    const room = pileTop - minTop;
    if (h > room && room > 0) {
      const fs = parseFloat(getComputedStyle(bd).fontSize);
      bd.style.fontSize = `${Math.max(40, fs * room / h)}px`;
      h = bd.offsetHeight;
    }
    bd.style.top = `${Math.max(minTop - 30, pileTop - h)}px`;
  }

  function layoutAll() {
    measure();
    placeBackdrop();
    boxes.forEach(b => {
      if (b === held) renderBox(b, heldPose());
      else { renderBox(b, b.home); b.el.style.zIndex = b.z; }
    });
    if (held) renderClaw(heldPose());
    else if (claw.pose) renderClaw({ ...claw.pose, y: raisedY(1), k: 1 });
    else renderClaw(startPose());
  }
  layoutAll();
  setOpen(true);

  let rT;
  addEventListener("resize", () => {
    clearTimeout(rT);
    rT = setTimeout(() => { if (!busy) layoutAll(); else rT = setTimeout(layoutAll, 1200); }, 120);
  });

  navBtns.forEach(b => b.addEventListener("click", () => request(+b.dataset.pick)));

  /* click on empty space: claw puts the box back and returns to its starting position */
  stage.addEventListener("click", e => {
    if (e.target.closest(".box, .backdrop__name, a, button")) return;
    request(HOME);
  });

  /* ---------- Backdrop: visitor's first name ---------- */
  const nameEl = document.getElementById("visitorName");
  const backdrop = document.getElementById("backdrop");
  let saved = ""; try { saved = localStorage.getItem("depot.visitorName") || ""; } catch (e) {}
  if (saved) nameEl.textContent = saved;
  nameEl.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); nameEl.blur(); }
  });
  nameEl.addEventListener("input", () => {
    let v = nameEl.textContent.replace(/[\r\n]/g, "").replace(/\s+/g, " ").trimStart().slice(0, 14);
    if (v !== nameEl.textContent) {
      nameEl.textContent = v;
      const r = document.createRange(); r.selectNodeContents(nameEl); r.collapse(false);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    }
    try { localStorage.setItem("depot.visitorName", v.trim()); } catch (e) {}
  });
  nameEl.addEventListener("paste", e => {
    e.preventDefault();
    const t = (e.clipboardData.getData("text") || "").replace(/\s+/g, " ");
    document.execCommand("insertText", false, t);
  });

  /* ---------- Keyboard ---------- */
  addEventListener("keydown", e => {
    if (e.key === "Escape" && document.activeElement !== nameEl) request(0);
  });

  /* No automatic pick on load: the claw waits empty at the start until a container is chosen. */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeBackdrop);

  // tiny hook for testing
  window.__depot = { request, get held() { return held && held.i; }, get busy() { return busy; } };
})();
