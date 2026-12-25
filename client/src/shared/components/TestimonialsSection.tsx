import { Quote, Star } from 'lucide-react';
import { GlassBadge } from '@/design-system/primitives/GlassBadge';
import { GlassCard } from '@/design-system/primitives/GlassCard';
import { useRevealOnScroll } from '@/shared/hooks/useRevealOnScroll';
import { cn } from '@/shared/utils/cn';

export interface TestimonialItem {
  id: string;
  quote: string;
  author: string;
  role: string;
  company: string;
  location: string;
  tag: string;
  rating?: number;
}

const defaultTestimonials: TestimonialItem[] = [
  {
    id: 't1',
    quote:
      'Sofons lets our formulation procurement team post exact CAS numbers, USP/EP grades, and CEP requirements to connect directly with WHO-GMP API manufacturers.',
    author: 'Dr. Rohan Kulkarni',
    role: 'VP of API Sourcing',
    company: 'MedChem Formulations Pvt Ltd',
    location: 'Bengaluru, India',
    tag: 'Pharma Buyer',
    rating: 5,
  },
  {
    id: 't2',
    quote:
      'Publishing our APIs, chiral intermediates, and tiered $/kg batch MOQs took minutes. Qualified global pharma buyers now discover our DMF-ready molecules directly.',
    author: 'Meera Nair',
    role: 'Director of Global Exports',
    company: 'AuroSynth Chemicals & APIs',
    location: 'Hyderabad, India',
    tag: 'API Manufacturer',
    rating: 5,
  },
  {
    id: 't3',
    quote:
      'Having both buying and supplying in one account fits our fine-chemical business perfectly—we procure KSMs and solvents while supplying finished excipients globally.',
    author: 'Daniel Lindqvist',
    role: 'Managing Partner',
    company: 'Nordic Pharma Intermediates AB',
    location: 'Uppsala, Sweden',
    tag: 'Chemical & API Partner',
    rating: 5,
  },
];

interface TestimonialsSectionProps {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  items?: TestimonialItem[];
  columns?: 2 | 3;
  className?: string;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function TestimonialsSection({
  eyebrow = 'Trusted By Pharma & Chemical Teams',
  title = 'What chemical & pharma partners say about Sofons',
  subtitle = 'Feedback from API manufacturers, chemical suppliers, and pharmaceutical buyers using the unified workspace.',
  items = defaultTestimonials,
  columns = 3,
  className,
}: TestimonialsSectionProps) {
  const [setRevealNode, visible] = useRevealOnScroll<HTMLElement>();

  return (
    <section
      ref={setRevealNode}
      aria-label="Customer Testimonials"
      className={cn('lg-reveal space-y-6', visible && 'lg-reveal-visible', className)}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--lg-accent-primary)]">
            {eyebrow}
          </p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[var(--lg-text-primary)] sm:text-2xl">
            {title}
          </h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-[var(--lg-text-secondary)]">
          {subtitle}
        </p>
      </div>

      <div
        className={cn(
          'grid grid-cols-1 gap-5',
          columns === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3',
        )}
      >
        {items.map((item) => {
          const stars = Math.min(5, Math.max(1, item.rating ?? 5));
          return (
            <GlassCard
              key={item.id}
              interactive
              className="flex flex-col justify-between p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex items-center gap-0.5 text-[var(--lg-status-warning)]"
                    aria-label={`${stars} out of 5 stars`}
                  >
                    {Array.from({ length: stars }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <Quote
                    className="h-4 w-4 text-[var(--lg-accent-primary)] opacity-60"
                    aria-hidden="true"
                  />
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[var(--lg-text-secondary)]">
                  &ldquo;{item.quote}&rdquo;
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--lg-border-subtle)] pt-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--lg-accent-primary)] to-[var(--lg-accent-supplier)] text-xs font-semibold text-white">
                    {getInitials(item.author)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--lg-text-primary)]">
                      {item.author}
                    </p>
                    <p className="truncate text-[11px] text-[var(--lg-text-muted)]">
                      {item.role}, {item.company}
                    </p>
                  </div>
                </div>
                <GlassBadge tone="neutral" className="shrink-0">
                  {item.tag}
                </GlassBadge>
              </div>
            </GlassCard>
          );
        })}
      </div>
    </section>
  );
}
