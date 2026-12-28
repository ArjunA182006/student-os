'use client';

import { Star } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, SectionHeader, Select } from '@/components/ui';
import { newId, recentFoods, type Actions } from '@/lib/store';
import type { Database, ISODate, Meal, NutritionFacts } from '@/lib/types';
import { formatNumber } from '../session-draft';
import { isSameFood, MEALS } from './meals';

const RECENT = 8;
const TARGETS = [{ value: 'auto', label: 'By time of day' }, ...MEALS] as const;

export function QuickAdd({
  db, date, actions, onLogged, onManage,
}: { db: Database; date: ISODate; actions: Actions; onLogged: (message: string, undo: () => void) => void; onManage: () => void }) {
  const [into, setInto] = useState<'auto' | Meal>('auto');
  const meal = into === 'auto' ? undefined : into;
  const recent = recentFoods(db, RECENT + db.favourites.length)
    .filter((f) => !db.favourites.some((fav) => isSameFood(fav, f)))
    .slice(0, RECENT)
    // Not newest first: logging one would move the buttons, and a second tap would hit another food.
    .sort((a, b) => a.name.localeCompare(b.name));
  const logged = (f: NutritionFacts, id: string) =>
    onLogged(`Logged ${f.name}, ${formatNumber(f.kcal)} kcal.`, () => actions.deleteFood({ id }));

  return (
    <Card>
      <SectionHeader
        title="Log again" subtitle="One tap adds the food to this day." icon={Star} tone="amber"
        action={<Button variant="ghost" className="px-3!" onClick={onManage}>Manage<span className="sr-only"> favourites</span></Button>}
      />
      <Select label="Add to" value={into} onValueChange={setInto} options={TARGETS} className="mb-4 max-w-52" />
      <h3 className="mb-2 text-sm text-muted">Favourites</h3>
      {db.favourites.length ? (
        <FoodChips
          foods={db.favourites}
          onPick={(f) => {
            const id = newId();
            actions.logFavourite({ favouriteId: f.id, id, date, meal });
            logged(f, id);
          }}
        />
      ) : (
        <p className="text-sm text-faint">Tap the star on a logged food to keep it here.</p>
      )}
      {recent.length > 0 && (
        <>
          <h3 className="mb-2 mt-4 text-sm text-muted">Recent</h3>
          <FoodChips
            foods={recent}
            onPick={(f) => {
              const id = newId();
              actions.relogFood({ foodId: f.id, id, date, meal });
              logged(f, id);
            }}
          />
        </>
      )}
    </Card>
  );
}

function FoodChips<T extends NutritionFacts & { id: string }>({ foods, onPick }: { foods: T[]; onPick: (food: T) => void }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {foods.map((f) => (
        <li key={`${f.name}|${f.portion}`} className="min-w-0 max-w-full">
          <button
            type="button" onClick={() => onPick(f)}
            className="min-h-12 max-w-full rounded-control border border-line-strong bg-raised px-3 py-1.5 text-left transition-colors hover:border-muted"
          >
            <span className="block truncate text-sm font-medium"><span className="sr-only">Log </span>{f.name}</span>
            <span className="tabular block truncate text-xs text-muted">
              {formatNumber(f.kcal)} kcal{f.portion && ` · ${f.portion}`}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
