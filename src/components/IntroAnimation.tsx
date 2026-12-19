"use client";

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import portraitFallback from '@/assets/portrait.png';
import { BrandLogo } from '@/components/BrandLogo';

interface IntroAnimationProps {
  portraitUrl?: string;
  fullName?: string;
  onComplete?: () => void;
}

export const IntroAnimation = ({
  portraitUrl,
  fullName = 'Dzikri Murtadlo',
  onComplete,
}: IntroAnimationProps) => {
  const [visible, setVisible] = useState(true);
  const overlayRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const cardWrapRef = useRef<HTMLDivElement>(null);
  const cardInnerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setVisible(false);
      onComplete?.();
      return;
    }

    window.scrollTo(0, 0);
    document.body.style.overflow = 'hidden';

    let ctx: gsap.Context | null = null;
    const rafId = requestAnimationFrame(() => {
      const cardEl = cardWrapRef.current;
      const innerEl = cardInnerRef.current;
      const bgEl = bgRef.current;
      if (!cardEl || !innerEl || !bgEl) return;

      // Measure the exact live pixel rect of the Hero center portrait card
      const heroTarget = document.querySelector<HTMLElement>('[data-hero-portrait-card]');
      const cardRect = cardEl.getBoundingClientRect();
      const targetRect = heroTarget?.getBoundingClientRect();

      let dx = 0;
      let dy = 0;
      let scaleX = 1;
      let scaleY = 1;

      if (targetRect && cardRect.width > 0 && cardRect.height > 0) {
        dx =
          targetRect.left +
          targetRect.width / 2 -
          (cardRect.left + cardRect.width / 2);
        dy =
          targetRect.top +
          targetRect.height / 2 -
          (cardRect.top + cardRect.height / 2);
        scaleX = targetRect.width / cardRect.width;
        scaleY = targetRect.height / cardRect.height;
      }

      ctx = gsap.context(() => {
        const tl = gsap.timeline({
          onComplete: () => {
            document.body.style.overflow = '';
            setVisible(false);
            onComplete?.();
          },
        });

        tl.fromTo(
          cardEl,
          { scale: 0.88, opacity: 0, y: 20 },
          { scale: 1, opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }
        )
          .to(innerEl, {
            rotateY: 180,
            duration: 0.68,
            ease: 'power3.inOut',
          })
          .to(
            cardEl,
            {
              x: dx,
              y: dy,
              scaleX,
              scaleY,
              duration: 0.65,
              ease: 'power3.inOut',
            },
            '-=0.18'
          )
          .to(
            bgEl,
            {
              opacity: 0,
              duration: 0.48,
              ease: 'power2.out',
            },
            '-=0.38'
          )
          .to(
            overlayRef.current,
            {
              opacity: 0,
              duration: 0.22,
              ease: 'power1.out',
            },
            '-=0.05'
          );
      }, overlayRef);
    });

    return () => {
      cancelAnimationFrame(rafId);
      document.body.style.overflow = '';
      ctx?.revert();
    };
  }, [onComplete]);

  if (!visible) return null;

  const imgSrc = portraitUrl || portraitFallback.src;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none"
      aria-hidden="true"
    >
      {/* Separate backdrop so the hero behind reveals while the card settles into exact position */}
      <div
        ref={bgRef}
        className="absolute inset-0 bg-[var(--surface-canvas)]"
      />

      <div
        ref={cardWrapRef}
        className="relative z-10 w-[235px] h-[320px] sm:w-[285px] sm:h-[385px]"
        style={{ perspective: '1200px' }}
      >
        <div
          ref={cardInnerRef}
          className="relative w-full h-full"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Front: Minimal Monochrome Brand Card with dspace Ring Logo */}
          <div
            className="absolute inset-0 rounded-[36px] bg-[#0A0A0B] border border-white/10 shadow-2xl flex flex-col items-center justify-center gap-5 px-6 text-center text-white"
            style={{ backfaceVisibility: 'hidden' }}
          >
            <BrandLogo className="w-20 h-20" surfaceColor="#0A0A0B" />
            <span className="font-display text-xl tracking-tight text-white">
              {fullName}
            </span>
          </div>

          {/* Back: Portrait Reveal matching Hero card proportions */}
          <div
            className="absolute inset-0 rounded-[36px] overflow-hidden bg-[#141417] border border-[var(--border-strong)] shadow-[0_28px_70px_rgba(0,0,0,0.22)]"
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
          >
            <img
              src={imgSrc}
              alt={fullName}
              className="w-full h-full object-cover grayscale contrast-110"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
