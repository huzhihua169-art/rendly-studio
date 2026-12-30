"use client";

import React, { useEffect, useRef, useState } from "react";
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

const FEATURES = [
  {
    id: "rail",
    num: "01",
    label: "Rail",
    caption: "Slim aluminum uprights sit flush and micro-level on any wall.",
    pieces: ["pillar", "cap", "foot"],
  },
  {
    id: "lock",
    num: "02",
    label: "Lock",
    caption: "Finger-turn lock prevents shelves from tilting or lifting under load.",
    pieces: ["bracket", "camlock"],
  },
  {
    id: "shelf",
    num: "03",
    label: "Shelf",
    caption: "Swap wood shelves and cream pegboards on the same rail anytime.",
    pieces: ["shelf", "pegclip"],
  },
  {
    id: "cable",
    num: "04",
    label: "Cable",
    caption: "Hidden pass-through drops lamp and charger cords behind the wall line.",
    pieces: ["grommet"],
  },
] as const;

const COMMITMENTS = [
  "All rails & mounting hardware included",
  "Designed for standard walls",
  "$0 Free First-Batch Reservation",
] as const;

export function EditorialCraftsmanship() {
  const [finish, setFinish] = useState<FinishMode>("birch-silver");
  const [apart, setApart] = useState(false);
  const [activeId, setActiveId] = useState<string>("rail");
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const ctrlRef = useRef<{
    setApart: (on: boolean) => void;
    selectFeature: (id: string | null) => void;
  } | null>(null);

  useEffect(() => {
    const stageEl = stageRef.current;
    const svgEl = svgRef.current;
    if (!stageEl || !svgEl) return;

    const D = LADDER_JOINT_PHYSICS;
    const SPRING = D.spring;
    const STAGGER = D.stagger;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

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
    let rafId = 0;
    let lastTs = 0;
    let visible = false;

    const applyHighlight = (id: string | null) => {
      const feat = FEATURES.find((f) => f.id === id);
      const set = feat ? new Set<string>(feat.pieces) : null;
      for (const node of nodes) {
        if (set && set.has(node.piece)) node.el.setAttribute("data-on", "");
        else node.el.removeAttribute("data-on");
      }
      if (set) stageEl.setAttribute("data-focus", "");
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

    const tick = (now: number) => {
      const dt = lastTs ? Math.min((now - lastTs) / 1000, 1 / 30) : 1 / 60;
      lastTs = now;
      clock += dt;
      let moving = false;
      for (const id of pieceIds) {
        if (steerSpring(states[id], dt, still.matches)) moving = true;
      }
      place();
      rafId = visible && moving ? window.requestAnimationFrame(tick) : 0;
    };

    const setApartInternal = (on: boolean) => {
      if (isApart === on) return;
      isApart = on;
      const goal = on ? 1 : 0;
      let idx = 0;
      for (const id of on ? STAGGER : [...STAGGER].reverse()) {
        const st = states[id];
        if (!st) continue;
        st.pending = {
          value: goal,
          at: clock + (still.matches ? 0 : idx++ * SPRING.stagger),
        };
      }
      setApart(on);
      run();
    };

    const io = new IntersectionObserver(
      (entries) => {
        const nowVis = entries[entries.length - 1]?.isIntersecting ?? false;
        visible = nowVis;
        if (nowVis) {
          setApartInternal(true);
          run();
        }
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(stageEl);

    applyHighlight("rail");
    place();

    ctrlRef.current = {
      setApart: (on) => {
        setApartInternal(on);
        if (!on) {
          applyHighlight(null);
          setActiveId("");
        }
      },
      selectFeature: (id) => {
        if (id) {
          setApartInternal(true);
          applyHighlight(id);
          setActiveId(id);
        } else {
          applyHighlight(null);
          setActiveId("");
        }
      },
    };

    return () => {
      ctrlRef.current = null;
      window.cancelAnimationFrame(rafId);
      io.disconnect();
    };
  }, []);

  const current = FEATURES.find((f) => f.id === activeId) ?? FEATURES[0];

  return (
    <section
      className="rn-iso-scope w-full bg-[#FFFFFF] py-24 md:py-36 px-5 md:px-10 lg:px-14"
      data-finish={finish}
    >
      <div className="mx-auto max-w-[1280px]">
        {/* Quiet Apple-style centered intro */}
        <div className="mx-auto max-w-[700px] text-center">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#6E6A63]">
            Quiet Craftsmanship
          </p>
          <h2
            className="mt-4 font-medium tracking-[-0.035em] leading-[1.04] text-[#181A18]"
            style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.6rem)" }}
          >
            Engineered to disappear.
          </h2>
        </div>

        {/* Open borderless interactive joint canvas */}
        <div className="mt-12 md:mt-16 mx-auto max-w-[760px]">
          <div
            ref={stageRef}
            onClick={() => ctrlRef.current?.setApart(!apart)}
            className="rn-stage cursor-pointer select-none"
            aria-label="Interactive modular rail and shelf joint anatomy"
          >
            <svg
              ref={svgRef}
              xmlns="http://www.w3.org/2000/svg"
              className="iso-svg rn-front"
              viewBox={LADDER_JOINT_VIEWBOX}
              role="img"
              aria-label="Exploded view of the Rendly aluminum rail and locking shelf joint"
              dangerouslySetInnerHTML={{ __html: LADDER_JOINT_INNER_SVG }}
            />
          </div>

          {/* Minimal hairline text controls — zero heavy borders or cards */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-6 border-t border-[#181A18]/12 pt-6">
            <div className="flex flex-wrap items-center gap-6" role="tablist">
              {FEATURES.map((feat) => {
                const isOn = activeId === feat.id;
                return (
                  <button
                    key={feat.id}
                    type="button"
                    role="tab"
                    aria-selected={isOn}
                    data-craft-tab={feat.id}
                    onClick={() => ctrlRef.current?.selectFeature(feat.id)}
                    className={`cursor-pointer pb-1 text-[13px] font-medium tracking-[0.01em] border-b transition-colors tabular-nums ${
                      isOn
                        ? "border-[#2F3E30] text-[#2F3E30]"
                        : "border-transparent text-[#6E6A63] hover:text-[#181A18]"
                    }`}
                  >
                    {feat.num} {feat.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                aria-label="Silver and birch finish"
                onClick={() => setFinish("birch-silver")}
                className={`cursor-pointer w-5 h-5 rounded-full bg-[#D4C1A5] ring-1 ring-black/20 transition-transform ${
                  finish === "birch-silver" ? "ring-2 ring-offset-2 ring-[#181A18] scale-105" : ""
                }`}
              />
              <button
                type="button"
                aria-label="Walnut and matte black finish"
                onClick={() => setFinish("walnut-black")}
                className={`cursor-pointer w-5 h-5 rounded-full bg-[#7A4F32] ring-1 ring-black/20 transition-transform ${
                  finish === "walnut-black" ? "ring-2 ring-offset-2 ring-[#181A18] scale-105" : ""
                }`}
              />
              <button
                type="button"
                onClick={() => ctrlRef.current?.setApart(!apart)}
                className="cursor-pointer text-[12px] font-medium text-[#6E6A63] hover:text-[#181A18] underline underline-offset-4 decoration-[#181A18]/25 whitespace-nowrap"
              >
                {apart ? "Assemble" : "Explode"}
              </button>
            </div>
          </div>

          <p className="mt-4 text-[15px] leading-[1.6] text-[#6E6A63]">
            {current.caption}
          </p>
        </div>

        {/* 3 understated hairline commitments */}
        <div className="mt-20 md:mt-24 pt-9 border-t border-[#181A18]/[0.08] grid grid-cols-1 gap-4 sm:grid-cols-3 text-center sm:text-left">
          {COMMITMENTS.map((line) => (
            <p
              key={line}
              className="inline-flex items-center justify-center sm:justify-start gap-2 text-[11.5px] font-medium uppercase tracking-[0.16em] text-[#2F3E30]"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#4A5D4B] shrink-0" aria-hidden="true" />
              {line}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
