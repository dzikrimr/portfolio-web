import { HomeClient } from '@/components/HomeClient';
import {
  getSiteSettings,
  getAboutSkills,
  getTechStacks,
  getLegalPages,
  getProjects,
  getExperiences,
  getAchievements,
} from '@/app/actions';

export const revalidate = 60;

export default async function Page() {
  const [settings, skills, stacks, legalPages, projects, experiences, achievements] =
    await Promise.all([
      getSiteSettings(),
      getAboutSkills(),
      getTechStacks(),
      getLegalPages(),
      getProjects(),
      getExperiences(),
      getAchievements(),
    ]);

  const safeSettings = settings ?? {
    id: 1,
    firstName: 'Dzikri',
    lastName: 'Murtadlo',
    heroDescription:
      'Software engineer building reliable backend systems, applied AI products, and mobile applications.',
    cvDownloadUrl: '#',
    positionBadge: 'BE',
    portraitImage: '',
    githubUrl: 'https://github.com/dzikrimr',
    linkedinUrl: 'https://linkedin.com/in/dzikrimr',
    emailUrl: 'dzikrimr@gmail.com',
    musicPlaylistUrl: '',
    musicPlaylistId: '',
    musicFallbackVideoId: '',
    musicShuffle: false,
    musicVolume: 70,
    updatedAt: null,
  };

  return (
    <HomeClient
      settings={safeSettings}
      aboutSkills={skills}
      techStacks={stacks}
      legalPages={legalPages}
      projects={projects}
      experiences={experiences}
      achievements={achievements}
    />
  );
}
