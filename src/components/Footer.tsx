import type { LegalPage } from '@/db/schema';

interface FooterProps {
  legalPages: LegalPage[];
  brandName?: string;
}

export const Footer = ({ legalPages, brandName = 'Dzikri Murtadlo' }: FooterProps) => {
  const privacy = legalPages.find((p) => p.slug === 'privacy');
  const terms = legalPages.find((p) => p.slug === 'terms');

  return (
    <footer className="py-8 px-5 sm:px-8 lg:px-14 border-t border-[var(--border-subtle)]">
      <div
        data-aos="fade-up"
        data-aos-offset="0"
        className="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-[14px] text-[var(--ink-muted)]"
      >
        <span>
          © {new Date().getFullYear()} {brandName}. All rights reserved.
        </span>

        <div className="flex items-center gap-6">
          {privacy && (
            <a
              href={privacy.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--ink-primary)] transition-colors"
            >
              {privacy.title || 'Privacy Policy'}
            </a>
          )}
          {terms && (
            <a
              href={terms.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--ink-primary)] transition-colors"
            >
              {terms.title || 'Terms of Service'}
            </a>
          )}
        </div>
      </div>
    </footer>
  );
};
