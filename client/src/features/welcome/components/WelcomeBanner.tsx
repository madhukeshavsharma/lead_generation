import { ArrowRight, Globe2, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import globalTradeBannerImg from '@/assets/global-trade-banner.jpg';
import { cn } from '@/shared/utils/cn';

interface WelcomeBannerProps {
  isAuthenticated: boolean;
  onNavigate: (to: string) => void;
}

export function WelcomeBanner({ isAuthenticated, onNavigate }: WelcomeBannerProps) {
  const [tradeTarget, setTradeTarget] = useState<'suppliers' | 'buyers'>('suppliers');
  const [searchQuery, setSearchQuery] = useState('');

  const handleBannerSearch = (event: FormEvent) => {
    event.preventDefault();
    onNavigate(isAuthenticated ? '/profile' : '/signup');
  };

  return (
    <section
      aria-label="Global Chemical, API and Pharma Trade Banner"
      className="lg-animate-fade-up relative flex min-h-[440px] items-center overflow-hidden rounded-[var(--lg-radius-lg)] border border-[var(--lg-border-glass)] shadow-[var(--lg-shadow-lg)] sm:min-h-[480px]"
    >
      <img
        src={globalTradeBannerImg}
        alt="Global chemical, API, and pharmaceutical trade corridors"
        className="absolute inset-0 h-full w-full object-cover object-right"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-[#060a14]/95 via-[#070d1b]/82 to-[#070d1b]/20"
      />

      <div className="relative z-10 w-full max-w-3xl space-y-7 p-7 sm:p-12 lg:p-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-sky-200 backdrop-blur-md">
          <Globe2 className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
          <span>Global Chemical, API &amp; Pharma Trade Network</span>
        </div>

        <div className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl xl:leading-[1.1]">
            Source &amp; Supply{' '}
            <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-indigo-300 bg-clip-text text-transparent">
              Chemical, API &amp; Pharma Partners
            </span>
            .
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-slate-200/90 sm:text-base">
            A dedicated B2B portal for WHO-GMP API manufacturers, fine chemical exporters, and
            pharma buyers to list CAS-indexed catalogs, post RFQs, and match regulatory specs.
          </p>
        </div>

        <form
          onSubmit={handleBannerSearch}
          className="rounded-[var(--lg-radius-md)] border border-white/20 bg-slate-950/60 p-2.5 backdrop-blur-xl shadow-xl"
        >
          <div className="mb-2.5 flex items-center gap-1.5 px-1">
            <button
              type="button"
              onClick={() => setTradeTarget('suppliers')}
              className={cn(
                'cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors',
                tradeTarget === 'suppliers'
                  ? 'bg-blue-500 text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white',
              )}
            >
              Search Suppliers
            </button>
            <button
              type="button"
              onClick={() => setTradeTarget('buyers')}
              className={cn(
                'cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors',
                tradeTarget === 'buyers'
                  ? 'bg-blue-500 text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white',
              )}
            >
              Search Buyers
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-300"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label={tradeTarget === 'suppliers' ? 'Search suppliers' : 'Search buyers'}
                placeholder={
                  tradeTarget === 'suppliers'
                    ? 'Search APIs, CAS numbers, intermediates, solvents...'
                    : 'Search active pharma RFQs, chemical bulk demands...'
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-full rounded-[var(--lg-radius-sm)] border border-white/15 bg-white/10 pr-3.5 pl-9 text-[13px] text-white placeholder:text-slate-300/75 focus:border-cyan-300/70 focus:outline-none focus:ring-2 focus:ring-cyan-400/30"
              />
            </div>
            <button
              type="submit"
              className="lg-glass-shine inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[var(--lg-radius-sm)] bg-blue-500 px-4 text-[13px] font-medium text-white shadow-md transition-all hover:bg-blue-400"
            >
              <span>{tradeTarget === 'suppliers' ? 'Find Suppliers' : 'Find Buyers'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
