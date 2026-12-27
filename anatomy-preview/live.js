const D = __DATA__;
const root = document.querySelector(".rn");
const stage = root.querySelector(".rn-stage");
const svg = stage.querySelector(".rn-front");
const explodeBtn = root.querySelector("[data-explode]");
const explodeLabel = root.querySelector("[data-explode-label]");
const readout = root.querySelector("[data-readout]");
const live = root.querySelector("[data-live]");
const partButtons = [...root.querySelectorAll(".rn-part")];
const finishButtons = [...root.querySelectorAll("[data-finish-btn]")];
const specRows = [...root.querySelectorAll("[data-spec-row]")];
const still = matchMedia("(prefers-reduced-motion: reduce)");

const nodes = [...svg.querySelectorAll(".it")].map((el) => ({
  el,
  piece: el.dataset.piece,
  ride: el.dataset.ride || el.dataset.piece,
  key: Number(el.dataset.k),
  m: el.dataset.m.split(",").map(Number),
  index: Number(el.dataset.i),
  shown: "",
}));
for (const node of nodes) node.lift = node.m[0] * D.V[0] + node.m[1] * D.V[1] + node.m[2] * D.V[2];
let order = nodes.map((_, index) => index);

const IDS = Object.keys(D.pieces);
const STAGGER = D.stagger;
const SPRING = D.spring;
const piece = Object.fromEntries(IDS.map((id) => [id, { x: 0, v: 0, target: 0, pending: null }]));

let clock = 0;
let apart = false;
let selected = null;
let inside = false;
let leaveTimer = 0;
let touring = !still.matches;
let tourClock = -1;
let idleTimer = 0;
let visible = true;
let frame = 0;
let last = 0;

function say(text) {
  if (readout && readout.textContent !== text) readout.textContent = text;
}

function defaultReadout() {
  if (apart) return `Exploded · 10 groups · ${D.totalParts} parts`;
  return `Assembled · 40×50 mm · ${D.totalParts} parts`;
}

function updateReadout() {
  if (selected && D.pieces[selected]) {
    say(D.pieces[selected].say);
  } else {
    say(defaultReadout());
  }
  const aria = selected ? D.pieces[selected].say : defaultReadout();
  if (stage.getAttribute("aria-valuetext") !== aria) stage.setAttribute("aria-valuetext", aria);
}

function setApart(on) {
  if (apart === on) return;
  apart = on;
  const goal = on ? 1 : 0;
  let index = 0;
  for (const id of on ? STAGGER : [...STAGGER].reverse()) {
    if (!piece[id]) continue;
    if (piece[id].target === goal) {
      piece[id].pending = null;
    } else {
      piece[id].pending = { value: goal, at: clock + (still.matches ? 0 : index++ * SPRING.stagger) };
    }
  }
  if (explodeBtn) explodeBtn.setAttribute("aria-pressed", String(on));
  if (explodeLabel) explodeLabel.textContent = on ? "Assemble" : "Explode";
  if (live) live.textContent = on ? "Exploded view, 10 assemblies" : "Assembled ladder joint";
  updateReadout();
  run();
}

function select(id) {
  if (id === "stand") id = null;
  if (selected === id) return;
  selected = id;
  for (const node of nodes) {
    if (id !== null && node.piece === id) node.el.setAttribute("data-on", "");
    else node.el.removeAttribute("data-on");
  }
  if (id) stage.setAttribute("data-focus", "");
  else stage.removeAttribute("data-focus");
  partButtons.forEach((button) => (button.dataset.part === id ? button.setAttribute("data-on", "") : button.removeAttribute("data-on")));
  specRows.forEach((row) => (row.dataset.specRow === id ? row.setAttribute("data-on", "") : row.removeAttribute("data-on")));
  stage.setAttribute("aria-valuenow", String(id ? D.order.indexOf(id) + 1 : 0));
  updateReadout();
}

function steerSpring(state, dt, calm) {
  if (state.pending && clock >= state.pending.at) {
    state.target = state.pending.value;
    state.pending = null;
  }
  if (calm) {
    state.x = state.target;
    state.v = 0;
    return false;
  }
  for (let index = 0; index < SPRING.substeps; index++) {
    const h = dt / SPRING.substeps;
    state.v += ((state.target - state.x) * SPRING.stiffness - state.v * SPRING.damping) * h;
    state.x += state.v * h;
  }
  if (Math.abs(state.target - state.x) < 2e-4 && Math.abs(state.v) < 2e-4) {
    state.x = state.target;
    state.v = 0;
    return state.pending !== null;
  }
  return true;
}

function place() {
  for (const node of nodes) {
    const share = piece[node.ride] ? piece[node.ride].x : 0;
    const tx = (D.EX[0] * node.m[0] + D.EY[0] * node.m[1] + D.EZ[0] * node.m[2]) * share;
    const ty = (D.EX[1] * node.m[0] + D.EY[1] * node.m[1] + D.EZ[1] * node.m[2]) * share;
    const text = Math.abs(share) < 1e-4 ? "" : `translate(${tx.toFixed(2)} ${ty.toFixed(2)})`;
    if (text !== node.shown) {
      node.shown = text;
      if (text) node.el.setAttribute("transform", text);
      else node.el.removeAttribute("transform");
    }
  }
  const next = nodes
    .map((_, index) => index)
    .sort((a, b) => nodes[a].key + nodes[a].lift * (piece[nodes[a].ride]?.x ?? 0) - (nodes[b].key + nodes[b].lift * (piece[nodes[b].ride]?.x ?? 0)));
  if (next.some((index, at) => index !== order[at])) {
    const fragment = document.createDocumentFragment();
    for (const index of next) fragment.appendChild(nodes[index].el);
    svg.appendChild(fragment);
    order = next;
  }
}

const TOUR_STEPS = [
  { at: 0.9, apart: true, part: null },
  { at: 2.3, apart: true, part: "bracket" },
  { at: 3.9, apart: true, part: "camlock" },
  { at: 5.5, apart: true, part: "inserts" },
  { at: 7.1, apart: true, part: "shelf" },
  { at: 8.6, apart: false, part: null },
];
const TOUR_CYCLE = 10.6;

function tourAt(t) {
  const cyc = ((t % TOUR_CYCLE) + TOUR_CYCLE) % TOUR_CYCLE;
  let step = { apart: false, part: null };
  for (const s of TOUR_STEPS) {
    if (cyc >= s.at) step = s;
  }
  return step;
}

function quietTour() {
  touring = false;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (still.matches || inside || partButtons.some((b) => b.matches(":hover, :focus-visible"))) return;
    tourClock = -0.4;
    touring = true;
    run();
  }, 4200);
}

function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  clock += dt;
  const calm = still.matches;
  if (touring) {
    tourClock += dt;
    if (tourClock >= 0) {
      const step = tourAt(tourClock);
      setApart(step.apart);
      select(step.part);
    }
  }
  let moving = false;
  for (const id of IDS) {
    if (steerSpring(piece[id], dt, calm)) moving = true;
  }
  place();
  frame = visible && (moving || touring) ? requestAnimationFrame(tick) : 0;
}

function run() {
  if (!frame && visible) {
    last = 0;
    frame = requestAnimationFrame(tick);
  }
}

new IntersectionObserver(
  (entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible) run();
  },
  { rootMargin: "120px 0px" },
).observe(stage);

function pieceAt(event) {
  const hit = document.elementFromPoint(event.clientX, event.clientY);
  const item = hit && hit.closest ? hit.closest(".it") : null;
  return item ? item.dataset.piece : null;
}

stage.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch") return;
  inside = true;
  clearTimeout(leaveTimer);
  quietTour();
  setApart(true);
  select(pieceAt(event));
  run();
});

stage.addEventListener("pointerleave", () => {
  inside = false;
  clearTimeout(leaveTimer);
  leaveTimer = setTimeout(() => {
    if (inside) return;
    select(null);
    setApart(false);
  }, 280);
});

stage.addEventListener("pointerdown", (event) => {
  if (event.pointerType !== "touch") return;
  quietTour();
  const id = pieceAt(event);
  if (!id || id === "stand") {
    select(null);
    setApart(!apart);
  } else {
    setApart(true);
    select(id);
  }
  run();
});

if (explodeBtn) {
  explodeBtn.addEventListener("click", () => {
    quietTour();
    const next = !apart;
    setApart(next);
    if (!next) select(null);
    run();
  });
}

finishButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const fin = button.dataset.finishBtn;
    root.dataset.finish = fin;
    finishButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.finishBtn === fin)));
    if (live) live.textContent = `Switched finish to ${fin === "walnut-black" ? "Walnut and Matte Black" : "13-Ply Birch and Brushed Silver"}`;
  });
});

partButtons.forEach((button) => {
  const show = () => {
    quietTour();
    clearTimeout(leaveTimer);
    setApart(true);
    select(button.dataset.part);
    run();
  };
  const hide = () => {
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(() => {
      if (inside || partButtons.some((other) => other.matches(":hover, :focus-visible"))) return;
      select(null);
      setApart(false);
    }, 280);
  };
  button.addEventListener("pointerenter", show);
  button.addEventListener("focus", show);
  button.addEventListener("pointerleave", hide);
  button.addEventListener("blur", hide);
  button.addEventListener("click", show);
});

specRows.forEach((row) => {
  row.addEventListener("pointerenter", () => {
    quietTour();
    clearTimeout(leaveTimer);
    setApart(true);
    select(row.dataset.specRow);
    run();
  });
  row.addEventListener("pointerleave", () => {
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(() => {
      if (inside || partButtons.some((other) => other.matches(":hover, :focus-visible"))) return;
      select(null);
      setApart(false);
    }, 280);
  });
});

stage.addEventListener("keydown", (event) => {
  const index = selected ? D.order.indexOf(selected) : -1;
  let next = null;
  if (event.key === "ArrowRight" || event.key === "ArrowDown") next = Math.min(D.order.length - 1, index + 1);
  else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = Math.max(0, index - 1);
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = D.order.length - 1;
  else if (event.key === "Escape") {
    event.preventDefault();
    quietTour();
    select(null);
    setApart(false);
    run();
    return;
  } else if (event.key === " " || event.key === "Enter") {
    event.preventDefault();
    quietTour();
    const nextApart = !apart;
    setApart(nextApart);
    if (!nextApart) select(null);
    run();
    return;
  }
  if (next === null) return;
  event.preventDefault();
  quietTour();
  setApart(true);
  select(D.order[next]);
  run();
});

if (still.matches) touring = false;
const narrow = matchMedia("(hover: none), (max-width: 480px)");
const hint = root.querySelector(".rn-hint");
const updateHint = () => {
  if (hint) hint.textContent = narrow.matches ? "Tap joint or select a part" : "Hover joint or press Space / ← →";
};
updateHint();
narrow.addEventListener("change", updateHint);
place();
updateReadout();
if (touring) run();
