'use client';

import { Pencil, Plus, Sparkles, Trash2, Trophy } from 'lucide-react';
import { useId, useState } from 'react';
import {
  Badge, Button, Card, CheckRow, ConfirmDialog, EmptyState, IconButton, Modal, SectionHeader,
} from '@/components/ui';
import { XP, formatDate, trackProgress, useGame, useStudentOs } from '@/lib/store';
import type { InterestTrack, Milestone } from '@/lib/types';
import { FormFooter, MultiplierBadge } from './shared';
import { MilestoneForm, TrackForm } from './TrackForms';

type Dialog =
  | { kind: 'track'; track?: InterestTrack }
  | { kind: 'deleteTrack'; track: InterestTrack }
  | { kind: 'milestone'; track: InterestTrack; milestone?: Milestone }
  | { kind: 'deleteMilestone'; track: InterestTrack; milestone: Milestone };

export function InterestsBoard() {
  const { db, actions } = useStudentOs();
  const { multiplier } = useGame();
  const formId = useId();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);
  const addButton = (
    <Button variant="primary" tone="CRAFT" icon={Plus} onClick={() => setDialog({ kind: 'track' })}>New track</Button>
  );
  const editingExisting = dialog?.kind === 'track' ? dialog.track : dialog?.kind === 'milestone' ? dialog.milestone : undefined;

  return (
    <div className="space-y-4">
      {db.tracks.length === 0 ? (
        <Card>
          <EmptyState
            icon={Sparkles}
            title="No interests yet"
            description={`Add a side project or hobby, split it into milestones, and earn CRAFT XP for each one. Finishing a track adds ${XP.track} XP.`}
            action={addButton}
          />
        </Card>
      ) : (
        <>
          <SectionHeader
            title="Interests & side projects" icon={Sparkles} tone="CRAFT" action={addButton}
            subtitle={multiplier > 1 && <MultiplierBadge multiplier={multiplier} />}
          />
          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {db.tracks.map((track) => (
              <TrackCard
                key={track.id} track={track} onDialog={setDialog}
                onToggle={(milestoneId, done) => actions.toggleMilestone({ trackId: track.id, milestoneId, done })}
              />
            ))}
          </div>
        </>
      )}

      <Modal
        open={dialog?.kind === 'track' || dialog?.kind === 'milestone'}
        onClose={close}
        title={`${editingExisting ? 'Edit' : 'New'} ${dialog?.kind === 'milestone' ? 'milestone' : 'track'}`}
        closeOnBackdrop={false}
        footer={<FormFooter formId={formId} tone="CRAFT" onCancel={close} submitLabel={editingExisting ? 'Save changes' : 'Add'} />}
      >
        {dialog?.kind === 'track' && <TrackForm formId={formId} track={dialog.track} onDone={close} />}
        {dialog?.kind === 'milestone' && (
          <MilestoneForm
            formId={formId} trackId={dialog.track.id} milestone={dialog.milestone} onDone={close}
            onDelete={() => {
              if (dialog.milestone) setDialog({ kind: 'deleteMilestone', track: dialog.track, milestone: dialog.milestone });
            }}
          />
        )}
      </Modal>
      <ConfirmDialog
        open={dialog?.kind === 'deleteTrack' || dialog?.kind === 'deleteMilestone'}
        onClose={close}
        onConfirm={() => {
          if (dialog?.kind === 'deleteTrack') actions.deleteTrack({ id: dialog.track.id });
          if (dialog?.kind === 'deleteMilestone')
            actions.deleteMilestone({ trackId: dialog.track.id, milestoneId: dialog.milestone.id });
        }}
        title={dialog?.kind === 'deleteMilestone' ? 'Delete this milestone?' : 'Delete this track?'}
        description={
          dialog?.kind === 'deleteMilestone'
            ? `“${dialog.milestone.title}” and any XP it earned will be removed.`
            : `“${dialog?.track?.name}”, its milestones and the XP they earned will be removed.`
        }
        confirmLabel={dialog?.kind === 'deleteMilestone' ? 'Delete milestone' : 'Delete track'}
      />
    </div>
  );
}

interface TrackCardProps {
  track: InterestTrack;
  onDialog: (dialog: Dialog) => void;
  onToggle: (milestoneId: string, done: boolean) => void;
}

function TrackCard({ track, onDialog, onToggle }: TrackCardProps) {
  const { done, total, percent, complete } = trackProgress(track);
  return (
    <Card tone={complete ? 'CRAFT' : undefined} aria-label={track.name}>
      <div className="flex items-center gap-2">
        <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ backgroundColor: track.color }} />
        <h3 className="min-w-0 flex-1 font-semibold wrap-anywhere">{track.name}</h3>
        <IconButton icon={Pencil} label={`Edit ${track.name}`} onClick={() => onDialog({ kind: 'track', track })} />
        <IconButton
          icon={Trash2} label={`Delete ${track.name}`} onClick={() => onDialog({ kind: 'deleteTrack', track })}
        />
      </div>

      {/* The kit's ProgressBar only takes stat tones; this one uses the track's own colour. */}
      <div
        role="progressbar" aria-label={`${track.name} progress`} aria-valuemin={0} aria-valuemax={100}
        aria-valuenow={Math.round(percent)} aria-valuetext={`${done} of ${total} milestones`}
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-raised"
      >
        <div
          className="h-full rounded-full transition-[width] duration-300"
          style={{ width: `${percent}%`, backgroundColor: track.color }}
        />
      </div>
      <div className="mt-2 flex min-h-6 flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <span className="tabular">{done} of {total} milestones</span>
        {complete
          ? <Badge tone="CRAFT" icon={Trophy}>Completed · +{XP.track} XP bonus</Badge>
          : <span className="text-xs">+{XP.track} XP for finishing</span>}
      </div>

      {total > 0 && (
        <ul className="-mx-3 mt-2">
          {track.milestones.map((m) => (
            <li key={m.id} className="flex items-center">
              <CheckRow
                plain tone="CRAFT" className="flex-1" checked={Boolean(m.doneOn)}
                onCheckedChange={(checked) => onToggle(m.id, checked)}
                label={<span className="wrap-anywhere">{m.title}</span>}
                description={m.doneOn && `Done ${formatDate(m.doneOn)}`} trailing={`+${m.xp} XP`}
              />
              <IconButton
                icon={Pencil} label={`Edit ${m.title}`}
                onClick={() => onDialog({ kind: 'milestone', track, milestone: m })}
              />
            </li>
          ))}
        </ul>
      )}
      <Button variant="ghost" icon={Plus} className="-ml-3.5 mt-1" onClick={() => onDialog({ kind: 'milestone', track })}>
        Add milestone
      </Button>
    </Card>
  );
}
