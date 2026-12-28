'use client';

import { AboutXpCard } from '@/components/settings/AboutXpCard';
import { DataCard } from '@/components/settings/DataCard';
import { GradingScaleCard } from '@/components/settings/GradingScaleCard';
import { ProfileCard } from '@/components/settings/ProfileCard';
import { PageHeader, PageSkeleton } from '@/components/ui';
import { useStudentOs } from '@/lib/store';

export default function SettingsPage() {
  const { ready } = useStudentOs();
  if (!ready) return <PageSkeleton title="Settings" />;

  return (
    <div className="space-y-4">
      <PageHeader title="Settings" />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <ProfileCard />
          <DataCard />
        </div>
        <GradingScaleCard />
      </div>
      <AboutXpCard />
    </div>
  );
}
