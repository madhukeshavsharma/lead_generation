import {
  ArrowRight,
  Box,
  Layers,
  MessageSquareText,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassButton } from '@/design-system/primitives/GlassButton';
import { clientEnv } from '@/shared/config/env';
import { APP_CONFIG } from '@/shared/contracts/common';

interface GuestExploreModalProps {
  onSignup: () => void;
  onLogin: () => void;
  onClose: () => void;
}

const POST_SIGNUP_CAPABILITIES = [
  {
    icon: Box,
    accentClass: 'from-indigo-500/20 to-violet-600/20 border-indigo-500/30 text-indigo-500',
    title: 'Publish Supplier Catalog',
    description: 'List CAS-indexed APIs, intermediates & chemicals with COA, WHO-GMP & DMF specs.',
  },
  {
    icon: ShoppingBag,
    accentClass: 'from-teal-500/20 to-cyan-600/20 border-teal-500/30 text-teal-500',
    title: 'Post Bulk Buyer RFQs',
    description: 'Broadcast sourcing quantities, incoterms & pharmacopeia grades to verified exporters.',
  },
  {
    icon: Sparkles,
    accentClass: 'from-amber-500/20 to-orange-500/20 border-amber-500/30 text-amber-500',
    title: 'AI Smart Compatibility Matches',
    description: 'Review ranked buyer-supplier pairings with spec alignment and dispatch scores.',
  },
  {
    icon: MessageSquareText,
    accentClass: 'from-emerald-500/20 to-green-600/20 border-emerald-500/30 text-emerald-500',
    title: 'Direct Inquiries & Deal Desk',
    description: 'Chat with partners, unlock verified contacts, and close deals in one workspace.',
  },
];

/** Dedicated Liquid Glass request modal inviting unauthenticated visitors to sign up and unlock full workspace tools. */
export function GuestExploreModal({ onSignup, onLogin, onClose }: GuestExploreModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-explore-title"
      onClick={onClose}
    >
      <div
        className="lg-glass-elevated lg-animate-fade-up relative w-full max-w-xl overflow-hidden p-6 shadow-[var(--lg-shadow-xl)] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle decorative corner glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-[var(--lg-accent-primary)]/18 blur-3xl"
        />

        {/* Top Header */}
        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--lg-radius-sm)] bg-gradient-to-br from-blue-500 via-indigo-500 to-cyan-500 text-white shadow-sm ring-1 ring-white/25">
              <Layers className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold tracking-tight text-[var(--lg-text-primary)]">
                  {clientEnv.appName}
                </p>
                <GlassBadge tone="primary" className="px-2 py-0 text-[10px]">
                  Free Trade Account
                </GlassBadge>
              </div>
              <p className="text-[11px] text-[var(--lg-text-muted)]">{APP_CONFIG.DOMAIN}</p>
            </div>
          </div>

          <GlassButton
            size="sm"
            variant="ghost"
            aria-label="Close explore invitation modal"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </GlassButton>
        </div>

        {/* Hero Copy */}
        <div className="relative mt-5 space-y-1.5">
          <h2
            id="guest-explore-title"
            className="text-xl font-semibold tracking-tight text-[var(--lg-text-primary)] sm:text-2xl"
          >
            Sign up to explore more on Sofons
          </h2>
          <p className="text-xs leading-relaxed text-[var(--lg-text-secondary)] sm:text-sm">
            Public browsing only scratches the surface. Create one verified account to unlock full
            Chemical, API &amp; Pharma buyer and supplier workflows:
          </p>
        </div>

        {/* 2x2 Capability Grid */}
        <div className="relative mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {POST_SIGNUP_CAPABILITIES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-[var(--lg-radius-md)] border border-[var(--lg-border-subtle)] bg-[var(--lg-surface-input)]/75 p-3.5"
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border bg-gradient-to-br ${item.accentClass}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-semibold text-[var(--lg-text-primary)]">{item.title}</p>
                  <p className="text-[11px] leading-relaxed text-[var(--lg-text-secondary)]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Trust strip */}
        <div className="relative mt-4 flex items-center gap-2 rounded-[var(--lg-radius-sm)] border border-[var(--lg-status-success)]/25 bg-[var(--lg-status-success-soft)]/50 px-3.5 py-2 text-xs text-[var(--lg-text-primary)]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--lg-status-success)]" aria-hidden="true" />
          <span>
            Single login supports both <strong>Buyer</strong> and <strong>Supplier</strong> catalogs—no
            separate accounts required.
          </span>
        </div>

        {/* Actions */}
        <div className="relative mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer text-xs font-medium text-[var(--lg-text-muted)] transition hover:text-[var(--lg-text-primary)]"
          >
            Continue browsing for now
          </button>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <GlassButton size="sm" variant="glass" onClick={onLogin}>
              Sign In
            </GlassButton>
            <GlassButton size="md" variant="primary" className="lg-glass-shine" onClick={onSignup}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Sign Up &amp; Explore More</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </GlassButton>
          </div>
        </div>
      </div>
    </div>
  );
}
