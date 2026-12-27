"use client";

import React, { useEffect, useRef, useState } from "react";
import { getCopy } from "@/lib/i18n";
import { useLocaleStore } from "@/store/useLocaleStore";
import {
  LADDER_JOINT_INNER_SVG,
  LADDER_JOINT_PHYSICS,
  LADDER_JOINT_VIEWBOX,
} from "@/components/marketing/ladderJointSvg";
import "@/components/marketing/ladderJoint.css";

type FinishMode = "birch-silver" | "walnut-black";

interface SpringState {
  x: number;
  v: number;
  target: number;
  pending: { value: number; at: number } | null;
}

interface SvgNodeRecord {
  el: SVGGElement;
  piece: string;
  ride: string;
  key: number;
  m: [number, number, number];
  lift: number;
  shown: string;
}

const TOUR_STEPS: Array<{ at: number; apart: boolean; groupId: string | null }> = [
  { at: 0.9, apart: true, groupId: null },
  { at: 2.3, apart: true, groupId: "rail" },
  { at: 3.9, apart: true, groupId: "lock" },
  { at: 5.5, apart: true, groupId: "shelf" },
  { at: 7.1, apart: true, groupId: "cable" },
  { at: 8.6, apart: false, groupId: null },
];
const TOUR_CYCLE = 10.6;

export function LadderJointAnatomy() {
  const locale = useLocaleStore((s) => s.locale);
  const unit = useLocaleStore((s) => s.unit);
  const t = getCopy(locale).anatomy;

  const [finish, setFinish] = useState<FinishMode>("birch-silver");
  const [apart, setApart] = useState(false);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [isTouchHint, setIsTouchHint] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Imperative spring animation controller refs (mirrors original live.js smoothly at 60fps)
  const controllerRef = useRef<{
    setApart: (on: boolean) => void;
    selectGroup: (groupId: string | null) => void;
    quietTour: () => void;
    scheduleLeave: () => void;
    cancelLeave: () => void;
  } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(hover: none), (max-width: 640px)");
    const sync = () => setIsTouchHint(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const stageEl = stageRef.current;
    const svgEl = svgRef.current;
    if (!stageEl || !svgEl) return;

    const D = LADDER_JOINT_PHYSICS;
    const SPRING = D.spring;
    const STAGGER = D.stagger;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    const groupMap = new Map<string, readonly string[]>();
    for (const g of t.groups) {
      groupMap.set(g.id, g.pieces);
    }

    const pieceToGroup = (pieceId: string | null): string | null => {
      if (!pieceId || pieceId === "stand") return null;
      if (pieceId === "pillar" || pieceId === "cap" || pieceId === "foot") return "rail";
      if (
        pieceId === "bracket" ||
        pieceId === "camlock" ||
        pieceId === "fasteners" ||
        pieceId === "inserts"
      ) {
        return "lock";
      }
      if (pieceId === "shelf" || pieceId === "pegclip") return "shelf";
      if (pieceId === "grommet") return "cable";
      return null;
    };

    const nodes: SvgNodeRecord[] = Array.from(
      svgEl.querySelectorAll<SVGGElement>(".it")
    ).map((el) => {
      const mParts = (el.dataset.m ?? "0,0,0").split(",").map(Number);
      const m: [number, number, number] = [
        mParts[0] || 0,
        mParts[1] || 0,
        mParts[2] || 0,
      ];
      const pName = el.dataset.piece ?? "";
      return {
        el,
        piece: pName,
        ride: el.dataset.ride || pName,
        key: Number(el.dataset.k ?? "0"),
        m,
        lift: m[0] * D.V[0] + m[1] * D.V[1] + m[2] * D.V[2],
        shown: "",
      };
    });
    let order = nodes.map((_, idx) => idx);

    const pieceIds = Array.from(new Set([...D.order, ...D.stagger]));
    const states: Record<string, SpringState> = Object.fromEntries(
      pieceIds.map((id) => [id, { x: 0, v: 0, target: 0, pending: null }])
    );

    let clock = 0;
    let isApart = false;
    let currentGroup: string | null = null;
    let inside = false;
    let leaveTimer = 0;
    let touring = !still.matches;
    let tourClock = -1;
    let idleTimer = 0;
    let visible = true;
    let rafId = 0;
    let lastTs = 0;

    const applyHighlight = (groupId: string | null) => {
      const activePieces =
        groupId === "rail"
          ? new Set(["pillar", "cap", "foot"])
          : groupId === "lock"
            ? new Set(["bracket", "camlock"])
            : groupId === "shelf"
              ? new Set(["shelf", "pegclip"])
              : groupId === "cable"
                ? new Set(["grommet"])
                : null;

      for (const node of nodes) {
        if (activePieces && activePieces.has(node.piece)) {
          node.el.setAttribute("data-on", "");
        } else {
          node.el.removeAttribute("data-on");
        }
      }
      if (activePieces) stageEl.setAttribute("data-focus", "");
      else stageEl.removeAttribute("data-focus");
    };

    const steerSpring = (st: SpringState, dt: number, calm: boolean): boolean => {
      if (st.pending && clock >= st.pending.at) {
        st.target = st.pending.value;
        st.pending = null;
      }
      if (calm) {
        st.x = st.target;
        st.v = 0;
        return false;
      }
      for (let i = 0; i < SPRING.substeps; i += 1) {
        const h = dt / SPRING.substeps;
        st.v += ((st.target - st.x) * SPRING.stiffness - st.v * SPRING.damping) * h;
        st.x += st.v * h;
      }
      if (Math.abs(st.target - st.x) < 2e-4 && Math.abs(st.v) < 2e-4) {
        st.x = st.target;
        st.v = 0;
        return st.pending !== null;
      }
      return true;
    };

    const place = () => {
      for (const node of nodes) {
        const share = states[node.ride]?.x ?? 0;
        const tx =
          (D.EX[0] * node.m[0] + D.EY[0] * node.m[1] + D.EZ[0] * node.m[2]) * share;
        const ty =
          (D.EX[1] * node.m[0] + D.EY[1] * node.m[1] + D.EZ[1] * node.m[2]) * share;
        const text =
          Math.abs(share) < 1e-4 ? "" : `translate(${tx.toFixed(2)} ${ty.toFixed(2)})`;
        if (text !== node.shown) {
          node.shown = text;
          if (text) node.el.setAttribute("transform", text);
          else node.el.removeAttribute("transform");
        }
      }
      const next = nodes
        .map((_, idx) => idx)
        .sort(
          (a, b) =>
            nodes[a].key +
            nodes[a].lift * (states[nodes[a].ride]?.x ?? 0) -
            (nodes[b].key + nodes[b].lift * (states[nodes[b].ride]?.x ?? 0))
        );
      if (next.some((idx, at) => idx !== order[at])) {
        const frag = document.createDocumentFragment();
        for (const idx of next) frag.appendChild(nodes[idx].el);
        svgEl.appendChild(frag);
        order = next;
      }
    };

    const run = () => {
      if (!rafId && visible) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const setApartInternal = (on: boolean) => {
      if (isApart === on) return;
      isApart = on;
      const goal = on ? 1 : 0;
      let idx = 0;
      for (const id of on ? STAGGER : [...STAGGER].reverse()) {
        const st = states[id];
        if (!st) continue;
        if (st.target === goal) {
          st.pending = null;
        } else {
          st.pending = {
            value: goal,
            at: clock + (still.matches ? 0 : idx++ * SPRING.stagger),
          };
        }
      }
      setApart(on);
      run();
    };

    const selectGroupInternal = (groupId: string | null) => {
      if (currentGroup === groupId) return;
      currentGroup = groupId;
      applyHighlight(groupId);
      setActiveGroupId(groupId);
    };

    const quietTour = () => {
      touring = false;
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        if (still.matches || inside) return;
        tourClock = -0.4;
        touring = true;
        run();
      }, 5200);
    };

    const tick = (now: number) => {
      const dt = lastTs ? Math.min((now - lastTs) / 1000, 1 / 30) : 1 / 60;
      lastTs = now;
      clock += dt;
      const calm = still.matches;

      if (touring) {
        tourClock += dt;
        if (tourClock >= 0) {
          const cyc = ((tourClock % TOUR_CYCLE) + TOUR_CYCLE) % TOUR_CYCLE;
          let step: { apart: boolean; groupId: string | null } = {
            apart: false,
            groupId: null,
          };
          for (const s of TOUR_STEPS) {
            if (cyc >= s.at) step = s;
          }
          setApartInternal(step.apart);
          selectGroupInternal(step.groupId);
        }
      }

      let moving = false;
      for (const id of pieceIds) {
        if (steerSpring(states[id], dt, calm)) moving = true;
      }
      place();
      rafId = visible && (moving || touring) ? window.requestAnimationFrame(tick) : 0;
    };

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[entries.length - 1]?.isIntersecting ?? true;
        if (visible) run();
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(stageEl);

    const pieceAt = (ev: PointerEvent): string | null => {
      const hit = document.elementFromPoint(ev.clientX, ev.clientY);
      const item = hit?.closest?.(".it") as SVGGElement | null;
      return item ? item.dataset.piece ?? null : null;
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (ev.pointerType === "touch") return;
      inside = true;
      window.clearTimeout(leaveTimer);
      quietTour();
      setApartInternal(true);
      selectGroupInternal(pieceToGroup(pieceAt(ev)));
      run();
    };

    const onPointerLeave = () => {
      inside = false;
      window.clearTimeout(leaveTimer);
      leaveTimer = window.setTimeout(() => {
        if (inside) return;
        selectGroupInternal(null);
        setApartInternal(false);
      }, 280);
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.pointerType !== "touch") return;
      quietTour();
      const g = pieceToGroup(pieceAt(ev));
      if (!g) {
        selectGroupInternal(null);
        setApartInternal(!isApart);
      } else {
        setApartInternal(true);
        selectGroupInternal(g);
      }
      run();
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      const ids = ["rail", "lock", "shelf", "cable"];
      const idx = currentGroup ? ids.indexOf(currentGroup) : -1;
      if (ev.key === "ArrowRight" || ev.key === "ArrowDown") {
        ev.preventDefault();
        quietTour();
        setApartInternal(true);
        selectGroupInternal(ids[Math.min(ids.length - 1, idx + 1)]);
      } else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") {
        ev.preventDefault();
        quietTour();
        setApartInternal(true);
        selectGroupInternal(ids[Math.max(0, idx - 1)]);
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        quietTour();
        selectGroupInternal(null);
        setApartInternal(false);
      } else if (ev.key === " " || ev.key === "Enter") {
        ev.preventDefault();
        quietTour();
        const next = !isApart;
        setApartInternal(next);
        if (!next) selectGroupInternal(null);
      }
    };

    stageEl.addEventListener("pointermove", onPointerMove);
    stageEl.addEventListener("pointerleave", onPointerLeave);
    stageEl.addEventListener("pointerdown", onPointerDown);
    stageEl.addEventListener("keydown", onKeyDown);

    controllerRef.current = {
      setApart: (on) => {
        quietTour();
        setApartInternal(on);
        if (!on) selectGroupInternal(null);
      },
      selectGroup: (groupId) => {
        quietTour();
        window.clearTimeout(leaveTimer);
        if (groupId) {
          setApartInternal(true);
          selectGroupInternal(groupId);
        } else {
          selectGroupInternal(null);
        }
      },
      quietTour,
      scheduleLeave: () => {
        window.clearTimeout(leaveTimer);
        leaveTimer = window.setTimeout(() => {
          if (inside) return;
          selectGroupInternal(null);
          setApartInternal(false);
        }, 280);
      },
      cancelLeave: () => window.clearTimeout(leaveTimer),
    };

    place();
    if (touring) run();

    return () => {
      controllerRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(leaveTimer);
      window.clearTimeout(idleTimer);
      io.disconnect();
      stageEl.removeEventListener("pointermove", onPointerMove);
      stageEl.removeEventListener("pointerleave", onPointerLeave);
      stageEl.removeEventListener("pointerdown", onPointerDown);
      stageEl.removeEventListener("keydown", onKeyDown);
    };
  // Only mount physics loop once; copy reads reactively outside SVG.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeGroup = t.groups.find((g) => g.id === activeGroupId) ?? null;

  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-[1240px] px-5 py-20 md:px-10 md:py-28 scroll-mt-16"
    >
      {/* Section Header */}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-[600px]">
          <div className="inline-flex items-center gap-2 text-[11.5px] font-medium tracking-[0.1em] uppercase text-[#77766F]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34483A]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </div>
          <h2 className="mt-3 text-[30px] md:text-[40px] font-semibold leading-[1.1] tracking-[-0.025em] text-[#282A27]">
            {t.title}
          </h2>
          <p className="mt-3 text-[15px] md:text-[16px] leading-[1.6] text-[#5B5A53]">
            {t.subtitle}
          </p>
        </div>

        {/* Finish Switcher (Birch + Silver / Walnut + Black) */}
        <div
          role="group"
          aria-label="Material finish pairing"
          className="inline-flex self-start items-center gap-1 rounded-full border border-[#D8D2C7] bg-[#E4DED2] p-1 shrink-0"
        >
          <button
            type="button"
            data-finish-btn="birch-silver"
            aria-pressed={finish === "birch-silver"}
            onClick={() => setFinish("birch-silver")}
            className={`cursor-pointer inline-flex items-center gap-2 h-8 px-3.5 rounded-full text-[12px] font-medium transition-all duration-200 apple-ease ${
              finish === "birch-silver"
                ? "bg-[#F6F3EC] text-[#282A27] shadow-xs"
                : "text-[#77766F] hover:text-[#282A27]"
            }`}
          >
            <span className="inline-flex w-3.5 h-2.5 rounded-[3px] overflow-hidden ring-1 ring-black/15">
              <i className="w-1/2 h-full bg-[#D4C1A5]" />
              <i className="w-1/2 h-full bg-[#C9CDD1]" />
            </span>
            {t.finishes.birchSilver}
          </button>

          <button
            type="button"
            data-finish-btn="walnut-black"
            aria-pressed={finish === "walnut-black"}
            onClick={() => setFinish("walnut-black")}
            className={`cursor-pointer inline-flex items-center gap-2 h-8 px-3.5 rounded-full text-[12px] font-medium transition-all duration-200 apple-ease ${
              finish === "walnut-black"
                ? "bg-[#F6F3EC] text-[#282A27] shadow-xs"
                : "text-[#77766F] hover:text-[#282A27]"
            }`}
          >
            <span className="inline-flex w-3.5 h-2.5 rounded-[3px] overflow-hidden ring-1 ring-black/15">
              <i className="w-1/2 h-full bg-[#805536]" />
              <i className="w-1/2 h-full bg-[#282A27]" />
            </span>
            {t.finishes.walnutBlack}
          </button>
        </div>
      </div>

      {/* Main Architectural Stage + 4 Consumer Feature Controls */}
      <div
        className="rn-iso-scope mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch"
        data-finish={finish}
      >
        {/* Left: Pure Isometric Vector Plate */}
        <div className="lg:col-span-7 relative rounded-[24px] border border-[#D8D2C7] bg-[#F6F3EC] p-5 md:p-8 flex flex-col justify-between overflow-hidden shadow-[0_18px_46px_-34px_rgba(40,42,39,0.2)]">
          {/* Clean corner label row (zero Fig 01 / Ortho FOV jargon) */}
          <div className="flex items-center justify-between gap-2 text-[11px] font-medium tracking-[0.07em] uppercase text-[#77766F]">
            <span className="text-[#282A27] font-semibold">{t.cardTitle}</span>
            <span className="text-[#34483A] truncate tabular-nums">
              {activeGroup
                ? `${activeGroup.num} · ${activeGroup.title}`
                : apart
                  ? t.readoutExploded
                  : t.readoutDefault}
            </span>
          </div>

          {/* Interactive SVG stage */}
          <div
            ref={stageRef}
            className="rn-stage my-2 w-full max-w-[640px] mx-auto select-none touch-pan-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34483A] rounded-xl"
            tabIndex={0}
            role="region"
            aria-label="Interactive exploded view of the Rendly rail and shelf joint"
          >
            <svg
              ref={svgRef}
              xmlns="http://www.w3.org/2000/svg"
              className="iso-svg rn-front"
              viewBox={LADDER_JOINT_VIEWBOX}
              role="img"
              aria-label="Exploded view showing the wall rail, anti-lift lock, modular shelf and pegboard, and hidden cable grommet"
              dangerouslySetInnerHTML={{ __html: LADDER_JOINT_INNER_SVG }}
            />
          </div>

          {/* Bottom controls bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              data-anatomy-explode="true"
              aria-pressed={apart}
              onClick={() => controllerRef.current?.setApart(!apart)}
              className="cursor-pointer inline-flex items-center gap-2.5 h-9 px-4 rounded-full bg-[#34483A] hover:bg-[#2A3B2F] text-[#F6F3EC] text-[12px] font-medium tracking-[0.03em] transition-all duration-200 apple-ease active:scale-[0.97]"
            >
              <span
                className={`w-2 h-2 rounded-full transition-colors ${
                  apart ? "bg-[#C77D5B]" : "bg-[#8AA08D]"
                }`}
                aria-hidden="true"
              />
              <span>{apart ? t.assemble : t.explode}</span>
            </button>

            <span className="text-[11.5px] text-[#77766F]">
              {isTouchHint ? t.hintTouch : t.hintDesktop}
            </span>
          </div>
        </div>

        {/* Right: 4 Consumer Benefit Cards (replacing 10-part engineering bar + spec table) */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-3">
          {t.groups.map((group) => {
            const active = activeGroupId === group.id;
            const metricValue = unit === "cm" ? group.metricCm : group.metricIn;
            return (
              <button
                key={group.id}
                type="button"
                data-anatomy-group={group.id}
                aria-pressed={active}
                onPointerEnter={() => controllerRef.current?.selectGroup(group.id)}
                onPointerLeave={() => controllerRef.current?.scheduleLeave()}
                onFocus={() => controllerRef.current?.selectGroup(group.id)}
                onClick={() => controllerRef.current?.selectGroup(active ? null : group.id)}
                className={`cursor-pointer w-full rounded-[18px] border p-5 text-left transition-all duration-200 apple-ease ${
                  active
                    ? "border-[#34483A] bg-[#34483A] text-[#F6F3EC] shadow-[0_12px_28px_-14px_rgba(52,72,58,0.45)]"
                    : "border-[#D8D2C7] bg-[#F6F3EC] text-[#282A27] hover:border-[#71816E]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span
                      className={`text-[11.5px] font-semibold tabular-nums ${
                        active ? "text-[#D4C1A5]" : "text-[#C77D5B]"
                      }`}
                    >
                      {group.num}
                    </span>
                    <span className="text-[16px] font-semibold tracking-[-0.015em]">
                      {group.title}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-medium tabular-nums rounded-full px-2.5 py-0.5 ${
                      active
                        ? "bg-[#F6F3EC]/14 text-[#F6F3EC]"
                        : "bg-[#EAE6DD] text-[#34483A]"
                    }`}
                  >
                    {metricValue}
                  </span>
                </div>

                <p
                  className={`mt-2.5 text-[13.5px] leading-[1.58] ${
                    active ? "text-[#F6F3EC]/85" : "text-[#5B5A53]"
                  }`}
                >
                  {group.summary}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
