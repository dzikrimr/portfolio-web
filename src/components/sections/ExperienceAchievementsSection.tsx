"use client";

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import type { Achievement, Experience } from '@/db/schema';

const MedalRack3D = dynamic(
  () => import('@/components/three/MedalRack3D').then((m) => m.MedalRack3D),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[390px] sm:h-[420px] flex items-center justify-center text-[14px] text-[var(--ink-muted)]">
        Loading 3D medals...
      </div>
    ),
  }
);

const REEL_SPRING = {
  type: 'spring' as const,
  stiffness: 230,
  damping: 28,
  mass: 0.9,
};

const DRAWER_TRANSITION = {
  type: 'spring' as const,
  stiffness: 300,
  damping: 32,
  mass: 0.9,
};

function getCircularOffset(index: number, active: number, total: number): number {
  if (total <= 1) return 0;
  let diff = index - active;
  const half = total / 2;
  if (diff > half) diff -= total;
  if (diff < -half) diff += total;
  return diff;
}

interface ExperienceAchievementsSectionProps {
  experiences: Experience[];
  achievements: Achievement[];
}

function formatAchievementDate(dateStr: string): string {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(parsed);
}

export const ExperienceAchievementsSection = ({
  experiences,
  achievements,
}: ExperienceAchievementsSectionProps) => {
  // Option C: Continuous 3D Casino Slot Reel state for Experience
  const [activeExpIdx, setActiveExpIdx] = useState<number>(0);
  const [expEntered, setExpEntered] = useState<boolean>(false);
  const expColRef = useRef<HTMLDivElement>(null);

  // Medal Option 3: Hovered medal preview caption + scroll entrance jolt trigger + near-viewport lazy WebGL mount
  const [hoveredAchIdx, setHoveredAchIdx] = useState<number>(0);
  const [medalsEntered, setMedalsEntered] = useState<boolean>(false);
  const [medalsNearViewport, setMedalsNearViewport] = useState<boolean>(false);
  const achievementsColRef = useRef<HTMLDivElement>(null);

  // Drawers
  const [selectedExpIndex, setSelectedExpIndex] = useState<number | null>(null);
  const [selectedAchIndex, setSelectedAchIndex] = useState<number | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const expDragControls = useDragControls();
  const achDragControls = useDragControls();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = expColRef.current;
    if (!el || expEntered) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setExpEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [expEntered]);

  useEffect(() => {
    if (medalsNearViewport) return;

    // Pre-warm WebGL medals right after the 1.9s intro card flip finishes (0ms wait on scroll, zero intro lag!)
    const warmTimer = setTimeout(() => {
      if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback(
          () => setMedalsNearViewport(true),
          { timeout: 600 }
        );
      } else {
        setMedalsNearViewport(true);
      }
    }, 2100);

    const el = achievementsColRef.current;
    const nearObserver = el
      ? new IntersectionObserver(
          (entries) => {
            if (entries[0]?.isIntersecting) {
              setMedalsNearViewport(true);
              nearObserver?.disconnect();
            }
          },
          { rootMargin: '1600px 0px' }
        )
      : null;

    if (el && nearObserver) nearObserver.observe(el);

    return () => {
      clearTimeout(warmTimer);
      nearObserver?.disconnect();
    };
  }, [medalsNearViewport]);

  useEffect(() => {
    const el = achievementsColRef.current;
    if (!el || medalsEntered) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setMedalsEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [medalsEntered]);

  const cycleExperience = (nextIdx: number) => {
    setActiveExpIdx(nextIdx);
  };

  // Lock body scroll & Escape/arrow keys when either drawer is open
  useEffect(() => {
    if (selectedExpIndex === null && selectedAchIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedExpIndex(null);
        setSelectedAchIndex(null);
      } else if (selectedExpIndex !== null && experiences.length > 1) {
        if (e.key === 'ArrowRight') {
          const next = (selectedExpIndex + 1) % experiences.length;
          setSelectedExpIndex(next);
          cycleExperience(next);
        } else if (e.key === 'ArrowLeft') {
          const prev = (selectedExpIndex - 1 + experiences.length) % experiences.length;
          setSelectedExpIndex(prev);
          cycleExperience(prev);
        }
      } else if (selectedAchIndex !== null && achievements.length > 1) {
        if (e.key === 'ArrowRight') {
          setSelectedAchIndex((prev) => ((prev ?? 0) + 1) % achievements.length);
        } else if (e.key === 'ArrowLeft') {
          setSelectedAchIndex(
            (prev) => ((prev ?? 0) - 1 + achievements.length) % achievements.length
          );
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedExpIndex, selectedAchIndex, experiences.length, achievements.length]);

  const previewAch = achievements[hoveredAchIdx] ?? achievements[0] ?? null;

  const selectedExp =
    selectedExpIndex !== null ? experiences[selectedExpIndex] ?? null : null;
  const selectedAch =
    selectedAchIndex !== null ? achievements[selectedAchIndex] ?? null : null;

  return (
    <>
      <section
        id="experience"
        className="py-20 sm:py-28 px-5 sm:px-8 lg:px-14 overflow-hidden"
      >
        <div className="max-w-[1360px] mx-auto">
          <h2
            data-aos="fade-up"
            className="font-display text-[36px] sm:text-[48px] lg:text-[56px] leading-[1.1] text-[var(--ink-primary)] mb-12 sm:mb-14"
          >
            Experience and achievements
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-12 items-start">
            {/* LEFT COLUMN: Option C — Smooth Continuous 3D Casino Reel */}
            <div
              ref={expColRef}
              className={`lg:col-span-6 relative h-[480px] flex items-center justify-center overflow-visible select-none transition-[z-index] ${
                selectedExpIndex !== null ? 'z-[75]' : 'z-10'
              }`}
              style={{ perspective: '1100px' }}
            >
              {experiences.map((exp, idx) => {
                const offset = getCircularOffset(idx, activeExpIdx, experiences.length);
                const absOffset = Math.abs(offset);
                const isCenter = offset === 0;
                const isNeighbor = absOffset === 1;
                const isVisible = absOffset <= 1;
                const isExpDrawerOpen = selectedExpIndex !== null;
                const isSpotlitExp = selectedExpIndex === idx;

                const baseY =
                  offset === 0
                    ? 0
                    : offset === -1
                      ? -188
                      : offset === 1
                        ? 188
                        : offset < -1
                          ? -310
                          : 310;
                const targetY = expEntered ? baseY : baseY + 48;

                const targetScale = isSpotlitExp
                  ? 1.02
                  : isCenter
                    ? 1
                    : isNeighbor
                      ? 0.91
                      : 0.82;
                const targetRotateX = isCenter ? 0 : offset < 0 ? 18 : -18;
                const targetOpacity = !expEntered
                  ? 0
                  : isExpDrawerOpen
                    ? isSpotlitExp
                      ? 1
                      : isNeighbor
                        ? 0.22
                        : 0
                    : isCenter
                      ? 1
                      : isNeighbor
                        ? 0.62
                        : 0;

                return (
                  <motion.div
                    key={exp.id}
                    initial={false}
                    animate={{
                      y: targetY,
                      scale: targetScale,
                      rotateX: targetRotateX,
                      opacity: targetOpacity,
                      filter:
                        isExpDrawerOpen && !isSpotlitExp ? 'blur(5px)' : 'blur(0px)',
                    }}
                    transition={REEL_SPRING}
                    style={{
                      zIndex: isCenter ? 30 : isNeighbor ? 20 : 5,
                      pointerEvents: isVisible ? 'auto' : 'none',
                      transformStyle: 'preserve-3d',
                      willChange: 'transform, opacity',
                    }}
                    onClick={() => {
                      if (isCenter) {
                        setSelectedExpIndex(idx);
                      } else {
                        cycleExperience(idx);
                      }
                    }}
                    role="button"
                    tabIndex={isVisible ? 0 : -1}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (isCenter) setSelectedExpIndex(idx);
                        else cycleExperience(idx);
                      }
                    }}
                    className={`absolute inset-x-0 group rounded-[34px] border transition-colors duration-300 cursor-pointer ${
                      isCenter
                        ? 'p-6 sm:p-8 bg-[var(--surface-card)] border-[var(--border-strong)] shadow-[0_18px_42px_-12px_rgba(0,0,0,0.12)]'
                        : 'px-6 sm:px-7 py-5 bg-[var(--surface-elevated)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <h3
                          className={`font-display leading-[1.15] truncate transition-all duration-300 ${
                            isCenter
                              ? 'text-[26px] sm:text-[31px] text-[var(--ink-primary)]'
                              : 'text-[21px] sm:text-[23px] text-[var(--ink-secondary)]'
                          }`}
                        >
                          {exp.title}
                        </h3>
                        <p className="mt-1 text-[14px] sm:text-[15px] text-[var(--ink-secondary)] truncate">
                          {exp.company} · {exp.location} · {exp.year}
                        </p>
                      </div>

                      {!isCenter && (
                        <span className="text-[13px] text-[var(--ink-muted)] shrink-0 pt-1">
                          {offset < 0 ? 'Previous' : 'Next'}
                        </span>
                      )}
                    </div>

                    {isCenter && (
                      <>
                        <p className="mt-3.5 text-[15px] leading-[1.6] text-[var(--ink-secondary)] line-clamp-2">
                          {exp.description}
                        </p>

                        <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
                          <span className="text-[14px] text-[var(--ink-muted)] group-hover:text-[var(--ink-primary)] transition-colors">
                            Click to open role details and photos
                          </span>
                          <div className="w-10 h-10 rounded-full shrink-0 bg-[var(--surface-inverted)] text-[var(--ink-inverted)] flex items-center justify-center group-hover:scale-105 transition-transform">
                            <ArrowUpRight className="w-4 h-4" />
                          </div>
                        </div>
                      </>
                    )}
                  </motion.div>
                );
              })}
            </div>

            {/* RIGHT COLUMN: Real 3D React Three Fiber Medals with Gradient-Fade V-Ribbons */}
            <div
              id="achievements"
              ref={achievementsColRef}
              className="lg:col-span-6 relative flex flex-col justify-between min-h-[456px]"
            >
              {achievements.length > 0 && (
                <>
                  {/* Base 3D Medal Rack (lazy-mounted when near viewport so WebGL never blocks intro card flip!) */}
                  <div data-aos="fade-up" data-aos-delay="140" className="relative z-10 min-h-[390px] sm:min-h-[420px]">
                    {medalsNearViewport && (
                      <MedalRack3D
                        achievements={achievements}
                        hideIndex={selectedAchIndex}
                        entranceTrigger={medalsEntered}
                        onHover={(idx) => setHoveredAchIdx(idx)}
                        onSelect={(idx) => setSelectedAchIndex(idx)}
                      />
                    )}
                  </div>

                  {/* Pre-warmed Spotlight 3D Medal Layer (never use visibility:hidden so WebGL canvas always stays sized & ready) */}
                  {medalsNearViewport && (
                    <div
                      className={`absolute top-0 inset-x-0 z-[75] pointer-events-none [&_*]:!pointer-events-none transition-opacity duration-150 ${
                        selectedAchIndex !== null ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      <MedalRack3D
                        achievements={achievements}
                        onlyIndex={selectedAchIndex ?? -1}
                        active={selectedAchIndex !== null}
                        onHover={(idx) => setHoveredAchIdx(idx)}
                        onSelect={(idx) => setSelectedAchIndex(idx)}
                      />
                    </div>
                  )}

                  {/* Interactive Hover/Selected Caption Pill */}
                  {previewAch && (
                    <div
                      className={`mt-2 flex justify-center relative ${
                        selectedAchIndex !== null ? 'z-[75]' : 'z-10'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedAchIndex(hoveredAchIdx)}
                        className="max-w-full px-5 py-2.5 rounded-full bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[14px] text-[var(--ink-primary)] inline-flex items-center gap-2.5 shadow-sm transition-colors cursor-pointer"
                      >
                        <span className="font-medium truncate">{previewAch.title}</span>
                        <span className="text-[var(--ink-muted)] shrink-0">·</span>
                        <span className="text-[var(--ink-secondary)] shrink-0 inline-flex items-center gap-1">
                          <span>Open story</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CONTEXTUAL BLUR SCRIM (sits at z-70 so the active spotlighted Experience card or 3D Medal at z-75 stays crystal sharp!) */}
      <AnimatePresence>
        {(selectedExp !== null || selectedAch !== null) && (
          <motion.div
            key="drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => {
              setSelectedExpIndex(null);
              setSelectedAchIndex(null);
            }}
            className="fixed inset-0 z-[70] bg-black/35 backdrop-blur-md"
          />
        )}
      </AnimatePresence>

      {/* EXPERIENCE DETAIL — Draggable Bottom Sheet on mobile, Floating Right-Side Drawer on desktop */}
      <AnimatePresence>
        {selectedExp && selectedExpIndex !== null && (
          <motion.aside
            key="exp-drawer"
            initial={isMobile ? { y: '100%', x: 0, opacity: 1 } : { x: '110%', y: 0, opacity: 0.7 }}
            animate={{ x: 0, y: 0, opacity: 1 }}
            exit={isMobile ? { y: '100%', x: 0, opacity: 1 } : { x: '110%', y: 0, opacity: 0.7 }}
            transition={DRAWER_TRANSITION}
            drag={isMobile ? 'y' : false}
            dragControls={expDragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (isMobile && (info.offset.y > 100 || info.velocity.y > 480)) {
                setSelectedExpIndex(null);
              }
            }}
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="fixed inset-x-0 bottom-0 sm:inset-x-auto sm:top-6 sm:right-6 sm:bottom-6 z-[85] w-full sm:w-[540px] max-h-[86dvh] sm:max-h-none flex flex-col overflow-hidden rounded-t-[32px] rounded-b-none sm:rounded-[34px] bg-[var(--surface-card)] text-[var(--ink-primary)] border-t sm:border border-[var(--border-subtle)] shadow-[0_32px_90px_rgba(0,0,0,0.4)]"
          >
            {/* Mobile Top Drag Handle */}
            <div
              onPointerDown={(e) => isMobile && expDragControls.start(e)}
              className="sm:hidden shrink-0 pt-3 pb-2 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing select-none"
            >
              <span className="w-11 h-1.5 rounded-full bg-[var(--ink-muted)]/35" />
            </div>

            <div
              data-lenis-prevent
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-6 pt-2 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-[30px] sm:text-[34px] leading-[1.15]">
                    {selectedExp.title}
                  </h3>
                  <p className="mt-1.5 text-[15px] text-[var(--ink-secondary)]">
                    {selectedExp.company} · {selectedExp.location} · {selectedExp.year}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedExpIndex(null)}
                  aria-label="Close experience drawer"
                  className="w-10 h-10 rounded-full shrink-0 bg-[var(--surface-elevated)] hover:bg-[var(--surface-inverted)] hover:text-[var(--ink-inverted)] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {selectedExp.image && (
                <div className="aspect-[16/10] w-full rounded-[24px] overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
                  <img
                    src={selectedExp.image}
                    alt={selectedExp.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <p className="text-[16px] leading-[1.7] text-[var(--ink-secondary)]">
                {selectedExp.description}
              </p>

              {selectedExp.output && selectedExp.output.length > 0 && (
                <ul className="flex flex-col gap-2.5 pt-1">
                  {selectedExp.output.map((line, i) => (
                    <li
                      key={i}
                      className="text-[15px] leading-[1.6] text-[var(--ink-primary)] flex items-start gap-3"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--ink-primary)] mt-2.5 shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              )}

              {selectedExp.skills && selectedExp.skills.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {selectedExp.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-3.5 py-1.5 rounded-full text-[13px] bg-[var(--surface-elevated)] text-[var(--ink-primary)] border border-[var(--border-subtle)]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {experiences.length > 1 && (
              <div className="pt-5 border-t border-[var(--border-subtle)] flex items-center justify-between">
                <span className="text-[14px] text-[var(--ink-muted)]">
                  {selectedExpIndex + 1} of {experiences.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const prev =
                        (selectedExpIndex - 1 + experiences.length) % experiences.length;
                      setSelectedExpIndex(prev);
                      cycleExperience(prev);
                    }}
                    className="h-10 px-4 rounded-full bg-[var(--surface-elevated)] hover:bg-[var(--surface-subtle)] text-[14px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = (selectedExpIndex + 1) % experiences.length;
                      setSelectedExpIndex(next);
                      cycleExperience(next);
                    }}
                    className="h-10 px-4 rounded-full bg-[var(--surface-inverted)] text-[var(--ink-inverted)] text-[14px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ACHIEVEMENT DETAIL — Draggable Bottom Sheet on mobile, Floating Left-Side Drawer on desktop */}
      <AnimatePresence>
        {selectedAch && selectedAchIndex !== null && (
          <motion.aside
            key="ach-drawer"
            initial={isMobile ? { y: '100%', x: 0, opacity: 1 } : { x: '-110%', y: 0, opacity: 0.7 }}
            animate={{ x: 0, y: 0, opacity: 1 }}
            exit={isMobile ? { y: '100%', x: 0, opacity: 1 } : { x: '-110%', y: 0, opacity: 0.7 }}
            transition={DRAWER_TRANSITION}
            drag={isMobile ? 'y' : false}
            dragControls={achDragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (isMobile && (info.offset.y > 100 || info.velocity.y > 480)) {
                setSelectedAchIndex(null);
              }
            }}
            data-lenis-prevent
            onClick={(e) => e.stopPropagation()}
            className="fixed inset-x-0 bottom-0 sm:inset-x-auto sm:top-6 sm:left-6 sm:bottom-6 z-[85] w-full sm:w-[540px] max-h-[86dvh] sm:max-h-none flex flex-col overflow-hidden rounded-t-[32px] rounded-b-none sm:rounded-[34px] bg-[var(--surface-card)] text-[var(--ink-primary)] border-t sm:border border-[var(--border-subtle)] shadow-[0_32px_90px_rgba(0,0,0,0.4)]"
          >
            {/* Mobile Top Drag Handle */}
            <div
              onPointerDown={(e) => isMobile && achDragControls.start(e)}
              className="sm:hidden shrink-0 pt-3 pb-2 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing select-none"
            >
              <span className="w-11 h-1.5 rounded-full bg-[var(--ink-muted)]/35" />
            </div>

            <div
              data-lenis-prevent
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-6 pt-2 sm:p-8 flex flex-col justify-between gap-6"
            >
              <div className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-[30px] sm:text-[34px] leading-[1.15]">
                    {selectedAch.title}
                  </h3>
                  <p className="mt-1.5 text-[15px] text-[var(--ink-secondary)]">
                    {selectedAch.event} · {formatAchievementDate(selectedAch.date)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedAchIndex(null)}
                  aria-label="Close achievement drawer"
                  className="w-10 h-10 rounded-full shrink-0 bg-[var(--surface-elevated)] hover:bg-[var(--surface-inverted)] hover:text-[var(--ink-inverted)] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {selectedAch.image && (
                <div className="aspect-[16/10] w-full rounded-[24px] overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
                  <img
                    src={selectedAch.image}
                    alt={selectedAch.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="inline-flex self-start px-4 py-1.5 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[14px] font-medium">
                {selectedAch.rank}
              </div>

              <p className="text-[16px] leading-[1.7] text-[var(--ink-secondary)]">
                {selectedAch.description}
              </p>
            </div>

            {achievements.length > 1 && (
              <div className="pt-5 border-t border-[var(--border-subtle)] flex items-center justify-between">
                <span className="text-[14px] text-[var(--ink-muted)]">
                  {selectedAchIndex + 1} of {achievements.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const prev =
                        (selectedAchIndex - 1 + achievements.length) % achievements.length;
                      setSelectedAchIndex(prev);
                      setHoveredAchIdx(prev);
                    }}
                    className="h-10 px-4 rounded-full bg-[var(--surface-elevated)] hover:bg-[var(--surface-subtle)] text-[14px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = (selectedAchIndex + 1) % achievements.length;
                      setSelectedAchIndex(next);
                      setHoveredAchIdx(next);
                    }}
                    className="h-10 px-4 rounded-full bg-[var(--surface-inverted)] text-[var(--ink-inverted)] text-[14px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};
