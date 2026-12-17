import { ExternalLink, MessageCircle } from 'lucide-react';
import { APP_CONFIG } from '@/shared/contracts/common';
import { cn } from '@/shared/utils/cn';

interface SocialLinkItem {
  id: string;
  label: string;
  handle: string;
  href: string;
  icon: 'whatsapp' | 'linkedin' | 'x' | 'instagram' | 'youtube';
}

const socialLinks: SocialLinkItem[] = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    handle: APP_CONFIG.COMPANY.MOBILE,
    href: APP_CONFIG.SOCIAL.WHATSAPP,
    icon: 'whatsapp',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handle: '/company/sofons',
    href: APP_CONFIG.SOCIAL.LINKEDIN,
    icon: 'linkedin',
  },
  {
    id: 'x',
    label: 'X (Twitter)',
    handle: '@sofonstech',
    href: APP_CONFIG.SOCIAL.X,
    icon: 'x',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@sofonstech',
    href: APP_CONFIG.SOCIAL.INSTAGRAM,
    icon: 'instagram',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    handle: '@sofonstech',
    href: APP_CONFIG.SOCIAL.YOUTUBE,
    icon: 'youtube',
  },
];

function SocialIcon({ kind, className }: { kind: SocialLinkItem['icon']; className?: string }) {
  if (kind === 'whatsapp') {
    return <MessageCircle className={className} aria-hidden="true" />;
  }
  if (kind === 'linkedin') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.2 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
      </svg>
    );
  }
  if (kind === 'x') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M18.244 2.25H21.552L14.325 10.51L22.827 21.75H16.17L10.956 14.933L4.99 21.75H1.68L9.41 12.915L1.254 2.25H8.08L12.793 8.481L18.244 2.25ZM17.083 19.77H18.916L7.084 4.126H5.117L17.083 19.77Z" />
      </svg>
    );
  }
  if (kind === 'instagram') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.58 7.19C21.35 6.33 20.67 5.65 19.81 5.42C18.25 5 12 5 12 5C12 5 5.75 5 4.19 5.42C3.33 5.65 2.65 6.33 2.42 7.19C2 8.75 2 12 2 12C2 12 2 15.25 2.42 16.81C2.65 17.67 3.33 18.35 4.19 18.58C5.75 19 12 19 12 19C12 19 18.25 19 19.81 18.58C20.67 18.35 21.35 17.67 21.58 16.81C22 15.25 22 12 22 12C22 12 22 8.75 21.58 7.19ZM10 15V9L15.2 12L10 15Z" />
    </svg>
  );
}

export function SocialConnect({ variant = 'grid' }: { variant?: 'grid' | 'compact' }) {
  if (variant === 'compact') {
    return (
      <div className="flex flex-wrap items-center gap-1.5" aria-label="Sofons social media links">
        {socialLinks.map((item) => (
          <a
            key={item.id}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Connect on ${item.label}`}
            title={`${item.label} (${item.handle})`}
            className="lg-glass-input flex h-8 w-8 items-center justify-center rounded-full text-[var(--lg-text-secondary)] transition-all hover:scale-105 hover:text-[var(--lg-accent-primary)]"
          >
            <SocialIcon kind={item.icon} className="h-3.5 w-3.5" />
          </a>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {socialLinks.map((item) => (
        <a
          key={item.id}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            'lg-glass-input group flex items-center justify-between gap-3 px-3.5 py-2.5 transition-all hover:bg-[var(--lg-surface-card-hover)]',
          )}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-[var(--lg-accent-primary-soft)] text-[var(--lg-accent-primary)]">
              <SocialIcon kind={item.icon} className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--lg-text-primary)]">{item.label}</p>
              <p className="truncate font-mono text-[11px] text-[var(--lg-text-muted)]">
                {item.handle}
              </p>
            </div>
          </div>
          <ExternalLink
            className="h-3.5 w-3.5 shrink-0 text-[var(--lg-text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--lg-accent-primary)]"
            aria-hidden="true"
          />
        </a>
      ))}
    </div>
  );
}
