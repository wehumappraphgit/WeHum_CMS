import { ProgramsPage } from './Page';
import { EmptyState } from '../../ui/States';
import { PageHeader } from '../../ui/PageHeader';

/** Flip to true when Programs launch (tests flip it to drive the editor). */
export const programsInApp = { shown: false };

/** Programs are not part of the launch: the editor (Page.tsx) stays in the code but is not routed, so nothing can be published by mistake. */
export function ProgramsSoonPage() {
  if (programsInApp.shown) return <ProgramsPage />;
  return (
    <>
      <PageHeader title="Programs" subtitle="Multi-day programs, one meditation unlocks per day." />
      <EmptyState title="Coming soon" description="Programs are a future feature and are not in the app yet. Nothing can be created or published here until they launch." />
    </>
  );
}
