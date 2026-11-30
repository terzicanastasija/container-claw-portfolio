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
      kicker: "04 / Process", title: ["How we\u2019ll ", "work"],
      body: `<ol class="steps">
               <li><b>01 Talk</b><span>We start with your story, goals and audience.</span></li>
               <li><b>02 Concept &amp; Edit</b><span>We shape the visuals, flow and vibe together.</span></li>
               <li><b>03 Ship &amp; Grow</b><span>Publish, test and keep refining.</span></li>
             </ol>` },
    { id: "toolkit", tex: "5", color: "#6c7682", label: ["Tool", "kit"], tag: "05",
      kicker: "05 / Toolkit", title: ["What’s in the ", "box?"],
      body: `${[["Edit", ["Premiere Pro", "DaVinci Resolve"]],
                 ["Social & ads", ["Meta Business Suite", "Ads Manager", "Canva"]],
                 ["This site", ["HTML", "CSS", "JavaScript", "Built with Claude"]]]
               .map(([h, items]) => `<p class="group">${h.replace("&", "&amp;")}</p><ul class="chips">${items.map(t => `<li>${t}</li>`).join("")}</ul>`).join("")}` },
    { id: "whatido", tex: "6", color: "#a91f1b", label: ["What", "I do"], tag: "06",
      kicker: "06 / What I do", title: ["What I can do ", "for you"],
      body: `<ul class="steps offers">
               <li><b>Short-form video edits</b><span>Reels and TikToks cut for the first two seconds and the last frame.</span></li>
               <li><b>Social media management</b><span>Monthly content plans, posting and community, built around your launches.</span></li>
               <li><b>Creative coding &amp; websites</b><span>Playful, interactive websites and landing pages, like this one.</span></li>
             </ul>
             <p class="actions"><a class="mail-pill" href="mailto:anastasijaswork@gmail.com?subject=Project%20enquiry">Email me about your project \u2192</a></p>` },
    { id: "hello", tex: "7", color: "#172f80", label: ["Say", "hello"], tag: "07",
      kicker: "07 / Say hello", title: ["Got an ", "idea?"],
      body: `<p>Have a project in mind, a half-formed idea, or just want to say hi?</p>
             <p class="actions"><a class="mail-pill" href="mailto:anastasijaswork@gmail.com">anastasijaswork@gmail.com \u2192</a>
               <button type="button" class="copy-mail" data-copy="anastasijaswork@gmail.com">Copy address</button></p>` },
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
  const motionMQ = matchMedia("(prefers-reduced-motion: reduce)");
  let T = motionMQ.matches ? 0 : 1;        // time multiplier; 0 = reduced motion (jump straight to each end state)
  motionMQ.addEventListener?.("change", e => { T = e.matches ? 0 : 1; });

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
  const EASE = bezier(.55, 0, .25, 1);     // long moves
  const OUT = bezier(.2, .8, .2, 1);        // moves that answer a click: start fast
  const wait = s => T === 0 ? Promise.resolve() : new Promise(r => setTimeout(r, s * 1000 * T));
  const lerp = (a, b, t) => a + (b - a) * t;
  /* `to` may be a function: it is re-read every frame, so a resize mid-move retargets instead of fighting */
  function tween(seconds, from, to, apply, ease = EASE) {
    const target = typeof to === "function" ? to : () => to;
    if (T === 0) { apply({ ...target() }); return Promise.resolve(); }
    return new Promise(resolve => {
      const dur = Math.max(1, seconds * 1000 * T), t0 = performance.now();
      const start = { ...from };
      const step = now => {
        const p = Math.min(1, (now - t0) / dur), e = ease(p), goal = target(), cur = {};
        for (const k in goal) cur[k] = lerp(start[k] ?? goal[k], goal[k], e);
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
    el.setAttribute("aria-label", `Open ${c.kicker.split("/")[1].trim()}`);
    const label = `<p class="label">${c.label[0]}<br>${c.label[1]}</p>`;
    el.innerHTML = `
      <div class="face face--back face--skin"></div>
      <div class="face face--end face--left"></div>
      <div class="face face--end face--right"></div>
      <div class="face face--top face--skin"></div>
      <div class="face face--bottom"></div>
      <div class="inside">
        <div class="inside__content" id="content-${c.id}" role="region" aria-labelledby="title-${c.id}" inert>
          <button type="button" class="inside__close" aria-label="Close ${c.kicker.split("/")[1].trim()}">✕</button>
          <p class="inside__kicker">${c.kicker}</p>
          <h2 class="inside__title" id="title-${c.id}" tabindex="-1">${c.title[0]}<span class="accent">${c.title[1]}</span>${c.title[2] || ""}</h2>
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
      if (e.target.closest(".inside__close")) { e.stopPropagation(); go(HOME); return; }
      const cta = e.target.closest("[data-pick]");
      if (cta) { e.stopPropagation(); opener = cta; go(+cta.dataset.pick); return; }
      if (e.target.closest("a, button, .inside__content")) return;
      opener = el; go(i);
    });
    el.addEventListener("keydown", e => {
      if ((e.key === "Enter" || e.key === " ") && e.target === el) { e.preventDefault(); opener = el; go(i); }
    });
    return box;
  });

  /* ---------- Layout ---------- */
  let L = {}, orderKey = "";            // layout metrics
  function measure() {
    const sw = stage.clientWidth, sh = stage.clientHeight;
    const phone = sw <= 700;                 // one source of truth: the stage
    let W, hr, dr, grow;
    if (phone) { W = Math.min(150, sw * .34); hr = .78; dr = .65; grow = sw > 500 ? 3.4 : 2.7; }
    else { W = Math.min(250, Math.max(170, sw * .17)); hr = .68; dr = .55; grow = 2.4; }
    const H = W * hr, D = W * dr;
    // keep the held container on screen (top area of the stage)
    const maxHeldW = sw * (phone ? .98 : .62);
    const maxHeldH = sh * (phone ? .58 : .56);
    grow = Math.min(grow, maxHeldW / W, maxHeldH / H);
    L = { sw, sh, phone, W, H, D, grow };
    boxes.forEach((b, i) => {
      const [x, y, rx, ry, rz] = PILE_DESKTOP[i];
      const xy = phone ? [.5 + (PILE_PHONE_XY[i][0] - .5) * .86, PILE_PHONE_XY[i][1]] : [x, y];   // tighter heap on phones
      b.home = { x: xy[0] * sw, y: xy[1] * sh, rx, ry, rz, k: 1 };
      // lower containers sit in front of higher ones
      b.z = 10 + Math.round(xy[1] * 30);
    });
    // keyboard order follows the visual heap: top row first, then left to right
    const order = [...boxes].sort((a, b) => (Math.round(a.home.y / (L.H * .6)) - Math.round(b.home.y / (L.H * .6))) || (a.home.x - b.home.x));
    const key = order.map(b => b.i).join();
    if (key !== orderKey) { order.forEach(b => pileEl.appendChild(b.el)); orderKey = key; }
  }
  const flatPose = () => ({ ...heldPose(), rx: 0, ry: 0 });   // straight on once open, so text is not skewed
  const heldPose = () => {
    const h = L.H * L.grow;
    return { x: L.sw / 2, y: CARRIAGE_BOTTOM + 22 + HEAD_H + HEAD_GAP + h / 2 + 6, ...(T === 0 ? { rx: 0, ry: 0, rz: 0 } : HELD_TILT), k: L.grow };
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
  let held = null, busy = false, queued = null, opener = null, needsLayout = false;

  function request(i) {
    if (busy) { queued = i; return; }
    run(i);
  }

  const HOME = "home";
  const startPose = () => ({ x: L.sw / 2, y: raisedY(1), rx: -10, ry: 0, rz: 0, k: 1 });
  const both = b => p => { renderBox(b, p); renderClaw(p); };

  /* deep links: #work, #about … ; back button closes / reopens */
  const idOf = i => i === HOME ? "" : CONTAINERS[i].id;
  const fromHash = () => { const k = CONTAINERS.findIndex(c => "#" + c.id === location.hash); return k < 0 ? HOME : k; };
  function go(i) {
    const h = idOf(i) ? "#" + idOf(i) : "";
    if (location.hash !== h) {
      try { history.pushState(null, "", h || location.pathname + location.search); } catch (e) {}
    }
    request(i);
  }
  addEventListener("popstate", () => request(fromHash()));

  // close the doors of the held container and let go of it
  async function closeDoors(b) {
    b.hadFocus = b.el.contains(document.activeElement);
    b.el.querySelector(".inside__content").inert = true;
    b.el.classList.remove("is-open");
    setClear(false);
    await tween(.25, b.pose, heldPose, both(b), OUT);
    b.el.classList.remove("is-held");
    held = null;
    setOpen(true);
  }
  // the released container drops back to its own spot in the pile
  async function sendHome(b) {
    await tween(.5, b.pose, () => b.home, p => renderBox(b, p));
    b.el.style.zIndex = b.z;
    b.el.classList.add("is-pile");
    b.el.setAttribute("tabindex", "0");
    b.el.setAttribute("role", "button");
  }

  async function run(i) {
    busy = true;
    try {
      if (i === HOME) {
        markNav(-1);
        if (held) {
          const b = held;
          await closeDoors(b);
          await Promise.all([sendHome(b), tween(.5, claw.pose, startPose, renderClaw, OUT)]);
          if (b.hadFocus) {
            const back = opener && document.contains(opener) && !opener.closest(".box.is-held") ? opener : b.el;
            back.focus({ preventScroll: true });
          }
          opener = null;
        } else {
          await tween(.5, claw.pose, startPose, renderClaw, OUT);
        }
        return;
      }
      const target = boxes[i];
      markNav(i);
      if (held === target) return;
      const above = () => ({ ...target.home, y: raisedY(1) });
      if (held) {
        // switch: the old box drops home on its own while the claw is already travelling
        const b = held;
        await closeDoors(b);
        await Promise.all([sendHome(b), tween(.45, claw.pose, above, renderClaw, OUT)]);
      } else {
        setOpen(true);
        await tween(.45, claw.pose, above, renderClaw, OUT);
      }
      // drop onto the container
      target.el.style.zIndex = 50;
      target.el.classList.remove("is-pile");
      target.el.removeAttribute("tabindex");
      target.el.removeAttribute("role");
      await tween(.28, claw.pose, () => target.home, renderClaw);
      // grip
      setOpen(false);
      await wait(.1);
      // lift to the top centre and grow (real sizes, not scale)
      target.el.classList.add("is-held");
      held = target;
      await tween(.5, target.pose, heldPose, both(target), OUT);
      // doors swing open while the box turns to face the visitor
      setClear(true);
      target.el.classList.add("is-open");
      const content = target.el.querySelector(".inside__content");
      content.inert = false;
      await tween(.35, target.pose, flatPose, both(target), OUT);
      content.classList.toggle("has-more", content.scrollHeight > content.clientHeight + 4);
      target.el.querySelector(".inside__title").focus({ preventScroll: true });
    } finally {
      busy = false;
      if (needsLayout) { needsLayout = false; layoutAll(); }
      if (queued !== null) { const q = queued; queued = null; request(q); }
    }
  }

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
    const fs = parseFloat(getComputedStyle(bd).fontSize);
    const h = bd.offsetHeight;
    const room = pileTop - minTop;
    let finalH = h;
    if (h > room && room > 0) {
      const nf = Math.max(40, fs * room / h);
      bd.style.fontSize = `${nf}px`;
      finalH = h * nf / fs;
    }
    bd.style.top = `${Math.max(minTop - 30, pileTop - finalH)}px`;
  }

  function layoutAll() {
    measure();
    placeBackdrop();
    boxes.forEach(b => {
      if (b === held) renderBox(b, b.el.classList.contains("is-open") ? flatPose() : heldPose());
      else { renderBox(b, b.home); b.el.style.zIndex = b.z; }
    });
    if (held) renderClaw(held.pose);
    else if (claw.pose) renderClaw({ ...claw.pose, x: L.sw / 2, y: raisedY(1), k: 1 });
    else renderClaw(startPose());
  }
  layoutAll();
  setOpen(true);

  /* one observer on the stage; running moves re-read their targets, idle state is re-laid out */
  let rf = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(rf);
    rf = requestAnimationFrame(() => {
      if (busy) { measure(); placeBackdrop(); needsLayout = true; }
      else layoutAll();
    });
  }).observe(stage);

  navBtns.forEach(b => b.addEventListener("click", () => { opener = b; go(+b.dataset.pick); }));

  /* click on empty space: claw puts the box back and returns to its starting position */
  stage.addEventListener("click", e => {
    if (e.target.closest(".box, .backdrop__name, a, button")) return;
    go(HOME);
  });

  /* copy-address buttons */
  document.addEventListener("click", async e => {
    const btn = e.target.closest(".copy-mail"); if (!btn) return;
    e.stopPropagation();
    try { await navigator.clipboard.writeText(btn.dataset.copy); btn.textContent = "Copied ✓"; }
    catch (err) { btn.textContent = btn.dataset.copy; }
    setTimeout(() => { btn.textContent = "Copy address"; }, 2200);
  });

  /* ---------- Backdrop: visitor's first name ---------- */
  const nameEl = document.getElementById("visitorName");
    const KEY = "anastasija.visitorName";
  let saved = ""; try { saved = localStorage.getItem(KEY) || localStorage.getItem("depot.visitorName") || ""; } catch (e) {}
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
    try { localStorage.setItem(KEY, v.trim()); } catch (e) {}
  });
  nameEl.addEventListener("paste", e => {
    e.preventDefault();
    const t = (e.clipboardData.getData("text") || "").replace(/\s+/g, " ");
    const sel = getSelection(); if (!sel.rangeCount) return;
    const r = sel.getRangeAt(0); r.deleteContents(); r.insertNode(document.createTextNode(t)); r.collapse(false);
    nameEl.dispatchEvent(new Event("input"));
  });

  /* ---------- Keyboard ---------- */
  addEventListener("keydown", e => {
    // Escape closes the open container
    if (e.key === "Escape" && held && document.activeElement !== nameEl) go(HOME);
  });

  /* No automatic pick on load: the claw waits empty at the start until a container is chosen. */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeBackdrop);
  if (fromHash() !== HOME) setTimeout(() => request(fromHash()), 300);   // opened from a deep link

  // tiny hook for testing
  window.__depot = { request, get held() { return held && held.i; }, get busy() { return busy; } };
})();
