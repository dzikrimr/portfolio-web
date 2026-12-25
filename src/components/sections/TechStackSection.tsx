"use client";

import type { TechStack } from '@/db/schema';
import { sanitizeSvg } from '@/lib/sanitize-svg';

interface TechStackSectionProps {
  technologies: TechStack[];
}

export const TechStackSection = ({ technologies }: TechStackSectionProps) => {
  if (technologies.length === 0) return null;

  const repeats = technologies.length < 10 ? 3 : 2;
  const halfTrack = Array.from({ length: repeats }, (_, r) =>
    technologies.map((tech) => ({ ...tech, _key: `${r}-${tech.id}` }))
  ).flat();

  return (
    <section id="stack" className="py-20 sm:py-28 overflow-hidden">
      <div
        data-aos="fade-up"
        className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-14 mb-10 sm:mb-12"
      >
        <h2 className="font-display text-[36px] sm:text-[48px] lg:text-[56px] leading-[1.1] text-[var(--ink-primary)]">
          Tech stack
        </h2>
      </div>

      {/* Full-bleed edge-to-edge background band */}
      <div
        data-aos="fade-up"
        data-aos-delay="100"
        className="w-full bg-[#0A0A0B] dark:bg-[#141418] border-y border-white/10 py-9 sm:py-12 select-none"
      >
        <div className="marquee-track w-full overflow-hidden">
          <div className="flex w-max animate-marquee-left" style={{ animationDuration: '42s' }}>
            <div className="flex items-center gap-5 pr-5 shrink-0">
              {halfTrack.map((tech) => (
                <TechPill key={`a-${tech._key}`} tech={tech} />
              ))}
            </div>
            <div className="flex items-center gap-5 pr-5 shrink-0" aria-hidden="true">
              {halfTrack.map((tech) => (
                <TechPill key={`b-${tech._key}`} tech={tech} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const TechPill = ({ tech }: { tech: TechStack }) => (
  <div className="shrink-0 inline-flex items-center gap-4 px-8 sm:px-9 py-4 sm:py-5 rounded-full bg-[#F4F4F0] text-[#0A0A0B] border border-white/20 shadow-[0_8px_24px_rgba(0,0,0,0.22)] hover:bg-white transition-colors duration-200">
    <span
      className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-[#0A0A0B] [&_svg]:w-7 [&_svg]:h-7 sm:[&_svg]:w-8 sm:[&_svg]:h-8"
      dangerouslySetInnerHTML={{ __html: sanitizeSvg(tech.logoSvg) }}
    />
    <span className="text-[18px] sm:text-[21px] font-medium tracking-tight whitespace-nowrap">
      {tech.name}
    </span>
  </div>
);
