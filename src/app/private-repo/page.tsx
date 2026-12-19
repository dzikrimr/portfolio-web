import Link from "next/link";
import { ArrowLeft, Mail, Lock } from "lucide-react";
import { getSiteSettings } from "@/app/actions";

export const revalidate = 60;

export default async function PrivateRepoPage() {
  const settings = await getSiteSettings();
  const rawEmail = settings?.emailUrl || "";
  const contactHref = rawEmail
    ? rawEmail.startsWith("mailto:")
      ? rawEmail
      : `mailto:${rawEmail}`
    : "";

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-[36px] bg-[var(--surface-card)] border border-[var(--border-subtle)] p-8 sm:p-10 text-center flex flex-col items-center gap-6 shadow-[0_24px_60px_rgba(0,0,0,0.08)]">
        <div className="w-20 h-20 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--ink-primary)]">
          <Lock className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl tracking-tight">
            Private Repository
          </h1>
          <p className="text-[15px] text-[var(--ink-secondary)]">
            Sorry, this repository is private.
          </p>
        </div>

        {contactHref && (
          <a
            href={`${contactHref}?subject=Repository Access Request&body=Hello,%0D%0A%0D%0AI would like to request access to view the repository code.%0D%0A%0D%0AThank you!`}
            className="w-full h-12 px-6 rounded-full bg-[var(--surface-inverted)] text-[var(--ink-inverted)] text-[15px] font-medium inline-flex items-center justify-center gap-2.5 hover:opacity-88 transition-opacity"
          >
            <Mail className="w-4 h-4" />
            <span>Contact Owner</span>
          </a>
        )}

        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[14px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] transition-colors pt-1"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Portfolio</span>
        </Link>
      </div>
    </div>
  );
}
