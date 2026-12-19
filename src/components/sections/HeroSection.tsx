"use client";

import { useEffect, useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import portrait1 from '@/assets/portrait.png';
import portrait2 from '@/assets/portrait2.png';
import portrait3 from '@/assets/portrait3.png';
import type { SiteSettings } from '@/db/schema';

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  settings: SiteSettings;
}

export const HeroSection = ({ settings }: HeroSectionProps) => {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const leftCardRef = useRef<HTMLDivElement>(null);
  const centerCardRef = useRef<HTMLDivElement>(null);
  const rightCardRef = useRef<HTMLDivElement>(null);

  const mainPortrait = settings.portraitImage || portrait1.src;
  const fullName = `${settings.firstName} ${settings.lastName}`.trim() || 'Dzikri Murtadlo';
  const hasCv = Boolean(settings.cvDownloadUrl && settings.cvDownloadUrl !== '#');

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        textRef.current?.children || [],
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.1,
          ease: 'power3.out',
          delay: 0.15,
        }
      );

      // Scroll-driven fanned portrait card deck spread (GSAP ScrollTrigger)
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 1,
        },
      });

      tl.to(
        leftCardRef.current,
        { x: -64, y: 18, rotation: -17, ease: 'none' },
        0
      )
        .to(
          rightCardRef.current,
          { x: 64, y: 18, rotation: 17, ease: 'none' },
          0
        )
        .to(
          centerCardRef.current,
          { y: -22, scale: 1.03, ease: 'none' },
          0
        );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative min-h-[92vh] pt-32 sm:pt-36 pb-20 sm:pb-28 px-5 sm:px-8 lg:px-14 flex items-center overflow-hidden"
    >
      <div className="max-w-[1360px] mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-10 items-center">
        {/* Left Editorial Column */}
        <div ref={textRef} className="lg:col-span-7 flex flex-col items-start">
          <h1 className="font-display text-[48px] sm:text-[64px] lg:text-[78px] leading-[1.05] tracking-[-0.03em] text-[var(--ink-primary)]">
            {fullName}
          </h1>

          <p className="mt-6 text-[17px] sm:text-[19px] leading-[1.65] text-[var(--ink-secondary)] max-w-[560px]">
            {settings.heroDescription ||
              'Software engineer crafting reliable backend architectures, applied AI products, and mobile applications.'}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => scrollTo('projects')}
              className="h-[52px] px-7 rounded-full bg-[var(--surface-inverted)] text-[var(--ink-inverted)] text-[15px] font-medium inline-flex items-center gap-2 hover:opacity-88 transition-opacity cursor-pointer"
            >
              <span>Explore projects</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => scrollTo('contact')}
              className="h-[52px] px-7 rounded-full bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-strong)] text-[15px] font-medium hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
            >
              Say hello
            </button>

            {hasCv && (
              <a
                href={settings.cvDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-[52px] px-6 rounded-full text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] text-[15px] inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Resume</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>

        {/* Right Tilted 3-Card Fanned Portrait Deck */}
        <div
          ref={stackRef}
          className="lg:col-span-5 relative flex items-center justify-center min-h-[380px] sm:min-h-[460px]"
        >
          {/* Left Back Card (-8 deg) */}
          <div
            ref={leftCardRef}
            className="absolute w-[210px] h-[290px] sm:w-[250px] sm:h-[350px] rounded-[34px] overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)] shadow-xl -translate-x-10 translate-y-3 -rotate-8"
          >
            <img
              src={portrait2.src}
              alt={`${fullName} side view`}
              className="w-full h-full object-cover grayscale contrast-105 opacity-75"
            />
          </div>

          {/* Right Back Card (+8 deg) */}
          <div
            ref={rightCardRef}
            className="absolute w-[210px] h-[290px] sm:w-[250px] sm:h-[350px] rounded-[34px] overflow-hidden bg-[var(--surface-subtle)] border border-[var(--border-subtle)] shadow-xl translate-x-10 translate-y-3 rotate-8"
          >
            <img
              src={portrait3.src}
              alt={`${fullName} alternate view`}
              className="w-full h-full object-cover grayscale contrast-105 opacity-75"
            />
          </div>

          {/* Center Main Portrait Card */}
          <div
            ref={centerCardRef}
            data-hero-portrait-card
            className="relative z-10 w-[235px] h-[320px] sm:w-[285px] sm:h-[385px] rounded-[36px] overflow-hidden bg-[#141417] border border-[var(--border-strong)] shadow-[0_28px_70px_rgba(0,0,0,0.22)]"
          >
            <img
              src={mainPortrait}
              alt={fullName}
              className="w-full h-full object-cover grayscale contrast-110"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
