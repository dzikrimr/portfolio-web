"use client";

import { useEffect } from 'react';
import AOS from 'aos';
import 'aos/dist/aos.css';
import { IntroAnimation } from '@/components/IntroAnimation';
import { DynamicIslandNav } from '@/components/DynamicIslandNav';
import { HeroSection } from '@/components/sections/HeroSection';
import { AboutSection } from '@/components/sections/AboutSection';
import { TechStackSection } from '@/components/sections/TechStackSection';
import { ProjectsSection } from '@/components/sections/ProjectsSection';
import { ExperienceAchievementsSection } from '@/components/sections/ExperienceAchievementsSection';
import { ContactSection } from '@/components/sections/ContactSection';
import { Footer } from '@/components/Footer';
import { useLenis } from '@/hooks/use-lenis';
import type {
  SiteSettings,
  AboutSkill,
  TechStack,
  LegalPage,
  Project,
  Experience,
  Achievement,
} from '@/db/schema';

interface HomeClientProps {
  settings: SiteSettings;
  aboutSkills: AboutSkill[];
  techStacks: TechStack[];
  legalPages: LegalPage[];
  projects: Project[];
  experiences: Experience[];
  achievements: Achievement[];
}

export const HomeClient = ({
  settings,
  aboutSkills,
  techStacks,
  legalPages,
  projects,
  experiences,
  achievements,
}: HomeClientProps) => {
  useLenis();

  const brandName = `${settings.firstName} ${settings.lastName}`.trim() || 'Dzikri Murtadlo';

  useEffect(() => {
    window.scrollTo(0, 0);
    AOS.init({
      duration: 750,
      easing: 'ease-out-cubic',
      once: true,
      offset: 60,
    });
    const t = setTimeout(() => AOS.refresh(), 600);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <IntroAnimation portraitUrl={settings.portraitImage} fullName={brandName} />

      <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)] transition-colors duration-300">
        <DynamicIslandNav
          brandName={brandName}
          musicPlaylistId={settings.musicPlaylistId}
          musicFallbackVideoId={settings.musicFallbackVideoId}
          musicShuffle={settings.musicShuffle}
          musicVolume={settings.musicVolume}
        />

        <main>
          <HeroSection settings={settings} />
          <AboutSection skills={aboutSkills} />
          <TechStackSection technologies={techStacks} />
          <ProjectsSection projects={projects} />
          <ExperienceAchievementsSection
            experiences={experiences}
            achievements={achievements}
          />
          <ContactSection settings={settings} />
        </main>

        <Footer legalPages={legalPages} brandName={brandName} />
      </div>
    </>
  );
};
