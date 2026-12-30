import type { CSSProperties } from "react";

type ShapeProps = {
  className: string;
  rotate?: number;
  duration?: number;
  delay?: number;
  children: React.ReactNode;
};

function Shape({ className, rotate = 0, duration = 7, delay = 0, children }: ShapeProps) {
  const style = {
    "--shape-rot": `${rotate}deg`,
    "--shape-dur": `${duration}s`,
    "--shape-delay": `${delay}s`,
  } as CSSProperties;
  return (
    <div className={`shape-float absolute ${className}`} style={style}>
      {children}
    </div>
  );
}

/** Ornamen confetti geometris retro di sisi kiri & kanan Hero (dekoratif). */
export function HeroShapes() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden select-none lg:block">
      {/* ---- Kiri ---- */}
      <Shape className="left-[3.5%] top-[19%]" rotate={-10} duration={7.5}>
        <svg width="62" height="40" viewBox="0 0 62 40" fill="none">
          <polyline
            points="3,22 14,9 24,26 37,8 47,21 59,7"
            stroke="#FFC700"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Shape>

      <Shape className="left-[8%] top-[47%] hidden xl:block" rotate={10} duration={8.5} delay={0.8}>
        <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
          <rect x="8.5" y="8.5" width="17" height="17" rx="2.5" transform="rotate(45 17 17)" stroke="#9D4EDD" strokeWidth="4" />
        </svg>
      </Shape>

      <Shape className="left-[12%] top-[33%]" rotate={-6} duration={9} delay={0.3}>
        <svg width="38" height="34" viewBox="0 0 38 34" fill="none">
          <polygon points="19,4 34,30 4,30" stroke="#EC1C7A" strokeWidth="4" strokeLinejoin="round" />
        </svg>
      </Shape>

      <Shape className="left-[4%] bottom-[17%] hidden xl:block" rotate={14} duration={8} delay={1.4}>
        <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
          <path d="M25 7 A 12 12 0 1 0 25 27" stroke="#FFC700" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </Shape>

      <Shape className="left-[15%] bottom-[24%]" rotate={0} duration={6} delay={0.6}>
        <span className="block h-2.5 w-2.5 rounded-full bg-neon-pink" />
      </Shape>

      <Shape className="left-[5.5%] top-[68%]" rotate={0} duration={6.5} delay={1.1}>
        <span className="block h-3 w-3 rounded-full bg-neon-cyan" />
      </Shape>

      <Shape className="left-[19%] top-[13%]" rotate={0} duration={5.5} delay={0.2}>
        <span className="block h-2 w-2 rounded-full bg-neon-lime" />
      </Shape>

      {/* ---- Kanan ---- */}
      <Shape className="right-[7%] top-[15%]" rotate={0} duration={8} delay={0.4}>
        <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
          <circle cx="15" cy="15" r="10" stroke="#22D3EE" strokeWidth="4" />
        </svg>
      </Shape>

      <Shape className="right-[12%] top-[31%]" rotate={16} duration={9} delay={0.9}>
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <rect x="5" y="5" width="18" height="18" rx="2.5" stroke="#3B82F6" strokeWidth="4" />
        </svg>
      </Shape>

      <Shape className="right-[5.5%] top-[46%]" rotate={-8} duration={7.5} delay={0.2}>
        <svg width="34" height="32" viewBox="0 0 34 32" fill="none">
          <polygon points="17,3 31,28 3,28" stroke="#EC1C7A" strokeWidth="4" strokeLinejoin="round" />
        </svg>
      </Shape>

      <Shape className="right-[16%] top-[61%] hidden xl:block" rotate={0} duration={6} delay={1.3}>
        <span className="block h-3 w-3 rounded-full bg-neon-lime" />
      </Shape>

      <Shape className="right-[8.5%] top-[22%] hidden xl:block" rotate={0} duration={5.5} delay={0.7}>
        <span className="block h-2.5 w-2.5 rounded-full bg-neon-yellow" />
      </Shape>

      <Shape className="right-[4.5%] bottom-[14%]" rotate={0} duration={8.5} delay={0.5}>
        <svg width="64" height="42" viewBox="0 0 64 42" fill="none">
          <polyline
            points="4,34 16,34 16,22 30,22 30,32 44,32 44,12 57,12 57,4 64,4"
            stroke="#22D3EE"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Shape>

      <Shape className="right-[20%] bottom-[27%] hidden xl:block" rotate={0} duration={6.5} delay={1.6}>
        <span className="block h-2.5 w-2.5 rounded-full bg-[#9D4EDD]" />
      </Shape>

      <Shape className="right-[19%] top-[12%]" rotate={8} duration={7} delay={1.2}>
        <svg width="20" height="20" viewBox="0 0 26 26" fill="none">
          <path d="M13 3v20M3 13h20" stroke="#EC1C7A" strokeWidth="5" strokeLinecap="round" />
        </svg>
      </Shape>
    </div>
  );
}
