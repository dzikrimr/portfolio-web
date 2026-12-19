"use client";

import { useEffect, useRef } from 'react';
import * as LucideIcons from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { AboutSkill } from '@/db/schema';

gsap.registerPlugin(ScrollTrigger);

const resolveIcon = (iconName: string): LucideIcon => {
  const icon = (LucideIcons as unknown as Record<string, LucideIcon>)[iconName];
  return icon ?? LucideIcons.Layers;
};

interface AboutSectionProps {
  skills: AboutSkill[];
}

export const AboutSection = ({ skills }: AboutSectionProps) => {
  const sectionRef = useRef<HTMLElement>(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || skills.length === 0) return;

    const ctx = gsap.context(() => {
      cardsRef.current.forEach((card, i) => {
        if (!card) return;
        gsap.fromTo(
          card,
          { x: i % 2 === 0 ? -42 : 42, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 86%',
              toggleActions: 'play none none reverse',
            },
          }
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [skills]);

  if (skills.length === 0) return null;

  return (
    <section
      id="expertise"
      ref={sectionRef}
      className="py-20 sm:py-28 px-5 sm:px-8 lg:px-14 overflow-hidden"
    >
      <div className="max-w-[1360px] mx-auto">
        <h2
          data-aos="fade-up"
          className="font-display text-[36px] sm:text-[48px] lg:text-[56px] leading-[1.1] text-[var(--ink-primary)] mb-12 sm:mb-14"
        >
          Areas of expertise
        </h2>

        <div className="flex flex-col gap-5">
          {skills.map((skill, index) => {
            const Icon = resolveIcon(skill.iconName);
            const isInverted = index % 2 === 1;

            return (
              <div
                key={skill.id}
                ref={(el) => {
                  cardsRef.current[index] = el;
                }}
                className={`rounded-[34px] sm:rounded-full px-7 sm:px-11 py-7 sm:py-8 flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-9 border transition-transform duration-300 hover:-translate-y-0.5 ${
                  isInverted
                    ? 'bg-[var(--surface-inverted)] text-[var(--ink-inverted)] border-transparent shadow-[0_20px_50px_rgba(0,0,0,0.16)]'
                    : 'bg-[var(--surface-card)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                }`}
              >
                <div
                  className={`w-14 h-14 rounded-full shrink-0 flex items-center justify-center ${
                    isInverted
                      ? 'bg-[var(--surface-canvas)] text-[var(--ink-primary)]'
                      : 'bg-[var(--surface-elevated)] text-[var(--ink-primary)]'
                  }`}
                >
                  <Icon className="w-6 h-6" />
                </div>

                <div className="flex-1 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 lg:gap-10">
                  <h3 className="font-display text-[26px] sm:text-[30px] leading-tight shrink-0">
                    {skill.label}
                  </h3>
                  <p
                    className={`text-[15px] sm:text-[16px] leading-[1.6] max-w-[620px] ${
                      isInverted
                        ? 'text-[var(--ink-inverted-muted)]'
                        : 'text-[var(--ink-secondary)]'
                    }`}
                  >
                    {skill.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
