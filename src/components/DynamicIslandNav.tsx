"use client";

import { useEffect, useRef, useState, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  Play,
  Pause,
  Rewind,
  FastForward,
  Music,
  X,
  Moon,
  Sun,
  Loader2,
} from 'lucide-react';
import {
  getYouTubeThumbnail,
  cleanArtistName,
} from '@/lib/music-playlist';
import { BrandLogo } from '@/components/BrandLogo';

const ISLAND_SPRING = {
  type: 'spring' as const,
  stiffness: 310,
  damping: 29,
  mass: 0.85,
};

type IslandMode = 'compact' | 'music' | 'menu';

const NAV_ITEMS = [
  { id: 'hero', label: 'Hero' },
  { id: 'expertise', label: 'Expertise' },
  { id: 'stack', label: 'Stack' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'contact', label: 'Contact' },
];

const WAVE_HEIGHTS = [35, 65, 95, 55, 85, 45, 95, 65, 35];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const secs = Math.floor(sec % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface YTVideoData {
  video_id?: string;
  title?: string;
  author?: string;
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  nextVideo: () => void;
  previousVideo: () => void;
  setLoop: (loopPlaylists: boolean) => void;
  setShuffle?: (shufflePlaylist: boolean) => void;
  setVolume?: (volume: number) => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getVideoData: () => YTVideoData;
  getPlaylistIndex: () => number;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        config: Record<string, unknown>
      ) => YTPlayerInstance;
      PlayerState: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface NowPlayingMeta {
  videoId: string;
  title: string;
  artist: string;
}

interface DynamicIslandNavProps {
  brandName: string;
  musicPlaylistId?: string;
  musicFallbackVideoId?: string;
  musicShuffle?: boolean;
  musicVolume?: number;
}

export const DynamicIslandNav = ({
  brandName,
  musicPlaylistId = '',
  musicFallbackVideoId = '',
  musicShuffle = false,
  musicVolume = 70,
}: DynamicIslandNavProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const [mode, setMode] = useState<IslandMode>('compact');
  const [activeSection, setActiveSection] = useState<string>('hero');
  const [isDark, setIsDark] = useState<boolean>(false);

  // YouTube Playlist Player state (driven from DB site_settings)
  const [trackMeta, setTrackMeta] = useState<NowPlayingMeta>({
    videoId: musicFallbackVideoId,
    title: 'YouTube Playlist',
    artist: 'Press play to listen',
  });
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isBuffering, setIsBuffering] = useState<boolean>(false);
  const [playerReady, setPlayerReady] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);

  const ytMountRef = useRef<HTMLDivElement>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const pendingPlayRef = useRef<boolean>(false);
  const consecutiveErrorsRef = useRef<number>(0);

  const clusterRef = useRef<HTMLDivElement>(null);
  const contentMeasureRef = useRef<HTMLDivElement>(null);
  const [measuredHeight, setMeasuredHeight] = useState<number>(48);
  const [viewportWidth, setViewportWidth] = useState<number>(1280);

  const syncMetadata = useCallback((player: YTPlayerInstance) => {
    try {
      const data = player.getVideoData?.();
      if (data && (data.title || data.video_id)) {
        setTrackMeta((prev) => ({
          videoId: data.video_id || prev.videoId,
          title: data.title || prev.title,
          artist: cleanArtistName(data.author),
        }));
      }
      const dur = player.getDuration?.();
      if (Number.isFinite(dur) && dur > 0) {
        setDuration(dur);
      }
    } catch {
      // Ignore transient YT API read errors
    }
  }, []);

  useEffect(() => {
    const updateVw = () => setViewportWidth(window.innerWidth);
    updateVw();
    window.addEventListener('resize', updateVw);
    return () => window.removeEventListener('resize', updateVw);
  }, []);

  const isMobile = viewportWidth < 640;
  const compactHeight = isMobile ? 44 : 48;

  useEffect(() => {
    if (mode === 'compact') {
      setMeasuredHeight(compactHeight);
      return;
    }
    const el = contentMeasureRef.current;
    if (!el) return;
    const update = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > compactHeight) setMeasuredHeight(h);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode, viewportWidth, compactHeight]);

  // Sync theme state on mount
  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('dspace-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('dspace-theme', 'light');
    }
  };

  // Load YouTube IFrame API & mount native Playlist Player from DB config
  useEffect(() => {
    const playlistId = musicPlaylistId.trim();
    if (!playlistId) return;
    let destroyed = false;

    const initPlayer = () => {
      if (destroyed || !ytMountRef.current || !window.YT?.Player || ytPlayerRef.current) {
        return;
      }

      ytPlayerRef.current = new window.YT.Player(ytMountRef.current, {
        height: '1',
        width: '1',
        playerVars: {
          listType: 'playlist',
          list: playlistId,
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
        },
        events: {
          onReady: (ev: { target: YTPlayerInstance }) => {
            if (destroyed) return;
            setPlayerReady(true);
            ev.target.setLoop(true);
            ev.target.setVolume?.(Math.min(100, Math.max(0, musicVolume)));
            if (musicShuffle) {
              ev.target.setShuffle?.(true);
            }
            syncMetadata(ev.target);
            if (pendingPlayRef.current) {
              pendingPlayRef.current = false;
              ev.target.playVideo();
            }
          },
          onStateChange: (ev: { data: number; target: YTPlayerInstance }) => {
            if (destroyed || !window.YT) return;
            const { PLAYING, PAUSED, BUFFERING, CUED } = window.YT.PlayerState;
            syncMetadata(ev.target);

            if (ev.data === PLAYING) {
              consecutiveErrorsRef.current = 0;
              setIsPlaying(true);
              setIsBuffering(false);
            } else if (ev.data === PAUSED || ev.data === CUED) {
              setIsPlaying(false);
              setIsBuffering(false);
            } else if (ev.data === BUFFERING) {
              setIsBuffering(true);
            }
          },
          onError: (ev: { target: YTPlayerInstance }) => {
            if (destroyed) return;
            consecutiveErrorsRef.current += 1;
            // Auto-skip restricted tracks (cap at 10 consecutive errors to avoid infinite loop)
            if (consecutiveErrorsRef.current <= 10) {
              setIsBuffering(true);
              ev.target.nextVideo();
            } else {
              setIsBuffering(false);
              setIsPlaying(false);
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        initPlayer();
      };

      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        document.head.appendChild(script);
      }
    }

    return () => {
      destroyed = true;
      ytPlayerRef.current?.destroy();
      ytPlayerRef.current = null;
    };
  }, [musicPlaylistId, musicShuffle, musicVolume, syncMetadata]);

  // Poll playback progress & live metadata while playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = setInterval(() => {
      const player = ytPlayerRef.current;
      if (!player) return;
      try {
        const cur = player.getCurrentTime();
        if (Number.isFinite(cur)) setCurrentTime(cur);
        syncMetadata(player);
      } catch {
        // Ignore transient YT state reads
      }
    }, 450);
    return () => clearInterval(id);
  }, [isPlaying, syncMetadata]);

  // Track active section on scroll
  useEffect(() => {
    const ids = NAV_ITEMS.map((n) => n.id);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -55% 0px', threshold: 0.01 }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Close on click outside or Escape
  useEffect(() => {
    if (mode === 'compact') return;

    const handlePointerDown = (e: MouseEvent) => {
      if (clusterRef.current && !clusterRef.current.contains(e.target as Node)) {
        setMode('compact');
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMode('compact');
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mode]);

  const togglePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const player = ytPlayerRef.current;
    if (!player || !playerReady) {
      pendingPlayRef.current = true;
      setIsBuffering(true);
      return;
    }

    if (isPlaying) {
      player.pauseVideo();
    } else {
      setIsBuffering(true);
      player.playVideo();
    }
  };

  const handleNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const player = ytPlayerRef.current;
    if (!player || !playerReady) return;
    consecutiveErrorsRef.current = 0;
    setCurrentTime(0);
    setIsBuffering(true);
    player.nextVideo();
  };

  const handlePrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const player = ytPlayerRef.current;
    if (!player || !playerReady) return;
    consecutiveErrorsRef.current = 0;
    setCurrentTime(0);
    setIsBuffering(true);
    player.previousVideo();
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (duration <= 0) return;
    const val = Number(e.target.value);
    setCurrentTime(val);
    ytPlayerRef.current?.seekTo(val, true);
  };

  const scrollToSection = (id: string) => {
    setMode('compact');
    if (pathname !== '/') {
      router.push(id === 'hero' ? '/' : `/#${id}`);
      return;
    }
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const maxAllowedWidth = Math.max(200, viewportWidth - (isMobile ? 76 : 84));
  const targetWidth =
    mode === 'compact'
      ? Math.min(isMobile ? 204 : 284, maxAllowedWidth)
      : mode === 'music'
        ? Math.min(isMobile ? 320 : 440, maxAllowedWidth)
        : Math.min(isMobile ? 328 : 504, maxAllowedWidth);
  const targetHeight =
    mode === 'compact'
      ? compactHeight
      : Math.max(measuredHeight, mode === 'music' ? 216 : 200);
  const targetRadius = mode === 'compact' ? compactHeight / 2 : 34;

  return (
    <>
      {/* Hidden YouTube Playlist Player controlled by the Dynamic Island */}
      <div
        aria-hidden="true"
        className="fixed -left-[9999px] top-0 w-px h-px opacity-0 pointer-events-none overflow-hidden"
      >
        <div ref={ytMountRef} />
      </div>

      {/* Far-left Brand Logo (stays at z-40 so left drawers don't collide with it) */}
      <div className="fixed top-0 inset-x-0 z-40 pointer-events-none px-4 sm:px-8 lg:px-14 pt-4 sm:pt-6">
        <div className="max-w-[1360px] mx-auto flex items-start">
          <button
            type="button"
            onClick={() => scrollToSection('hero')}
            aria-label={brandName}
            title={brandName}
            className="pointer-events-auto hidden md:inline-flex items-center justify-center w-12 h-12 rounded-full text-[var(--ink-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <BrandLogo className="w-10 h-10" />
          </button>
        </div>
      </div>

      {/* Dynamic Island + Companion Menu Bubble — ALWAYS on the topmost layer (z-[95]), never blurred or hidden */}
      <header className="fixed top-0 inset-x-0 z-[95] pointer-events-none px-4 sm:px-8 lg:px-14 pt-4 sm:pt-6">
        <div className="max-w-[1360px] mx-auto relative flex items-start justify-center">
          <div
            ref={clusterRef}
            className="pointer-events-auto mx-auto flex items-start gap-2.5"
          >
            {/* Main Dynamic Island Surface */}
            <motion.div
              initial={false}
              animate={{
                width: targetWidth,
                height: targetHeight,
                borderRadius: targetRadius,
              }}
              transition={ISLAND_SPRING}
              style={{
                willChange: 'width, height, border-radius',
              }}
              className={`relative bg-[#0A0A0B] text-white border border-white/12 shadow-[0_18px_48px_rgba(0,0,0,0.28)] overflow-hidden ${
                mode === 'compact' ? 'cursor-pointer' : ''
              }`}
              onClick={() => {
                if (mode === 'compact') setMode('music');
              }}
            >
              <AnimatePresence initial={false}>
                {/* COMPACT STATE */}
                {mode === 'compact' && (
                  <motion.div
                    key="compact"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 h-11 sm:h-12 px-3.5 sm:px-5 flex items-center justify-between gap-2.5 sm:gap-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label={isPlaying ? 'Pause music' : 'Play music'}
                        className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        {isBuffering ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />
                        ) : isPlaying ? (
                          <Pause className="w-3.5 h-3.5 fill-white text-white" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-white text-white ml-0.5" />
                        )}
                      </button>
                      <span className="text-[13px] tabular-nums text-white/85">
                        {formatTime(currentTime)}
                      </span>
                    </div>

                    {/* Authentic iPhone Sensor Dots */}
                    <div className="hidden sm:flex items-center gap-4">
                      <span className="w-3.5 h-3.5 rounded-full bg-[#17171C]" />
                      <span className="w-3.5 h-3.5 rounded-full bg-[#191A22] ring-1 ring-[#2A2A34]" />
                    </div>

                    {/* Audio Waveform */}
                    <div className="flex items-center gap-[2.5px] h-5" aria-hidden="true">
                      {WAVE_HEIGHTS.map((h, i) => (
                        <span
                          key={i}
                          className={`w-[2.5px] rounded-full bg-white transition-all duration-300 ${
                            isPlaying ? 'animate-wave-bar' : 'opacity-75'
                          }`}
                          style={{
                            height: `${Math.round((h / 100) * 18)}px`,
                            animationDelay: `${i * 0.09}s`,
                          }}
                        />
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* EXPANDED MUSIC PLAYER STATE */}
                {mode === 'music' && (
                  <motion.div
                    key="music"
                    ref={contentMeasureRef}
                    initial={{ opacity: 0, scale: 0.94, filter: 'blur(5px)' }}
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, scale: 0.95, filter: 'blur(4px)' }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute top-0 inset-x-0 p-5 sm:p-6 flex flex-col gap-5"
                  >
                    {/* Top Sensors */}
                    <div className="flex items-center justify-center gap-5 -mt-1">
                      <span className="w-3 h-3 rounded-full bg-[#17171C]" />
                      <span className="w-3 h-3 rounded-full bg-[#191A22] ring-1 ring-[#2A2A34]" />
                    </div>

                    {/* Cover + Track Info + Waveform */}
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-[#222228] overflow-hidden shrink-0 flex items-center justify-center border border-white/10">
                        {trackMeta.videoId ? (
                          <img
                            src={getYouTubeThumbnail(trackMeta.videoId)}
                            alt={trackMeta.title}
                            className="w-full h-full object-cover grayscale contrast-115 scale-125"
                          />
                        ) : (
                          <Music className="w-6 h-6 text-white/85" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-[17px] font-semibold text-white truncate leading-snug">
                          {trackMeta.title}
                        </p>
                        <p className="text-[13px] text-white/60 truncate">
                          {trackMeta.artist}
                        </p>
                      </div>

                      <div className="flex items-center gap-[2.5px] h-5 shrink-0">
                        {WAVE_HEIGHTS.map((h, i) => (
                          <span
                            key={i}
                            className={`w-[2.5px] rounded-full bg-white ${
                              isPlaying ? 'animate-wave-bar' : 'opacity-65'
                            }`}
                            style={{
                              height: `${Math.round((h / 100) * 18)}px`,
                              animationDelay: `${i * 0.09}s`,
                            }}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Progress Scrubber */}
                    <div className="flex items-center gap-3">
                      <span className="text-[12px] tabular-nums text-white/55 w-11">
                        {formatTime(currentTime)}
                      </span>
                      <div className="relative flex-1 h-2 flex items-center">
                        <div className="w-full h-1.5 rounded-full bg-[#303038] overflow-hidden">
                          <div
                            className="h-full bg-white rounded-full transition-[width] duration-200"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        {duration > 0 && (
                          <input
                            type="range"
                            min={0}
                            max={duration}
                            step={1}
                            value={Math.min(currentTime, duration)}
                            onChange={handleSeek}
                            aria-label="Seek track"
                            className="absolute inset-0 w-full opacity-0 cursor-pointer"
                          />
                        )}
                      </div>
                      <span className="text-[12px] tabular-nums text-white/55 w-11 text-right">
                        {duration > 0 ? formatTime(duration) : '--:--'}
                      </span>
                    </div>

                    {/* Playback Controls */}
                    <div className="flex items-center justify-center gap-9 pb-1">
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Previous track"
                        className="text-white/80 hover:text-white transition-colors cursor-pointer"
                      >
                        <Rewind className="w-5 h-5 fill-current" />
                      </button>
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label={isPlaying ? 'Pause' : 'Play'}
                        className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                      >
                        {isBuffering ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : isPlaying ? (
                          <Pause className="w-5 h-5 fill-white" />
                        ) : (
                          <Play className="w-5 h-5 fill-white ml-0.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Next track"
                        className="text-white/80 hover:text-white transition-colors cursor-pointer"
                      >
                        <FastForward className="w-5 h-5 fill-current" />
                      </button>
                    </div>
                  </motion.div>
                )}

                {/* EXPANDED MENU MORPH STATE */}
                {mode === 'menu' && (
                  <motion.div
                    key="menu"
                    ref={contentMeasureRef}
                    initial={{ opacity: 0, scale: 0.94, filter: 'blur(5px)' }}
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, scale: 0.95, filter: 'blur(4px)' }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute top-0 inset-x-0 p-5 sm:p-6 flex flex-col gap-4"
                  >
                    {/* Top Sensors */}
                    <div className="flex items-center justify-center gap-5 -mt-1">
                      <span className="w-3 h-3 rounded-full bg-[#17171C]" />
                      <span className="w-3 h-3 rounded-full bg-[#191A22] ring-1 ring-[#2A2A34]" />
                    </div>

                    {/* Navigation Pills — Uniform 3x2 Equal-Width Grid */}
                    <div className="grid grid-cols-3 gap-2.5">
                      {NAV_ITEMS.map((item) => {
                        const active = activeSection === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => scrollToSection(item.id)}
                            className={`w-full h-10 px-3 rounded-full text-[14px] flex items-center justify-center transition-all duration-200 cursor-pointer ${
                              active
                                ? 'bg-white text-[#0A0A0B] font-semibold'
                                : 'bg-[#1A1A20] text-white/85 hover:bg-[#26262E]'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Subtle Footer: Now Playing + Theme Toggle */}
                    <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3 text-[13px] text-white/55">
                      <button
                        type="button"
                        onClick={() => setMode('music')}
                        className="truncate text-left hover:text-white transition-colors cursor-pointer"
                      >
                        {isPlaying ? 'Playing' : 'Ready'} · {trackMeta.title}
                      </button>
                      <button
                        type="button"
                        onClick={toggleTheme}
                        className="shrink-0 px-3.5 h-8 rounded-full bg-[#24242C] hover:bg-[#30303A] text-white text-[12px] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {isDark ? (
                          <>
                            <Sun className="w-3.5 h-3.5" />
                            <span>Light</span>
                          </>
                        ) : (
                          <>
                            <Moon className="w-3.5 h-3.5" />
                            <span>Dark</span>
                          </>
                        )}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Companion Bubble (Right of Dynamic Island) — Menu when compact, Close when expanded */}
            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => {
                if (mode === 'compact') setMode('menu');
                else setMode('compact');
              }}
              aria-label={mode === 'compact' ? 'Open navigation menu' : 'Close Dynamic Island'}
              className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-full bg-[#0A0A0B] text-white border border-white/12 shadow-[0_14px_34px_rgba(0,0,0,0.24)] flex items-center justify-center cursor-pointer"
            >
              <AnimatePresence mode="wait" initial={false}>
                {mode === 'compact' ? (
                  <motion.div
                    key="ic-menu"
                    initial={{ opacity: 0, scale: 0.7, rotate: -20 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.7, rotate: 20 }}
                    transition={{ duration: 0.16 }}
                    className="flex flex-col gap-1.5 w-4"
                  >
                    <span className="h-[1.8px] w-full rounded-full bg-white" />
                    <span className="h-[1.8px] w-full rounded-full bg-white" />
                  </motion.div>
                ) : (
                  <motion.span
                    key="ic-close"
                    initial={{ opacity: 0, scale: 0.7, rotate: -45 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.7, rotate: 45 }}
                    transition={{ duration: 0.16 }}
                    className="flex items-center justify-center"
                  >
                    <X className="w-4 h-4 text-white" />
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>
      </header>
    </>
  );
};
