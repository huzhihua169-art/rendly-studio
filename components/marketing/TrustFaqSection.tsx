"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { getCopy } from "@/lib/i18n";
import { formatWeight } from "@/lib/units";
import { useLocaleStore } from "@/store/useLocaleStore";

export function TrustFaqSection() {
  const locale = useLocaleStore((s) => s.locale);
  const unit = useLocaleStore((s) => s.unit);
  const t = getCopy(locale).faq;
  const [openId, setOpenId] = useState<string>("walls");

  const shelfLoad = formatWeight(20, unit);
  const doubleLoad = formatWeight(40, unit);

  const loadAnswer =
    locale === "zh"
      ? `单块木质层板日常建议承重约 ${shelfLoad}（两组宽幅层板合计可轻松承载约 ${doubleLoad}），足够稳妥摆放蓝牙音箱、黑胶唱片、显示器支架、主机与精装书籍。使用重型石膏板锚栓或木龙骨安装时表现更稳。`
      : `Each shelf is designed to comfortably hold up to ${shelfLoad} of everyday desk gear (${doubleLoad} across a two-shelf bay) — plenty for studio monitors, vinyl stacks, lamps, and hardcover books. Mounting directly into wood studs or brick maximizes long-term capacity.`;

  return (
    <section
      id="faq"
      className="mx-auto max-w-[1240px] px-5 py-20 md:px-10 md:py-28 border-t border-[#D8D2C7]/80"
    >
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-3">
          <div className="inline-flex items-center gap-2 text-[11.5px] font-medium tracking-[0.1em] uppercase text-[#77766F]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34483A]" aria-hidden="true" />
            <span>{t.eyebrow}</span>
          </div>
          <h2 className="text-[30px] md:text-[38px] font-semibold leading-[1.12] tracking-[-0.025em] text-[#282A27]">
            {t.title}
          </h2>
          <p className="text-[15px] leading-[1.6] text-[#5B5A53] max-w-[420px]">
            {t.subtitle}
          </p>

          <div className="pt-4 grid grid-cols-2 gap-3 max-w-[360px]">
            <div className="rounded-2xl border border-[#D8D2C7] bg-[#F6F3EC] p-4">
              <div className="text-[22px] font-semibold text-[#34483A] tabular-nums leading-none">
                {shelfLoad}
              </div>
              <div className="mt-1.5 text-[11.5px] text-[#77766F]">
                {locale === "zh" ? "单层日常承重预期" : "Est. per-shelf load"}
              </div>
            </div>
            <div className="rounded-2xl border border-[#D8D2C7] bg-[#F6F3EC] p-4">
              <div className="text-[22px] font-semibold text-[#34483A] leading-none">
                $0
              </div>
              <div className="mt-1.5 text-[11.5px] text-[#77766F]">
                {locale === "zh" ? "免费预留首批名额" : "Free batch reservation"}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          {t.items.map((item) => {
            const isOpen = openId === item.id;
            const answer =
              "aKey" in item && item.aKey === "load"
                ? loadAnswer
                : "a" in item
                  ? item.a
                  : "";
            return (
              <div
                key={item.id}
                className="rounded-[20px] border border-[#D8D2C7] bg-[#F6F3EC] overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  data-faq-toggle={item.id}
                  onClick={() => setOpenId(isOpen ? "" : item.id)}
                  className="cursor-pointer w-full px-6 py-5 flex items-center justify-between gap-4 text-left"
                >
                  <div>
                    <div className="text-[11px] font-medium tracking-[0.08em] uppercase text-[#71816E]">
                      {item.tag}
                    </div>
                    <div className="mt-1 text-[16px] md:text-[17px] font-semibold tracking-[-0.015em] text-[#282A27]">
                      {item.q}
                    </div>
                  </div>
                  <span
                    className={`w-8 h-8 shrink-0 rounded-full bg-[#EAE6DD] flex items-center justify-center text-[#34483A] transition-transform duration-200 apple-ease ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </span>
                </button>
                {isOpen && (
                  <div className="px-6 pb-6 pt-1 text-[14.5px] leading-[1.65] text-[#5B5A53] border-t border-[#D8D2C7]/55">
                    {answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
