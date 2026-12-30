import type { Metadata } from "next";
import { ArticlePage } from "@/components/site/ArticlePage";
import { FAQ_PAGE } from "@/content/pages";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers to common questions about playing games, multiplayer rooms, ratings, and more on Dangerryous Game Arcade.",
};

export default function FaqPage() {
  return (
    <ArticlePage
      eyebrow={FAQ_PAGE.eyebrow}
      eyebrowClass="text-neon-purple"
      title={FAQ_PAGE.title}
      intro={FAQ_PAGE.intro}
    >
      {FAQ_PAGE.items.map((item) => (
        <section key={item.question}>
          <h2 className="font-display text-lg font-bold leading-snug text-white sm:text-xl">
            {item.question}
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-tsecondary">{item.answer}</p>
        </section>
      ))}
    </ArticlePage>
  );
}
