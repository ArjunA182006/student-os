'use client';

import { ChevronLeft, ChevronRight, Pencil, Plus, Target, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, EmptyState, IconButton, Modal, SectionHeader } from '@/components/ui';
import {
  addDays, daysBetween, formatDate, mealForTime, nowTime, nutritionDay, relativeDay, weightForDate, type Actions,
} from '@/lib/store';
import type { BodyProfile, Database, FavouriteFood, FoodEntry, ISODate, Meal, NutritionFacts } from '@/lib/types';
import { formatNumber } from '../session-draft';
import { useConfirm } from '../useConfirm';
import { DaySummary } from './DaySummary';
import { FoodForm } from './FoodForm';
import { FoodLog } from './FoodLog';
import { isSameFood, macroLine } from './meals';
import { ProfileForm } from './ProfileForm';
import { QuickAdd } from './QuickAdd';
import { Supplements } from './Supplements';
import { WeekChart } from './WeekChart';

type FoodSheet =
  | { type: 'add'; meal: Meal }
  | { type: 'edit'; food: FoodEntry }
  | { type: 'favourite'; food: FavouriteFood | null };
const SHEET_TITLE = { add: 'Add food', edit: 'Edit food', favourite: 'Favourite food' };

interface Notice {
  text: string;
  undo?: () => void;
}

export function NutritionTab({ db, today, actions }: { db: Database; today: ISODate; actions: Actions }) {
  // null follows today, also past midnight.
  const [picked, setPicked] = useState<ISODate | null>(null);
  const [sheet, setSheet] = useState<FoodSheet | null>(null);
  const [open, setOpen] = useState<'profile' | 'favourites' | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirm, confirmDialog] = useConfirm();

  const date = picked ?? today;
  const day = nutritionDay(db, date);
  const weightKg = weightForDate(db.bodyWeights, today);
  const goTo = (d: ISODate) => {
    setPicked(d < today ? d : null);
    setNotice(null);
  };
  const saveProfile = (profile: BodyProfile, kg: number | null) => {
    if (kg !== null) actions.logBodyWeight({ kg });
    actions.setProfile({ profile });
    setOpen(null);
  };
  const saveFood = (facts: NutritionFacts, extra: { meal: Meal | undefined; favourite: boolean }) => {
    if (sheet?.type === 'edit') actions.updateFood({ id: sheet.food.id, ...facts, meal: extra.meal ?? sheet.food.meal });
    else if (sheet?.type === 'favourite') {
      if (sheet.food) actions.updateFavourite({ id: sheet.food.id, ...facts });
      else actions.addFavourite(facts);
    } else {
      actions.addFood({ ...facts, date, meal: extra.meal });
      const typed = { ...facts, name: facts.name.trim(), portion: facts.portion.trim() };
      if (extra.favourite && !db.favourites.some((f) => isSameFood(f, typed))) actions.addFavourite(typed);
    }
    setSheet(null);
  };
  const deleteFood = (food: FoodEntry) => {
    actions.deleteFood({ id: food.id });
    setNotice({ text: `Deleted ${food.name}.`, undo: () => actions.addFood(food) });
  };

  return (
    <div className="space-y-4">
      <DateStepper date={date} today={today} onChange={goTo} />

      {day.target ? (
        <DaySummary day={day} target={day.target} onEditTargets={() => setOpen('profile')} />
      ) : (
        <Card tone="STR">
          <SectionHeader
            title="Set your calorie target" icon={Target} tone="STR"
            subtitle="Check these starting values. The target rises by itself on days you train."
          />
          <ProfileForm profile={db.profile} weightKg={weightKg} today={today} onSave={saveProfile} />
        </Card>
      )}

      <Button
        variant="primary" tone="STR" icon={Plus} fullWidth
        onClick={() => setSheet({ type: 'add', meal: mealForTime(nowTime()) })}
      >
        Add food
      </Button>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <FoodLog
          day={day} favourites={db.favourites} onAdd={(meal) => setSheet({ type: 'add', meal })}
          onEdit={(food) => setSheet({ type: 'edit', food })} onDelete={deleteFood}
          onToggleFavourite={(food, favourite) => {
            if (!favourite) return actions.favouriteFromFood({ foodId: food.id });
            actions.deleteFavourite({ id: favourite.id });
            setNotice({ text: `${food.name} is no longer a favourite.`, undo: () => actions.addFavourite(favourite) });
          }}
        />
        <div className="min-w-0 space-y-4">
          <QuickAdd
            db={db} date={date} actions={actions} onLogged={(text, undo) => setNotice({ text, undo })} onManage={() => setOpen('favourites')}
          />
          <Supplements db={db} date={date} actions={actions} />
          <WeekChart db={db} date={date} />
        </div>
      </div>

      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(var(--nav-height)+0.5rem)] z-20 flex justify-center md:bottom-6"
      >
        {notice && (
          <div className="pointer-events-auto flex max-w-full items-center gap-1 surface-floating rounded-group bg-raised p-1 pl-4 text-sm">
            <span className="min-w-0 break-words py-2">{notice.text}</span>
            {notice.undo && (
              <Button
                variant="ghost" className="px-3! text-int!"
                onClick={() => {
                  notice.undo?.();
                  setNotice(null);
                }}
              >
                Undo
              </Button>
            )}
            <IconButton icon={X} label="Dismiss" onClick={() => setNotice(null)} />
          </div>
        )}
      </div>

      <Modal open={open === 'profile'} onClose={() => setOpen(null)} title="Calorie targets" closeOnBackdrop={false}>
        <ProfileForm profile={db.profile} weightKg={weightKg} today={today} onSave={saveProfile} onCancel={() => setOpen(null)} />
      </Modal>

      <Modal open={open === 'favourites'} onClose={() => setOpen(null)} title="Favourites">
        {!db.favourites.length && (
          <EmptyState title="No favourites yet" description="Add the foods you eat often, or star one in the food log." className="py-4" />
        )}
        <ul className="divide-y divide-line">
          {db.favourites.map((f) => (
            <li key={f.id} className="flex items-center py-1">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{f.name}</p>
                <p className="tabular truncate text-xs text-muted">
                  {[f.portion, `${formatNumber(f.kcal)} kcal`, macroLine(f)].filter(Boolean).join(' · ')}
                </p>
              </div>
              <IconButton icon={Pencil} label={`Edit ${f.name}`} onClick={() => setSheet({ type: 'favourite', food: f })} />
              <IconButton
                icon={Trash2} label={`Delete ${f.name}`}
                onClick={() => confirm({
                  title: `Delete ${f.name}?`, description: 'It leaves your favourites. Days you logged it stay as they are.',
                  confirmLabel: 'Delete', onConfirm: () => actions.deleteFavourite({ id: f.id }),
                })}
              />
            </li>
          ))}
        </ul>
        <Button icon={Plus} fullWidth className="mt-3" onClick={() => setSheet({ type: 'favourite', food: null })}>Add favourite</Button>
      </Modal>

      <Modal open={sheet !== null} onClose={() => setSheet(null)} title={sheet ? SHEET_TITLE[sheet.type] : ''} closeOnBackdrop={false}>
        {sheet && (
          <FoodForm
            initial={sheet.type === 'add' ? undefined : (sheet.food ?? undefined)}
            initialMeal={sheet.type === 'add' ? sheet.meal : sheet.type === 'edit' ? sheet.food.meal : undefined}
            allowFavourite={sheet.type === 'add'} submitLabel={sheet.type === 'add' ? 'Add' : 'Save'}
            onSubmit={saveFood} onCancel={() => setSheet(null)}
          />
        )}
      </Modal>
      {confirmDialog}
    </div>
  );
}

function DateStepper({ date, today, onChange }: { date: ISODate; today: ISODate; onChange: (d: ISODate) => void }) {
  const ago = daysBetween(date, today);
  const full = formatDate(date, { weekday: 'short', day: 'numeric', month: 'short' });
  return (
    <div className="flex items-center gap-2">
      <IconButton icon={ChevronLeft} variant="secondary" label="Previous day" onClick={() => onChange(addDays(date, -1))} />
      <p aria-live="polite" className="min-w-0 flex-1 text-center">
        <span className="font-semibold">{ago < 2 ? relativeDay(date, today) : full}</span>
        <span className="block text-xs text-muted">{ago < 2 ? full : relativeDay(date, today)}</span>
      </p>
      {ago > 1 && <Button className="px-3!" onClick={() => onChange(today)}>Today</Button>}
      <IconButton icon={ChevronRight} variant="secondary" label="Next day" disabled={ago === 0} onClick={() => onChange(addDays(date, 1))} />
    </div>
  );
}
