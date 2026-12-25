"use client";

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Github, Linkedin, Mail, Send, User, Check, CheckCheck, RotateCcw } from 'lucide-react';
import type { SiteSettings } from '@/db/schema';

gsap.registerPlugin(ScrollTrigger);

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  time: string;
}

type ChatStep = 'name' | 'email' | 'message' | 'sending' | 'done';

function nowTime(): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
}

interface ContactSectionProps {
  settings: SiteSettings;
}

export const ContactSection = ({ settings }: ContactSectionProps) => {
  const fullName = `${settings.firstName} ${settings.lastName}`.trim() || 'Dzikri Murtadlo';
  const displayEmail = settings.emailUrl?.replace(/^mailto:/i, '') || 'dzikrimr@gmail.com';
  const mailHref = settings.emailUrl?.startsWith('mailto:')
    ? settings.emailUrl
    : `mailto:${displayEmail}`;

  const [step, setStep] = useState<ChatStep>('name');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [screenAwake, setScreenAwake] = useState<boolean>(false);
  const [powerHintDismissed, setPowerHintDismissed] = useState<boolean>(false);
  const [inputValue, setInputValue] = useState('');

  const handlePowerToggle = () => {
    setPowerHintDismissed(true);
    setScreenAwake((prev) => !prev);
  };
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init',
      sender: 'bot',
      text: 'Halo, siapa nama anda?',
      time: 'Now',
    },
  ]);

  const sectionRef = useRef<HTMLElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Trigger authentic iPhone wake-up via GSAP ScrollTrigger (accounts for #projects pin spacer so it never fires early!)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setScreenAwake(true);
      return;
    }

    let wakeTimer: ReturnType<typeof setTimeout> | null = null;
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 52%',
      once: true,
      onEnter: () => {
        // Clear 500ms beat while user sees the pitch-black OLED screen before it powers on
        wakeTimer = setTimeout(() => setScreenAwake(true), 500);
      },
    });

    return () => {
      st.kill();
      if (wakeTimer) clearTimeout(wakeTimer);
    };
  }, []);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    };
  }, []);

  const queueBotReply = (text: string, onAfter?: () => void, delayMs = 3000) => {
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    setIsTyping(true);
    replyTimerRef.current = setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text,
          time: nowTime(),
        },
      ]);
      onAfter?.();
    }, delayMs);
  };

  const resetChat = () => {
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    setIsTyping(false);
    setStep('name');
    setInputValue('');
    setFormData({ name: '', email: '', message: '' });
    setMessages([
      {
        id: `init-${Date.now()}`,
        sender: 'bot',
        text: 'Halo, siapa nama anda?',
        time: nowTime(),
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    if (!trimmed || isTyping || step === 'sending' || step === 'done') return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      time: nowTime(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');

    if (step === 'name') {
      setFormData((prev) => ({ ...prev, name: trimmed }));
      queueBotReply(
        `Salam kenal, ${trimmed}. Boleh kirim alamat email anda supaya saya bisa membalas?`,
        () => setStep('email')
      );
      return;
    }

    if (step === 'email') {
      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
      if (!emailValid) {
        queueBotReply(
          'Sepertinya itu belum berupa alamat email yang valid. Boleh kirimkan alamat email anda ya (contoh: nama@email.com).'
        );
        return;
      }

      setFormData((prev) => ({ ...prev, email: trimmed }));
      queueBotReply(
        'Siap! Silakan tulis pesan atau hal yang ingin anda diskusikan.',
        () => setStep('message')
      );
      return;
    }

    if (step === 'message') {
      const payload = { ...formData, message: trimmed };
      setFormData(payload);
      setStep('sending');
      setIsTyping(true);

      const minDelay = new Promise((resolve) => setTimeout(resolve, 3000));

      try {
        const [res] = await Promise.all([
          fetch('/api/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }),
          minDelay,
        ]);

        setIsTyping(false);

        if (res.ok) {
          setStep('done');
          setMessages((prev) => [
            ...prev,
            {
              id: `b-done-${Date.now()}`,
              sender: 'bot',
              text: 'Pesan anda sudah terkirim. Terima kasih, saya akan segera membalas!',
              time: nowTime(),
            },
          ]);
        } else {
          setStep('message');
          setMessages((prev) => [
            ...prev,
            {
              id: `b-err-${Date.now()}`,
              sender: 'bot',
              text: `Gagal mengirim pesan. Anda bisa langsung email ke ${displayEmail} atau coba kirim ulang.`,
              time: nowTime(),
            },
          ]);
        }
      } catch {
        await minDelay;
        setIsTyping(false);
        setStep('message');
        setMessages((prev) => [
          ...prev,
          {
            id: `b-err2-${Date.now()}`,
            sender: 'bot',
            text: `Koneksi bermasalah. Silakan coba lagi atau email langsung ke ${displayEmail}.`,
            time: nowTime(),
          },
        ]);
      }
    }
  };

  const placeholder =
    step === 'name'
      ? 'Ketik nama anda...'
      : step === 'email'
        ? 'Ketik email anda...'
        : step === 'message'
          ? 'Tulis pesan anda...'
          : step === 'sending'
            ? 'Mengirim pesan...'
            : 'Pesan terkirim';

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="py-20 sm:py-28 px-5 sm:px-8 lg:px-14 overflow-hidden"
    >
      <div data-aos="fade-up" data-aos-duration="850" className="max-w-[1200px] mx-auto">
        {/* iPhone 16 Chassis — Portrait on mobile (< lg: 1 right Power + 3 left Action/Vol + top Dynamic Island), Landscape on desktop (lg+: 1 top Power + 3 bottom Action/Vol + left Dynamic Island) */}
        <div className="relative mx-auto px-1.5 lg:px-0">
          {/* Desktop Landscape Top Hardware Button (1 button — Power) */}
          <button
            type="button"
            onClick={handlePowerToggle}
            title="Power button"
            aria-label="Toggle iPhone screen power"
            className="hidden lg:block absolute -top-[7px] left-[28%] w-[88px] h-[7px] rounded-t-full bg-[#242429] dark:bg-[#2F2F37] hover:bg-[#3A3A44] active:translate-y-[2px] transition-all cursor-pointer"
          />

          {/* Subtle Desktop Power Button Hint (auto-hides once clicked, resets on refresh) */}
          <AnimatePresence>
            {screenAwake && !powerHintDismissed && (
              <motion.div
                key="desktop-power-hint"
                aria-hidden="true"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.35, delay: 0.45 }}
                className="hidden lg:flex pointer-events-none absolute -top-[48px] left-[28%] w-[88px] flex-col items-center gap-0.5 text-[var(--ink-muted)]"
              >
                <span className="text-[11px] tracking-[0.04em] whitespace-nowrap">
                  Power
                </span>
                <motion.svg
                  width="14"
                  height="16"
                  viewBox="0 0 14 16"
                  fill="none"
                  animate={{ y: [0, 3, 0] }}
                  transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <path
                    d="M7 1V13M7 13L3.5 9.5M7 13L10.5 9.5"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.svg>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Desktop Landscape Bottom Hardware Buttons (3 buttons — Action, Vol+, Vol-) */}
          <div
            aria-hidden="true"
            className="hidden lg:flex items-center gap-3.5 absolute -bottom-[7px] left-[19%]"
          >
            <span className="w-[34px] h-[7px] rounded-b-full bg-[#242429] dark:bg-[#2F2F37]" />
            <span className="w-[66px] h-[7px] rounded-b-full bg-[#242429] dark:bg-[#2F2F37]" />
            <span className="w-[66px] h-[7px] rounded-b-full bg-[#242429] dark:bg-[#2F2F37]" />
          </div>

          {/* Mobile Portrait Right Hardware Button (1 button — Power, clickable with generous tap target!) */}
          <button
            type="button"
            onClick={handlePowerToggle}
            title="Power button"
            aria-label="Toggle iPhone screen power"
            className="lg:hidden flex items-center justify-end absolute -right-2 top-[24%] w-[20px] h-[72px] pr-2 active:scale-x-75 transition-transform cursor-pointer z-30"
          >
            <span className="block w-[6px] h-full rounded-r-full bg-[#242429] dark:bg-[#2F2F37]" />
          </button>

          {/* Subtle Mobile Power Button Hint (points right toward hardware button, hides once tapped) */}
          <AnimatePresence>
            {screenAwake && !powerHintDismissed && (
              <motion.div
                key="mobile-power-hint"
                aria-hidden="true"
                initial={{ opacity: 0, x: -4 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -4 }}
                transition={{ duration: 0.35, delay: 0.45 }}
                className="lg:hidden pointer-events-none absolute right-[20px] top-[calc(24%+24px)] z-30 flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--surface-canvas)]/90 border border-[var(--border-subtle)] text-[var(--ink-muted)] shadow-xs"
              >
                <span className="text-[10px] tracking-[0.03em] leading-none">Power</span>
                <motion.svg
                  width="12"
                  height="10"
                  viewBox="0 0 12 10"
                  fill="none"
                  animate={{ x: [0, 2.5, 0] }}
                  transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                >
                  <path
                    d="M1 5H10M10 5L6.8 2M10 5L6.8 8"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </motion.svg>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Mobile Portrait Left Hardware Buttons (3 buttons — Action, Vol+, Vol-) */}
          <div
            aria-hidden="true"
            className="lg:hidden flex flex-col gap-3 absolute left-0 top-[17%]"
          >
            <span className="w-[6px] h-[28px] rounded-l-full bg-[#242429] dark:bg-[#2F2F37]" />
            <span className="w-[6px] h-[54px] rounded-l-full bg-[#242429] dark:bg-[#2F2F37]" />
            <span className="w-[6px] h-[54px] rounded-l-full bg-[#242429] dark:bg-[#2F2F37]" />
          </div>

          {/* Outer Super-Rounded iPhone Frame */}
          <div className="rounded-[48px] sm:rounded-[62px] lg:rounded-[70px] p-3 sm:p-4 bg-[var(--iphone-bezel)] shadow-[0_32px_90px_rgba(0,0,0,0.28)] border border-white/10">
            {/* Inner Screen — Authentic iPhone Wake-Up Sequence */}
            <div className="relative rounded-[38px] sm:rounded-[50px] lg:rounded-[56px] bg-[var(--iphone-screen)] text-[var(--ink-primary)] overflow-hidden px-4 pb-6 pt-[58px] sm:px-10 sm:pb-10 sm:pt-16 lg:pl-16 lg:pr-10 lg:py-10 lg:min-h-[440px] flex items-center">
              {/* Screen-Off OLED Black Veil that smoothly powers on when scrolling into #contact */}
              <motion.div
                aria-hidden="true"
                initial={false}
                animate={{
                  opacity: screenAwake ? 0 : 1,
                }}
                transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-0 z-20 bg-[#040405]"
              >
                {/* Subtle OLED glass diagonal reflection when screen is off */}
                <div className="absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.07)_0%,transparent_42%,transparent_100%)]" />
              </motion.div>

              {/* Mobile Portrait Top-Center Horizontal Dynamic Island */}
              <motion.div
                aria-hidden="true"
                initial={false}
                animate={{
                  scaleX: screenAwake ? [1, 1.15, 1] : 1,
                  scaleY: screenAwake ? [1, 1.08, 1] : 1,
                }}
                transition={{ duration: 0.62, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="flex lg:hidden items-center justify-between px-4 absolute top-3.5 left-1/2 -translate-x-1/2 z-30 w-[114px] h-[28px] rounded-full bg-[#000000] shadow-inner"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#16161B]" />
                <span className="w-3 h-3 rounded-full bg-[#1A1B24] ring-1 ring-[#2B2B36]" />
              </motion.div>

              {/* Desktop Landscape Left-Side Vertical Dynamic Island */}
              <motion.div
                aria-hidden="true"
                initial={false}
                animate={{
                  scaleY: screenAwake ? [1, 1.16, 1] : 1,
                  scaleX: screenAwake ? [1, 1.09, 1] : 1,
                }}
                transition={{ duration: 0.62, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="hidden lg:flex flex-col items-center justify-between py-4 absolute left-4 top-1/2 -translate-y-1/2 z-30 w-[30px] h-[126px] rounded-full bg-[#000000] shadow-inner"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#16161B]" />
                <span className="w-3 h-3 rounded-full bg-[#1A1B24] ring-1 ring-[#2B2B36]" />
              </motion.div>

              {/* Screen 2-Column Content — wakes up with subtle OLED luminance + scale reveal */}
              <motion.div
                initial={false}
                animate={{
                  opacity: screenAwake ? 1 : 0,
                  scale: screenAwake ? 1 : 0.96,
                  filter: screenAwake ? 'brightness(1)' : 'brightness(0.1)',
                }}
                transition={{ duration: 1.0, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                className="w-full grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-8 lg:gap-10 items-center"
              >
                {/* Left Column: Say hello. + Email + 3 Social Circles */}
                <div className="lg:col-span-5 flex flex-col items-center text-center lg:items-start lg:text-left justify-between gap-2.5 sm:gap-6">
                  <div>
                    <h2 className="font-display text-[34px] sm:text-[56px] leading-[1.05] text-[var(--ink-primary)]">
                      Say hello.
                    </h2>
                    <p className="hidden sm:block mt-4 text-[16px] leading-[1.65] text-[var(--ink-secondary)]">
                      Open for engineering roles, freelance builds, or technical collaborations.
                    </p>
                  </div>

                  <a
                    href={mailHref}
                    className="text-[14px] sm:text-[16px] font-medium text-[var(--ink-primary)] underline underline-offset-4 decoration-[var(--border-strong)] hover:decoration-[var(--ink-primary)] transition-colors break-all"
                  >
                    {displayEmail}
                  </a>

                  <div className="flex items-center justify-center lg:justify-start gap-2.5 sm:gap-3 sm:pt-1">
                    {settings.githubUrl && settings.githubUrl !== '#' && (
                      <a
                        href={settings.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="GitHub"
                        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[var(--surface-elevated)] hover:bg-[var(--surface-inverted)] hover:text-[var(--ink-inverted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] flex items-center justify-center transition-colors"
                      >
                        <Github className="w-5 h-5" />
                      </a>
                    )}
                    {settings.linkedinUrl && settings.linkedinUrl !== '#' && (
                      <a
                        href={settings.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="LinkedIn"
                        className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[var(--surface-elevated)] hover:bg-[var(--surface-inverted)] hover:text-[var(--ink-inverted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] flex items-center justify-center transition-colors"
                      >
                        <Linkedin className="w-5 h-5" />
                      </a>
                    )}
                    <a
                      href={mailHref}
                      aria-label="Email"
                      className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[var(--surface-elevated)] hover:bg-[var(--surface-inverted)] hover:text-[var(--ink-inverted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] flex items-center justify-center transition-colors"
                    >
                      <Mail className="w-5 h-5" />
                    </a>
                  </div>
                </div>

                {/* Right Column: Monochrome WhatsApp Chatroom */}
                <div className="lg:col-span-7 rounded-[28px] bg-[var(--surface-canvas)] border border-[var(--border-subtle)] overflow-hidden flex flex-col h-[340px] sm:h-[390px]">
                  {/* Chat Header with Template User Avatar */}
                  <div className="px-5 py-3.5 bg-[var(--surface-card)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0 text-[var(--ink-primary)]">
                        <User className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-[var(--ink-primary)] truncate leading-tight">
                          {fullName}
                        </p>
                        <p className="text-[13px] text-[var(--ink-muted)] flex items-center gap-1.5 mt-0.5">
                          <span className="w-2 h-2 rounded-full bg-[var(--ink-primary)] inline-block" />
                          <span>{isTyping ? 'typing...' : 'online'}</span>
                        </p>
                      </div>
                    </div>

                    {messages.length > 1 && (
                      <button
                        type="button"
                        onClick={resetChat}
                        aria-label="Restart chat"
                        className="w-8 h-8 rounded-full hover:bg-[var(--surface-elevated)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Chat Messages Stream */}
                  <div
                    ref={chatScrollRef}
                    data-lenis-prevent
                    className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 flex flex-col gap-3"
                  >
                    {messages.map((msg) => {
                      const isUser = msg.sender === 'user';
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[82%] px-4 py-2.5 text-[15px] leading-relaxed ${
                              isUser
                                ? 'rounded-[20px] rounded-br-[6px] bg-[var(--surface-inverted)] text-[var(--ink-inverted)]'
                                : 'rounded-[20px] rounded-bl-[6px] bg-[var(--surface-card)] text-[var(--ink-primary)] border border-[var(--border-subtle)]'
                            }`}
                          >
                            <p>{msg.text}</p>
                            <div
                              className={`mt-1 flex items-center justify-end gap-1 text-[11px] ${
                                isUser
                                  ? 'text-[var(--ink-inverted-muted)]'
                                  : 'text-[var(--ink-muted)]'
                              }`}
                            >
                              <span>{msg.time}</span>
                              {isUser &&
                                (step === 'done' ? (
                                  <CheckCheck className="w-3.5 h-3.5" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {isTyping && (
                      <div className="flex justify-start">
                        <div className="px-4 py-3.5 rounded-[20px] rounded-bl-[6px] bg-[var(--surface-card)] border border-[var(--border-subtle)] inline-flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full bg-[var(--ink-muted)] animate-bounce"
                            style={{ animationDelay: '0ms', animationDuration: '900ms' }}
                          />
                          <span
                            className="w-2 h-2 rounded-full bg-[var(--ink-muted)] animate-bounce"
                            style={{ animationDelay: '160ms', animationDuration: '900ms' }}
                          />
                          <span
                            className="w-2 h-2 rounded-full bg-[var(--ink-muted)] animate-bounce"
                            style={{ animationDelay: '320ms', animationDuration: '900ms' }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Pill Composer */}
                  <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="p-2.5 sm:p-3 bg-[var(--surface-card)] border-t border-[var(--border-subtle)] flex items-center gap-2 sm:gap-2.5"
                  >
                    <input
                      type="text"
                      inputMode={step === 'email' ? 'email' : 'text'}
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      disabled={isTyping || step === 'sending' || step === 'done'}
                      placeholder={isTyping ? 'Mengetik balasan...' : placeholder}
                      className="flex-1 min-w-0 w-full h-10 sm:h-11 px-3.5 sm:px-4 rounded-full bg-[var(--surface-canvas)] border border-[var(--border-subtle)] text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--ink-primary)] transition-colors disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={!inputValue.trim() || isTyping || step === 'sending' || step === 'done'}
                      aria-label="Send message"
                      className="w-10 h-10 sm:w-11 sm:h-11 rounded-full shrink-0 bg-[var(--surface-inverted)] text-[var(--ink-inverted)] flex items-center justify-center hover:opacity-88 transition-opacity disabled:opacity-40 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
