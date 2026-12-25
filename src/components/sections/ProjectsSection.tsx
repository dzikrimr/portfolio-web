"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Globe,
  Layers,
  Smartphone,
  Terminal,
  X,
} from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Project } from '@/db/schema';

gsap.registerPlugin(ScrollTrigger);

const SHEET_TRANSITION = {
  type: 'spring' as const,
  stiffness: 300,
  damping: 32,
  mass: 0.9,
};

interface ProjectsSectionProps {
  projects: Project[];
}

const ROW_CARD_WIDTHS = [
  ['lg:w-[860px]', 'lg:w-[760px]', 'lg:w-[820px]', 'lg:w-[740px]'],
  ['lg:w-[720px]', 'lg:w-[880px]', 'lg:w-[760px]', 'lg:w-[840px]'],
  ['lg:w-[920px]', 'lg:w-[740px]', 'lg:w-[840px]', 'lg:w-[780px]'],
];

function pickFallbackIcon(tags: string[]) {
  const joined = tags.join(' ').toLowerCase();
  if (joined.includes('ai') || joined.includes('llm') || joined.includes('ml') || joined.includes('python')) {
    return Cpu;
  }
  if (joined.includes('flutter') || joined.includes('android') || joined.includes('mobile') || joined.includes('kotlin')) {
    return Smartphone;
  }
  if (joined.includes('go') || joined.includes('node') || joined.includes('laravel') || joined.includes('api')) {
    return Terminal;
  }
  if (joined.includes('next') || joined.includes('react') || joined.includes('web')) {
    return Globe;
  }
  return Layers;
}

export const ProjectsSection = ({ projects }: ProjectsSectionProps) => {
  const sectionRef = useRef<HTMLElement>(null);
  const trackWrapRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [imageIdx, setImageIdx] = useState<number>(0);
  const [isMobile, setIsMobile] = useState<boolean>(false);
  const sheetDragControls = useDragControls();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Distribute all DB projects across 3 staggered horizontal rows
  const rows = useMemo(() => {
    const buckets: Project[][] = [[], [], []];
    projects.forEach((p, idx) => {
      buckets[idx % 3].push(p);
    });
    return buckets.filter((b) => b.length > 0);
  }, [projects]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || rows.length === 0) return;

    const ctx = gsap.context(() => {
      const wrap = trackWrapRef.current;
      const activeRows = rowRefs.current.filter((r): r is HTMLDivElement => Boolean(r));
      if (!wrap || activeRows.length === 0) return;

      const isSmall = window.innerWidth < 1024;
      const edgePad = isSmall ? 24 : 56;

      const getMaxScroll = () => {
        const viewportW = wrap.clientWidth;
        return Math.max(
          ...activeRows.map((row) => Math.max(0, row.scrollWidth - viewportW + edgePad)),
          0
        );
      };

      const maxScroll = getMaxScroll();
      if (maxScroll <= 24) return;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: isSmall ? 'top top+=8' : 'top top-=12',
          end: () => `+=${Math.max(getMaxScroll() * (isSmall ? 1.05 : 1.15), 550)}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
          anticipatePin: 1,
        },
      });

      activeRows.forEach((row) => {
        tl.to(
          row,
          {
            x: () => -Math.max(0, row.scrollWidth - wrap.clientWidth + edgePad),
            ease: 'none',
          },
          0
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [rows]);

  // Keyboard navigation when bottom sheet is open
  useEffect(() => {
    if (!selectedProject) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const imgs = selectedProject.images ?? [];
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedProject(null);
      } else if (e.key === 'ArrowRight' && imgs.length > 1) {
        setImageIdx((prev) => (prev + 1) % imgs.length);
      } else if (e.key === 'ArrowLeft' && imgs.length > 1) {
        setImageIdx((prev) => (prev - 1 + imgs.length) % imgs.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedProject]);

  const openProject = (project: Project) => {
    setSelectedProject(project);
    setImageIdx(0);
  };

  if (projects.length === 0) return null;

  return (
    <>
      <section
        id="projects"
        ref={sectionRef}
        className="pt-20 sm:pt-24 pb-12 sm:pb-16 overflow-hidden"
      >
        <div
          data-aos="fade-up"
          className="max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-14 mb-5 sm:mb-7 flex items-end justify-between gap-6"
        >
          <h2 className="font-display text-[32px] sm:text-[48px] lg:text-[52px] leading-[1.1] text-[var(--ink-primary)]">
            Selected projects
          </h2>
          <span className="hidden sm:inline-block text-[14px] text-[var(--ink-muted)] pb-2">
            Scroll to explore all {projects.length} works
          </span>
        </div>

        <div ref={trackWrapRef} className="w-full overflow-hidden">
          <div className="flex flex-col gap-3 sm:gap-4 pl-5 sm:pl-8 lg:pl-14">
            {rows.map((rowProjects, rowIndex) => (
              <div
                key={rowIndex}
                ref={(el) => {
                  rowRefs.current[rowIndex] = el;
                }}
                className="flex items-stretch gap-3.5 sm:gap-5 pr-5 sm:pr-8 lg:pr-14 will-change-transform"
              >
                {rowProjects.map((project, cardIdx) => {
                  const isDarkCard = (rowIndex + cardIdx) % 2 === 0;
                  const widthClass =
                    ROW_CARD_WIDTHS[rowIndex % ROW_CARD_WIDTHS.length][
                      cardIdx % ROW_CARD_WIDTHS[0].length
                    ];
                  const imgs = project.images ?? [];
                  const primaryImage = imgs.length > 0 ? imgs[0] : null;
                  const FallbackIcon = pickFallbackIcon(project.tags ?? []);

                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => openProject(project)}
                      className={`group text-left shrink-0 w-[82vw] max-w-[330px] sm:max-w-none sm:w-[580px] ${widthClass} min-h-[132px] sm:min-h-[204px] rounded-[26px] sm:rounded-[40px] p-4 sm:p-6 flex flex-row items-center justify-between gap-3.5 sm:gap-6 border transition-transform duration-300 hover:-translate-y-1 cursor-pointer ${
                        isDarkCard
                          ? 'bg-[var(--surface-inverted)] text-[var(--ink-inverted)] border-transparent shadow-[0_14px_36px_rgba(0,0,0,0.16)]'
                          : 'bg-[var(--surface-card)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                      }`}
                    >
                      {/* Text Side */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-2 sm:gap-3">
                        <div>
                          <h3 className="font-display text-[20px] sm:text-[30px] leading-[1.15] truncate">
                            {project.title}
                          </h3>
                          <p
                            className={`mt-1.5 sm:mt-2.5 text-[13px] sm:text-[15px] leading-[1.45] sm:leading-[1.55] line-clamp-2 ${
                              isDarkCard
                                ? 'text-[var(--ink-inverted-muted)]'
                                : 'text-[var(--ink-secondary)]'
                            }`}
                          >
                            {project.description}
                          </p>
                        </div>

                        {project.tags && project.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 sm:gap-2 pt-0.5 sm:pt-1">
                            {project.tags.slice(0, 2).map((tag) => (
                              <span
                                key={tag}
                                className={`px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-[13px] ${
                                  isDarkCard
                                    ? 'bg-white/10 dark:bg-black/10 text-[var(--ink-inverted)]'
                                    : 'bg-[var(--surface-elevated)] text-[var(--ink-secondary)]'
                                }`}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Preview or Adaptive No-Photo Capsule */}
                      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                        {primaryImage ? (
                          <div
                            className={`w-[88px] h-[88px] sm:w-[230px] lg:w-[265px] sm:h-[164px] rounded-[18px] sm:rounded-[24px] overflow-hidden shrink-0 border ${
                              isDarkCard
                                ? 'bg-[#18181D] border-white/10'
                                : 'bg-[var(--surface-elevated)] border-[var(--border-subtle)]'
                            }`}
                          >
                            <img
                              src={primaryImage}
                              alt={project.title}
                              loading="lazy"
                              className="w-full h-full object-cover grayscale-[30%] group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                            />
                          </div>
                        ) : (
                          <div
                            className={`w-[82px] h-[82px] sm:w-[148px] sm:h-[148px] rounded-[18px] sm:rounded-[26px] shrink-0 flex flex-col items-center justify-center gap-2 border ${
                              isDarkCard
                                ? 'bg-white/6 dark:bg-black/8 border-white/12 dark:border-black/10'
                                : 'bg-[var(--surface-elevated)] border-[var(--border-subtle)]'
                            }`}
                          >
                            <FallbackIcon className="w-6 h-6 sm:w-8 sm:h-8 opacity-80" />
                          </div>
                        )}

                        {/* Circular Action Arrow (shown on sm+ so mobile card stays balanced & never cramped) */}
                        <div
                          className={`hidden sm:flex w-12 h-12 rounded-full shrink-0 items-center justify-center transition-transform duration-300 group-hover:scale-105 ${
                            isDarkCard
                              ? 'bg-[var(--surface-canvas)] text-[var(--ink-primary)]'
                              : 'bg-[var(--surface-inverted)] text-[var(--ink-inverted)]'
                          }`}
                        >
                          <ArrowUpRight className="w-5 h-5" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Project Detail — Native Draggable Bottom Sheet on mobile, Floating Wide 2-Col Sheet on desktop */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            key="project-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:p-6 bg-black/50 backdrop-blur-md"
            onClick={() => setSelectedProject(null)}
          >
            <motion.div
              key="project-sheet"
              initial={{ y: '100%', opacity: isMobile ? 1 : 0.7 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: isMobile ? 1 : 0.7 }}
              transition={SHEET_TRANSITION}
              drag={isMobile ? 'y' : false}
              dragControls={sheetDragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.04, bottom: 0.6 }}
              onDragEnd={(_, info) => {
                if (isMobile && (info.offset.y > 100 || info.velocity.y > 480)) {
                  setSelectedProject(null);
                }
              }}
              data-lenis-prevent
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-[1120px] max-h-[86dvh] sm:max-h-[82vh] flex flex-col overflow-hidden rounded-t-[32px] rounded-b-none sm:rounded-[40px] bg-[var(--surface-card)] text-[var(--ink-primary)] border-t sm:border border-[var(--border-subtle)] shadow-[0_32px_90px_rgba(0,0,0,0.45)]"
            >
              {/* Mobile Top Drag Handle (grab anywhere on this bar to pull down & dismiss) */}
              <div
                onPointerDown={(e) => isMobile && sheetDragControls.start(e)}
                className="sm:hidden shrink-0 pt-3 pb-2 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing select-none"
              >
                <span className="w-11 h-1.5 rounded-full bg-[var(--ink-muted)]/35" />
              </div>

              {/* Top-Right Close Button */}
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
                className="absolute top-3.5 right-4 sm:top-7 sm:right-7 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--surface-elevated)] hover:bg-[var(--surface-inverted)] hover:text-[var(--ink-inverted)] text-[var(--ink-primary)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div
                data-lenis-prevent
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pb-7 pt-2 sm:p-10"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
                {/* Left Column: Multi-Photo Gallery */}
                <div className="lg:col-span-7 flex flex-col gap-4">
                  {selectedProject.images && selectedProject.images.length > 0 ? (
                    <>
                      <div className="relative aspect-[16/10] w-full rounded-[26px] overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
                        <img
                          src={selectedProject.images[imageIdx] || selectedProject.images[0]}
                          alt={`${selectedProject.title} preview ${imageIdx + 1}`}
                          className="w-full h-full object-cover"
                        />

                        {selectedProject.images.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setImageIdx(
                                  (prev) =>
                                    (prev - 1 + selectedProject.images!.length) %
                                    selectedProject.images!.length
                                )
                              }
                              aria-label="Previous image"
                              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[var(--surface-card)]/90 text-[var(--ink-primary)] border border-[var(--border-subtle)] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
                            >
                              <ChevronLeft className="w-5 h-5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setImageIdx((prev) => (prev + 1) % selectedProject.images!.length)
                              }
                              aria-label="Next image"
                              className="absolute right-3.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[var(--surface-card)]/90 text-[var(--ink-primary)] border border-[var(--border-subtle)] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
                            >
                              <ChevronRight className="w-5 h-5" />
                            </button>
                          </>
                        )}
                      </div>

                      {selectedProject.images.length > 1 && (
                        <div className="flex items-center gap-2.5 overflow-x-auto scrollbar-hide pb-1">
                          {selectedProject.images.map((img, i) => (
                            <button
                              key={img + i}
                              type="button"
                              onClick={() => setImageIdx(i)}
                              className={`w-20 h-14 rounded-2xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                                i === imageIdx
                                  ? 'border-[var(--ink-primary)] opacity-100'
                                  : 'border-transparent opacity-55 hover:opacity-90'
                              }`}
                            >
                              <img src={img} alt="" className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="aspect-[16/10] w-full rounded-[26px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex flex-col items-center justify-center gap-4 p-8 text-center">
                      {(() => {
                        const Icon = pickFallbackIcon(selectedProject.tags ?? []);
                        return <Icon className="w-12 h-12 text-[var(--ink-muted)]" />;
                      })()}
                      <span className="font-display text-2xl text-[var(--ink-primary)]">
                        {selectedProject.title}
                      </span>
                    </div>
                  )}
                </div>

                {/* Right Column: Details, Tags & Action Link */}
                <div className="lg:col-span-5 flex flex-col gap-5 pr-2 pt-1">
                  <h3 className="font-display text-[32px] sm:text-[38px] leading-[1.12] pr-10">
                    {selectedProject.title}
                  </h3>

                  <p className="text-[16px] leading-[1.7] text-[var(--ink-secondary)] whitespace-pre-line">
                    {selectedProject.description}
                  </p>

                  {selectedProject.tags && selectedProject.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {selectedProject.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-3.5 py-1.5 rounded-full text-[13px] bg-[var(--surface-elevated)] text-[var(--ink-primary)] border border-[var(--border-subtle)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="pt-3 flex flex-wrap gap-3">
                    {selectedProject.link && selectedProject.link !== '#' ? (
                      selectedProject.link.startsWith('/') ? (
                        <Link
                          href={selectedProject.link}
                          className="h-12 px-6 rounded-full bg-[var(--surface-inverted)] text-[var(--ink-inverted)] text-[15px] font-medium inline-flex items-center gap-2 hover:opacity-88 transition-opacity"
                        >
                          <span>View repository</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                      ) : (
                        <a
                          href={selectedProject.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-12 px-6 rounded-full bg-[var(--surface-inverted)] text-[var(--ink-inverted)] text-[15px] font-medium inline-flex items-center gap-2 hover:opacity-88 transition-opacity"
                        >
                          <span>Open project</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </a>
                      )
                    ) : (
                      <Link
                        href="/private-repo"
                        className="h-12 px-6 rounded-full bg-[var(--surface-elevated)] text-[var(--ink-primary)] border border-[var(--border-strong)] text-[15px] font-medium inline-flex items-center gap-2 hover:bg-[var(--surface-subtle)] transition-colors"
                      >
                        <span>Private repository</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
