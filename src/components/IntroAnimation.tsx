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
  const imgRef = useRef<HTMLImageElement>(null);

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

    let cancelled = false;
    let ctx: gsap.Context | null = null;
    let raf1 = 0;
    let raf2 = 0;

    const startTimeline = () => {
      if (cancelled) return;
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
          defaults: { force3D: true },
          onComplete: () => {
            document.body.style.overflow = '';
            setVisible(false);
            onComplete?.();
          },
        });

        tl.fromTo(
          cardEl,
          { scale: 0.9, opacity: 0, y: 18 },
          { scale: 1, opacity: 1, y: 0, duration: 0.48, ease: 'power3.out' }
        )
          .to(innerEl, {
            rotateY: 180,
            duration: 0.66,
            ease: 'power2.inOut',
          })
          .to(
            cardEl,
            {
              x: dx,
              y: dy,
              scaleX,
              scaleY,
              duration: 0.62,
              ease: 'power3.inOut',
            },
            '-=0.14'
          )
          .to(
            bgEl,
            {
              opacity: 0,
              duration: 0.44,
              ease: 'power2.out',
            },
            '-=0.36'
          )
          .to(
            overlayRef.current,
            {
              opacity: 0,
              duration: 0.2,
              ease: 'power1.out',
            },
            '-=0.04'
          );
      }, overlayRef);
    };

    // Pre-decode portrait image (capped at 160ms) + wait 2 frames so hydration & layout settle before flipping
    const imgEl = imgRef.current;
    const decodePromise =
      imgEl && typeof imgEl.decode === 'function'
        ? Promise.race([
            imgEl.decode().catch(() => undefined),
            new Promise<void>((r) => setTimeout(r, 160)),
          ])
        : Promise.resolve();

    decodePromise.then(() => {
      if (cancelled) return;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(startTimeline);
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      document.body.style.overflow = '';
      ctx?.revert();
    };
  }, [onComplete]);

  if (!visible) return null;

  const imgSrc = portraitUrl || portraitFallback.src;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none will-change-[opacity]"
      aria-hidden="true"
    >
      {/* Separate backdrop so the hero behind reveals while the card settles into exact position */}
      <div
        ref={bgRef}
        className="absolute inset-0 bg-[var(--surface-canvas)] will-change-[opacity]"
      />

      <div
        ref={cardWrapRef}
        className="relative z-10 w-[235px] h-[320px] sm:w-[285px] sm:h-[385px] will-change-transform"
        style={{ perspective: '1200px', opacity: 0 }}
      >
        <div
          ref={cardInnerRef}
          className="relative w-full h-full will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Front: Minimal Monochrome Brand Card with dspace Ring Logo */}
          <div
            className="absolute inset-0 rounded-[36px] bg-[#0A0A0B] border border-white/10 shadow-xl flex flex-col items-center justify-center gap-5 px-6 text-center text-white"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'translateZ(1px)',
            }}
          >
            <BrandLogo className="w-20 h-20" surfaceColor="#0A0A0B" />
            <span className="font-display text-xl tracking-tight text-white">
              {fullName}
            </span>
          </div>

          {/* Back: Portrait Reveal matching Hero card proportions */}
          <div
            className="absolute inset-0 rounded-[36px] overflow-hidden bg-[#141417] border border-[var(--border-strong)] shadow-xl"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg) translateZ(1px)',
            }}
          >
            <img
              ref={imgRef}
              src={imgSrc}
              alt={fullName}
              decoding="sync"
              fetchPriority="high"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
