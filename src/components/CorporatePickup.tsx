"use client";

import { useEffect, useRef } from "react";
import styles from "./CorporatePickup.module.css";
import articleStyles from "../app/news/article.module.css";
import * as news from "../app/news/listing";
import { physicalAiCards } from "../app/news/physical-ai";
import { zh } from "@/lib/i18n/zh";

const internshipCard = physicalAiCards.match(/<a class="article-card" href="\/news\/china-japan-internship">[\s\S]*?<\/a>/)?.[0];
const listing = internshipCard
  ? news.listing.replace(/<a class="article-card" href="\/news\/china-professionals">[\s\S]*?<\/a>/, internshipCard)
  : news.listing;

/**
 * zh: news articles exist only in Japanese. Each card keeps its Japanese title, is marked lang="ja",
 * and carries a "日文" tag. When listing.ts gains a `listingZh` export, it is shown as-is instead.
 */
function zhListing() {
  // Looked up by name so the build does not require the export to exist yet.
  const translated: unknown = Reflect.get(news, ["listing", "Zh"].join(""));
  if (typeof translated === "string" && translated) return translated;
  return listing.replace(/<a class="article-card" href="([^"]+)">/g, (_m, href: string) =>
    `<a class="article-card" href="${href}" lang="ja" hreflang="ja">` +
    `<span class="${styles.langTag}" lang="zh-Hans">${zh.pickup.langTag}</span>`,
  );
}

const pickupImages: Record<string, string> = {
  "/images/news/starship-flight5.jpg": "/images/news/starship-flight5-pickup.webp",
  "/images/news/china-japan-internship.png": "/images/news/china-japan-internship-pickup.webp",
  "/images/news/ai-neural-profile.png": "/images/news/ai-neural-profile-pickup.webp",
};

function deferImages(cards: string) {
  // Use the smaller thumbnails only in the homepage news cards.
  return cards.replace(/<img\b[^>]*\ssrc="[^"]+"[^>]*>/g, image => {
    const thumbnail = image.replace(/(\ssrc=")([^"]+)"/, (_, attribute, src) => (
      `${attribute}${pickupImages[src] ?? src}"`
    ));
    const deferred = thumbnail.replace(/\ssrc="/, ' hidden data-pickup-src="');
    const fallback = thumbnail.replace(/<img\b/, '<img loading="lazy"');
    return `${deferred}<noscript>${fallback}</noscript>`;
  });
}

const deferredListings = { ja: deferImages(listing), zh: deferImages(zhListing()) };

export default function CorporatePickup({ locale = "ja" }: { locale?: "ja" | "zh" }) {
  const cards = useRef<HTMLDivElement>(null);
  const chinese = locale === "zh";

  useEffect(() => {
    const row = cards.current?.querySelector(".articles");
    if (!row) return;

    let observer: IntersectionObserver | undefined;
    const loadImages = () => {
      observer?.disconnect();
      row.querySelectorAll<HTMLImageElement>("img[data-pickup-src]").forEach(image => {
        image.src = image.dataset.pickupSrc!;
        image.hidden = false;
        delete image.dataset.pickupSrc;
      });
    };
    const watchDistance = () => {
      if (!("IntersectionObserver" in window)) {
        loadImages();
        return;
      }

      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) loadImages();
      }, { rootMargin: "120px 0px" });
      observer.observe(row);
    };

    if (window.scrollY > 0 || window.location.hash === "#news") watchDistance();
    else window.addEventListener("scroll", watchDistance, { capture: true, once: true, passive: true });
    row.addEventListener("focusin", loadImages, { once: true });
    return () => {
      window.removeEventListener("scroll", watchDistance, true);
      row.removeEventListener("focusin", loadImages);
      observer?.disconnect();
    };
  }, [locale]);

  return <section id="news" className={`om-wrap ${styles.pickup}`} aria-labelledby="pickup-heading">
    <h2 id="pickup-heading" className={styles.heading}>{chinese ? zh.pickup.heading : "PICK UP NEWS"}</h2>
    <div ref={cards} className={`${articleStyles.article} ${styles.cards}${chinese ? ` ${styles.zhCards}` : ""}`} dangerouslySetInnerHTML={{ __html: deferredListings[locale] }} />
  </section>;
}
