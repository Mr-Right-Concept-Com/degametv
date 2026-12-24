import { Link } from "@/lib/routing/router-compat";
import { MainLayout } from '@/components/layout/MainLayout';
import { Button } from '@/components/ui/button';
import { Globe, Ticket, Tv2, BarChart3, ShieldCheck, Bell, Check } from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';

const pillars = [
  { icon: Globe, title: 'Global Reach', desc: 'Build an audience across regions with configurable discovery, access and territory controls.' },
  { icon: Ticket, title: 'Flexible Access', desc: 'Connect ticketed events, memberships and paid content through DeGame’s canonical commerce and access workflows.' },
  { icon: Tv2, title: 'Live & On-demand', desc: 'Bring live experiences, premieres, replays and on-demand content into one creator-led destination.' },
  { icon: BarChart3, title: 'Creator Insights', desc: 'Understand audience activity and earnings through platform-derived analytics with clear provenance.' },
  { icon: ShieldCheck, title: 'Rights & Security', desc: 'Protect content with server-authorized playback, rights declarations and access controls.' },
  { icon: Bell, title: 'Community & Engagement', desc: 'Bring followers, event chat, polls, reactions and notifications together around your work.' },
];

const advantages = [
  'One DeGame identity across viewing and creator workflows',
  'Creator and business Pages with team-aware roles',
  'Live and on-demand experiences with ticketed access',
  'Optional external destinations through connected provider integrations',
];

export default function Producers() {
  usePageTitle('For Creators — Build Your Audience on DeGame');

  return (
    <MainLayout>
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-20 bg-[url(https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1800&auto=format&fit=crop)] bg-cover bg-center opacity-20" /><div className="absolute inset-0 -z-10 bg-gradient-to-br from-background via-background/95 to-primary/20" />
        <div className="container relative mx-auto px-5 py-20 sm:py-28">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold tracking-widest text-primary uppercase mb-3">For Creators & Organisations</p>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-tight mb-5">
              Build your audience. <span className="text-primary">Bring your experiences to life.</span>
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground mb-8 max-w-2xl">
              Create a home for your work, host live experiences, publish content and build community — in one connected platform.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full">
                <Link to="/creator/onboarding">Start with DeGame Studio</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-full">
                <Link to="/live">Explore Live</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Six Pillars */}
      <section className="container mx-auto px-5 py-16">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2 text-center">We've got you covered</h2>
        <p className="text-sm text-muted-foreground text-center mb-10 max-w-xl mx-auto">
          Connected tools for creators, organisers and teams — in one place.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {pillars.map((p) => (
            <div key={p.title} className="rounded-[1.6rem] p-6 sm:p-7 bg-card/90 border border-border/70 shadow-sm hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl transition-all">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                <p.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-bold text-base mb-1.5">{p.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Advantages */}
      <section className="container mx-auto px-5 py-16">
        <div className="max-w-3xl mx-auto bg-gradient-to-br from-card to-primary/10 border border-border/70 rounded-[2rem] p-8 sm:p-12 text-center shadow-lg">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">The DeGame Advantage</h2>
          <p className="text-sm text-muted-foreground mb-8">One connected identity and audience foundation for everything you create.</p>
          <ul className="space-y-3 max-w-md mx-auto text-left">
            {advantages.map((a) => (
              <li key={a} className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Check className="w-3 h-3 text-primary" />
                </div>
                <span className="text-sm">{a}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <Button asChild size="lg" className="rounded-full">
              <Link to="/creator/onboarding">Start Creator Onboarding</Link>
            </Button>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
