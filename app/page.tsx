import { sitePath } from "@/site.config.mjs";
import type { Metadata } from "next";
import Link from "next/link";
import { atlas, domainModels, tracksOf } from "@/lib/atlas";
import { BRAND } from "@/lib/brand";
import Share from "@/components/Share";

const title = "模型巨像 · " + BRAND.short;
const description = "翻看不同公司、不同版本的 AI 模型巨像卡牌。资料 Atlas 收录各方向的能力、模型与官方来源。";
const cover = sitePath("/model-giants/cover.jpg");

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: {
    title, description, url: sitePath("/"), siteName: BRAND.full, locale: "zh_CN", type: "website",
    images: [{ url: cover, width: 1200, height: 675, alt: "DeepSeek、Kimi 与 Gemini 的巨像卡牌" }],
  },
  twitter: { card: "summary_large_image", title, description, images: [cover] },
};

export default function AtlasDirectory() {
  return (
    <div className="max-w-[1000px] mx-auto px-6 pt-7 pb-12">
      <header className="flex items-end justify-between gap-4 border-b border-rule pb-3">
        <h3 className="text-[21px] font-bold">按方向浏览</h3>
        <Share og={cover} title={title} imageCaption="1200×675，模型巨像卡册封面" />
      </header>

      <div className="mt-6 grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
        {atlas.domains.map((d) => {
          const ms = domainModels(d.id);
          const core = ms.filter((m) => (m.tier ?? "core") === "core").length;
          const cells = atlas.support.filter((s) => ms.some((m) => m.id === s.m));
          const yes = cells.filter((s) => s.state === "yes").length;
          return (
            <Link key={d.id} data-domain-card href={`/${d.id}`}
              className="border border-rule rounded-xl bg-card px-4 py-3 hover:border-yes hover:bg-yes/5 flex flex-col gap-1">
              <span className="flex items-baseline gap-2">
                <span className="text-[19px] leading-tight font-bold">{d.name}</span>
                {d.state !== "live" && (
                  <span className="text-[10.5px] px-1 py-px bg-unknown/20 text-unknown">建设中</span>
                )}
              </span>
              <span className="text-[12px] leading-snug text-muted line-clamp-1">
                {tracksOf(d).map((t) => t.zh).join(" · ")}
              </span>
              <span className="text-[11.5px] text-muted tabular-nums">
                产品线 {ms.length} · 进表 {core} · 已核 {yes} 格
              </span>
            </Link>
          );
        })}
      </div>

      <p className="mt-8 text-[12.5px] text-muted leading-relaxed">
        <b className="text-ink">「已核」只数带官方原文的那些。</b>
        ⬜ 不是缺口，是一条事实：我们查了、公开渠道没说。各卷 ⬜ 密度不同，
        密的那卷是我们还没读完文档 —— 方向页里写着。
        <Link href="/method" className="underline ml-1 hover:text-ink">口径 →</Link>
      </p>

      {atlas.topics.length > 0 && (
        <section className="mt-9">
          <h2 className="text-[13px] tracking-[0.14em] text-muted font-bold mb-2.5">
            专项研究
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {atlas.topics.map((t) => (
              <Link key={t.id} href={`/topic/${t.id}`}
                className="border border-rule rounded-xl px-4 py-3 bg-card hover:border-yes block">
                <b className="text-[15px]">{t.zh}</b>
                <span className="block text-[12.5px] text-muted mt-1 leading-relaxed">
                  {/*
                    * ⚠️ 这一行**跟着专项页的骨架走**。原来写「横跨 N 项决定 · N/N 篇已建」——
                    * 那是「九道工序 + 五篇」那一版的结构，2026-08-17 专项页早就不是那个形状了，
                    * 而这行字还在首页上照写不误。**卡片描述是最容易被忘掉的过期点**：
                    * 它离改动的地方很远，改结构时不会顺手看到它。
                    */}
                  {t.projects.length} 个开源项目逐个拆解：架构、上手门槛、许可证附加条件
                  {" · "}{t.projects.reduce((n, p) => n + (p.tutorials?.length ?? 0), 0)} 条官方教程
                  {" · "}{(t.basics ?? []).reduce((n, b) => n + b.items.length, 0)} 条视频入门读物
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <nav className="mt-10 border-t-[.5px] border-rule pt-3 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-muted">
        {[
          ["/basics", "看不懂那些词？先看这里"],
          ["/changes", "最近有什么变化"],
          ["/caveats", "能力对了，未必用得上"],
          /* 专项那一百多张卡里最值钱的是「什么是假的」，但它散在各卡的「局限」里 ——
             这里给它一个入口，否则一个只想问「我该当心什么」的人凑不齐。 */
          ["/claims", "项目说的，和用的人撞到的"],
          ["/toolkit", "想查一件事，去哪个站"],
        ].map(([href, zh]) => (
          <Link key={href} href={href} className="hover:text-ink underline">{zh} →</Link>
        ))}
      </nav>
    </div>
  );
}
