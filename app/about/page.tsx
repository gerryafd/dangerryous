import type { Metadata } from "next";
import { ArticlePage } from "@/components/site/ArticlePage";
import { ABOUT_PAGE } from "@/content/pages";

export const metadata: Metadata = {
  title: "About",
  description:
    "Dangerryous Game Arcade is a hand-picked collection of bite-sized browser games for phone, tablet, and desktop.",
};

export default function AboutPage() {
  return (
    <ArticlePage
      eyebrow={ABOUT_PAGE.eyebrow}
      eyebrowClass="text-neon-cyan"
      title={ABOUT_PAGE.title}
      intro={ABOUT_PAGE.intro}
    >
      {ABOUT_PAGE.sections.map((section) => (
        <section key={section.heading}>
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
            {section.heading}
          </h2>
          {section.paragraphs.map((paragraph, index) => (
            <p key={index} className="mt-3 text-[15px] leading-relaxed text-tsecondary">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </ArticlePage>
  );
}
