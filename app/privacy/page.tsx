import type { Metadata } from "next";
import { ArticlePage } from "@/components/site/ArticlePage";
import { PRIVACY_PAGE } from "@/content/pages";

export const metadata: Metadata = {
  title: "Privacy",
  description:
    "Privacy policy for Dangerryous Game Arcade — what is (and isn't) stored when you play.",
};

export default function PrivacyPage() {
  return (
    <ArticlePage
      eyebrow={PRIVACY_PAGE.eyebrow}
      eyebrowClass="text-neon-lime"
      title={PRIVACY_PAGE.title}
      intro={PRIVACY_PAGE.intro}
    >
      <p className="!mt-0 text-xs font-semibold uppercase tracking-[0.14em] text-tmuted">
        {PRIVACY_PAGE.updated}
      </p>
      {PRIVACY_PAGE.sections.map((section) => (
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
