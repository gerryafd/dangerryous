// ============================================================
// Konten halaman statis: /about, /faq, /privacy
// ------------------------------------------------------------
// Edit teks di file ini untuk mengganti isi ketiga halaman tersebut.
// Tidak perlu menyentuh komponen/halaman kalau hanya mengubah tulisan.
// ============================================================

export type ContentSection = {
  heading: string;
  paragraphs: string[];
};

export type FaqItem = {
  question: string;
  answer: string;
};

export const ABOUT_PAGE: {
  eyebrow: string;
  title: string;
  intro: string;
  sections: ContentSection[];
} = {
  eyebrow: "About",
  title: "A tiny arcade with big retro energy.",
  intro:
    "Dangerryous Game Arcade is a hand-picked collection of bite-sized browser games — made for quick breaks, friendly challenges, and the simple joy of beating your own high score.",
  sections: [
    {
      heading: "Play anything, anywhere",
      paragraphs: [
        "Every game runs right in your browser on your phone, tablet, or computer — no downloads, no installs, no accounts. Pick a game, hit PLAY NOW, and you're in.",
      ],
    },
    {
      heading: "Solo runs and online showdowns",
      paragraphs: [
        "Some games are built for a quiet solo session. Others — like Dr. Puzzle Duo — connect you with a friend in real time, so you can team up or face off from anywhere.",
      ],
    },
    {
      heading: "Always growing",
      paragraphs: [
        "New games are added regularly. Keep an eye out for the NEW! badge and the What's New shelf on the home page to see what just landed.",
      ],
    },
    {
      heading: "Made with care",
      paragraphs: [
        "Dangerryous Game Arcade is an independent project. If a game won't load or you have an idea for the next addition, check the FAQ first — most answers live there.",
      ],
    },
  ],
};

export const FAQ_PAGE: {
  eyebrow: string;
  title: string;
  intro: string;
  items: FaqItem[];
} = {
  eyebrow: "FAQ",
  title: "Frequently Asked Questions",
  intro: "Everything you might want to know before you hit PLAY NOW.",
  items: [
    {
      question: "Do I need an account to play?",
      answer:
        "No. Every game on Dangerryous Game Arcade is free to play without signing up or logging in.",
    },
    {
      question: "How does Multiplayer Online work?",
      answer:
        "Games with the Multiplayer Online badge connect players directly through the browser (peer-to-peer). One player creates a room and shares the room code; the other enters the code to join. Both players need an internet connection.",
    },
    {
      question: "Why does a game ask for fullscreen?",
      answer:
        "Some games look and control better in fullscreen. Tap the Fullscreen button in the player bar at the top of the game page — you can exit anytime with Esc or the same button.",
    },
    {
      question: "How are “played” counts calculated?",
      answer:
        "Each time a game page is opened, the counter goes up by one. It's a simple popularity gauge, not a ranking of skill.",
    },
    {
      question: "How are ratings decided?",
      answer:
        "Ratings are curated by the arcade team based on playtesting and community feedback. Games without a rating yet are shown as Unrated.",
    },
    {
      question: "A game isn't loading. What should I do?",
      answer:
        "First check your internet connection and refresh the page. If it's a multiplayer game, make sure both players are online. If it still won't load, the game may be temporarily unavailable — try again later.",
    },
    {
      question: "Can I suggest a game?",
      answer:
        "Absolutely. The arcade is curated by Dangerryous; reach out through the channel where you found the arcade with your idea and it may show up in a future update.",
    },
  ],
};

export const PRIVACY_PAGE: {
  eyebrow: string;
  title: string;
  updated: string;
  intro: string;
  sections: ContentSection[];
} = {
  eyebrow: "Privacy",
  title: "Privacy Policy",
  updated: "Last updated: December 2026",
  intro:
    "The short version: Dangerryous Game Arcade is built to be played, not to collect your data.",
  sections: [
    {
      heading: "The short version",
      paragraphs: [
        "Dangerryous Game Arcade is a simple arcade. We don't ask you to create an account, and we don't collect names, email addresses, or phone numbers from players.",
      ],
    },
    {
      heading: "What is stored",
      paragraphs: [
        "When you open a game page, the arcade increments an aggregate play counter stored in Supabase (our database provider). That's it — no personal profile is attached to it.",
      ],
    },
    {
      heading: "Cookies & local storage",
      paragraphs: [
        "The public arcade does not use advertising or tracking cookies. Games run in a sandboxed frame and may use your browser's local storage (for example to remember a high score or sound preference) on their own storage origin.",
      ],
    },
    {
      heading: "Third-party services",
      paragraphs: [
        "Game data, game files, and thumbnails are hosted with Supabase. The site itself is served through Cloudflare Pages. Multiplayer games may connect directly to third-party peer-to-peer infrastructure (such as PeerJS) to link players.",
      ],
    },
    {
      heading: "Children's privacy",
      paragraphs: [
        "We do not knowingly collect personal information from anyone, including children.",
      ],
    },
    {
      heading: "Admin area",
      paragraphs: [
        "The hidden admin area (/admin) is used only by the arcade owner and is protected by Supabase Authentication. It is not linked from the public site and is not indexed by search engines.",
      ],
    },
    {
      heading: "Changes & contact",
      paragraphs: [
        "This policy may be updated as the arcade grows; any changes will be reflected on this page. Questions about privacy? Reach out to the arcade owner through the channel where you found Dangerryous Game Arcade.",
      ],
    },
  ],
};
