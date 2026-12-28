import { Plus, Star, Trash2 } from 'lucide-react';
import { Card, cx, IconButton, SectionHeader } from '@/components/ui';
import { sumFoods, type NutritionDay } from '@/lib/store';
import type { FavouriteFood, FoodEntry, Meal } from '@/lib/types';
import { formatNumber } from '../session-draft';
import { isSameFood, macroLine, MEALS } from './meals';

export interface FoodLogProps {
  day: NutritionDay;
  favourites: FavouriteFood[];
  onAdd: (meal: Meal) => void;
  onEdit: (food: FoodEntry) => void;
  onDelete: (food: FoodEntry) => void;
  onToggleFavourite: (food: FoodEntry, favourite: FavouriteFood | undefined) => void;
}

export function FoodLog({ day, favourites, onAdd, onEdit, onDelete, onToggleFavourite }: FoodLogProps) {
  return (
    <Card>
      <SectionHeader title="Food log" subtitle="Numbers are the estimates you enter, not measurements." />
      <div className="divide-y divide-line">
        {MEALS.map((meal) => {
          const foods = day.entries.filter((f) => f.meal === meal.value);
          return (
            <section key={meal.value} aria-label={meal.label} className="py-2">
              <div className="flex items-center gap-2">
                <h3 className="flex-1 text-sm font-semibold">{meal.label}</h3>
                {foods.length > 0 && <span className="tabular text-sm text-muted">{formatNumber(sumFoods(foods).kcal)} kcal</span>}
                <IconButton icon={Plus} label={`Add food to ${meal.label.toLowerCase()}`} onClick={() => onAdd(meal.value)} />
              </div>
              <ul>
                {foods.map((f) => {
                  const favourite = favourites.find((x) => isSameFood(x, f));
                  return (
                    <li key={f.id} className="flex items-center">
                      <button
                        type="button" onClick={() => onEdit(f)}
                        className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-lg py-1.5 text-left hover:bg-raised"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm"><span className="sr-only">Edit </span>{f.name}</span>
                          {f.portion && <span className="block truncate text-xs text-muted">{f.portion}</span>}
                          <span className="tabular block truncate text-xs text-faint">{macroLine(f)}</span>
                        </span>
                        <span className="tabular shrink-0 text-sm">{formatNumber(f.kcal)}<span className="sr-only"> kcal</span></span>
                      </button>
                      <IconButton
                        icon={Star} aria-pressed={Boolean(favourite)} label={`Favourite: ${f.name}`}
                        className={cx(favourite && '[&_svg]:fill-amber [&_svg]:text-amber')}
                        onClick={() => onToggleFavourite(f, favourite)}
                      />
                      <IconButton icon={Trash2} label={`Delete ${f.name}`} onClick={() => onDelete(f)} />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </Card>
  );
}
