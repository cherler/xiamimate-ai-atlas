"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { sitePath, stripBasePath } from "@/site.config.mjs";

function Album() {
  const album = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const frame = album.current;
    if (!frame) return;
    let observer: ResizeObserver | undefined;

    function fit() {
      const doc = frame?.contentDocument;
      if (!frame || !doc?.body || !doc.documentElement.classList.contains("in-site")) return;
      // Use the outer viewport to size the cards. The frame itself follows the
      // content, including the much taller collection on phones.
      doc.documentElement.style.setProperty("--screen-unit", window.innerHeight / 100 + "px");
      const height = Math.ceil(doc.body.getBoundingClientRect().height);
      if (height > 0 && frame.style.height !== height + "px") frame.style.height = height + "px";
    }
    function connect() {
      observer?.disconnect();
      const body = frame?.contentDocument?.body;
      if (!body) return;
      observer = new ResizeObserver(fit);
      observer.observe(body);
      fit();
    }
    frame.addEventListener("load", connect);
    window.addEventListener("resize", fit);
    connect();
    return () => {
      observer?.disconnect();
      frame.removeEventListener("load", connect);
      window.removeEventListener("resize", fit);
    };
  }, []);

  return (
    <section id="model-giants" aria-labelledby="giant-album-title" tabIndex={-1}>
      <h1 className="sr-only" id="giant-album-title">模型巨像</h1>
      <iframe ref={album} title="模型巨像互动卡册" className="home-album"
        src={sitePath("/model-giants.html?view=home")} />
      <noscript>
        <style>{".home-album{display:none}"}</style>
        <a className="block bg-[#142129] p-5 text-center text-white" href={sitePath("/model-giants.html")}>
          <img className="mx-auto mb-3 w-48" src={sitePath("/model-giants/cards/deepseek-front.jpg")} alt="DeepSeek V4.1 Flash 巨鲸卡面" />
          打开模型巨像卡册
        </a>
      </noscript>
    </section>
  );
}

export default function SiteContent({ navigation, children }: { navigation: ReactNode; children: ReactNode }) {
  const path = stripBasePath(usePathname() ?? "/");
  if (path !== "/") return <>{navigation}{children}</>;
  return (
    <main data-page="home">
      <Album />
      <section id="atlas-library" aria-labelledby="atlas-library-title" tabIndex={-1}>
        <header className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 pt-8 pb-4">
          <h2 id="atlas-library-title" className="text-[28px] font-bold tracking-tight sm:text-[36px]">资料 Atlas</h2>
          <a className="py-2 text-[13px] text-muted hover:underline" href="#model-giants">回到卡册 ↑</a>
        </header>
        {navigation}
        {children}
      </section>
    </main>
  );
}
