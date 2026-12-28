import { Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge, Card, SectionHeader } from '@/components/ui';
import { FREEZES_PER_MONTH, FULL_DAY_MULTIPLIER, MAX_FREEZES, MIN_ENTRIES_TODAY, XP, xpToReachLevel } from '@/lib/store';
import type { Stat } from '@/lib/types';

const { strength, conditioning, problem } = XP;

const ROWS: readonly { action: string; stat: Stat; xp: string }[] = [
  { action: 'Daily basic ticked', stat: 'VIT', xp: `${XP.habit}` },
  { action: 'All basics done for the day', stat: 'VIT', xp: `+${XP.allHabits} bonus` },
  { action: 'Body weight logged', stat: 'VIT', xp: `${XP.bodyWeight}` },
  { action: 'First food logged of the day', stat: 'VIT', xp: `${XP.foodLogged}` },
  { action: `Calorie target hit (today counts from ${MIN_ENTRIES_TODAY} entries)`, stat: 'STR', xp: `${XP.calorieTarget}` },
  { action: 'Protein target reached', stat: 'STR', xp: `${XP.proteinTarget}` },
  { action: 'Supplement ticked', stat: 'STR', xp: `${XP.nutritionCheck}` },
  { action: 'Strength session', stat: 'STR', xp: `${strength.base} + ${strength.perSet} per set (max +${strength.cap})` },
  {
    action: 'Conditioning or sport session', stat: 'STR',
    xp: `${conditioning.base} + ${conditioning.perDrill} per drill (max +${conditioning.cap})`,
  },
  { action: 'DSA problem: Easy / Medium / Hard', stat: 'INT', xp: `${problem.Easy} / ${problem.Medium} / ${problem.Hard}` },
  { action: 'DSA revision', stat: 'INT', xp: `${XP.review}` },
  { action: 'Syllabus topic completed', stat: 'INT', xp: `${XP.topic}` },
  { action: 'Boss defeated (all topics done)', stat: 'INT', xp: `+${XP.boss} bonus` },
  { action: 'Exam marks entered', stat: 'INT', xp: `${XP.marks}` },
  { action: 'Interest milestone', stat: 'CRAFT', xp: `You choose (usually ${XP.milestoneDefault})` },
  { action: 'Track completed', stat: 'CRAFT', xp: `+${XP.track} bonus` },
];

const LEVELS = [2, 3, 4, 5, 10];

function Rule({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted">{children}</p>
    </div>
  );
}

export function AboutXpCard() {
  return (
    <Card>
      <SectionHeader title="How XP works" icon={Info} tone="CRAFT" />
      <div className="grid gap-4 md:grid-cols-2">
        <Rule title="Daily multiplier">
          Finish every basic and all INT, STR and CRAFT XP from that day counts {FULL_DAY_MULTIPLIER}×, including what you
          earned earlier. VIT XP is not multiplied.
        </Rule>
        <Rule title="Streak and freezes">
          Your streak counts days with every basic done. You get {FREEZES_PER_MONTH} freezes on your first visit each month
          and can hold {MAX_FREEZES}. A missed day uses one automatically to save your streak.
        </Rule>
        <Rule title="Levels">
          Each level takes more XP than the last. Total needed:{' '}
          {LEVELS.map((level) => `level ${level} at ${xpToReachLevel(level).toLocaleString('en-US')}`).join(', ')}. Each stat
          levels up the same way.
        </Rule>
        <Rule title="Always in sync">
          XP is worked out from your logs, so undoing or deleting an entry also takes back its XP.
        </Rule>
      </div>
      <table className="mt-5 w-full text-sm">
        <thead>
          <tr className="text-left text-muted">
            <th scope="col" className="pb-2 pr-3 font-normal">Action</th>
            <th scope="col" className="pb-2 pr-3 font-normal">Stat</th>
            <th scope="col" className="pb-2 text-right font-normal">XP</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.action} className="border-t border-line">
              <th scope="row" className="py-2 pr-3 text-left font-normal">{row.action}</th>
              <td className="py-2 pr-3"><Badge tone={row.stat}>{row.stat}</Badge></td>
              <td className="tabular py-2 text-right">{row.xp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
