import { useEffect, useRef, useState } from 'react';
import { Sprout } from 'lucide-react';
import { createUuid, gardenApi, type PlantMilestone } from '../../lib/gardenApi';

const milestoneDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export function PlantMilestones({ plantId, canRecord, canSave }: { plantId: string; canRecord: boolean; canSave: boolean }) {
  const [entries, setEntries] = useState<PlantMilestone[]>();
  const [listError, setListError] = useState(false);
  const [readAttempt, setReadAttempt] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [notice, setNotice] = useState('');
  const pending = useRef<AbortController | null>(null);
  const requestId = useRef<string | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    void gardenApi.milestones(plantId, controller.signal).then((list) => {
      if (!controller.signal.aborted) setEntries(list);
    }).catch(() => {
      if (!controller.signal.aborted) setListError(true);
    });
    return () => controller.abort();
  }, [plantId, readAttempt]);

  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (confirming) confirm.current?.focus();
  }, [confirming]);

  function cancel() {
    setConfirming(false);
    setSaveError(false);
    // A failed reply can follow a committed save. Keep the ID for retry.
    trigger.current?.focus();
  }

  async function save() {
    if (!canRecord || !canSave || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    requestId.current ??= createUuid();
    setSaving(true);
    setSaveError(false);
    try {
      const entry = await gardenApi.recordMilestone(plantId, requestId.current, controller.signal);
      if (controller.signal.aborted) return;
      setEntries((list) => [entry, ...(list ?? []).filter(({ id }) => id !== entry.id)]);
      requestId.current = null;
      setNotice('New leaf recorded.');
      setConfirming(false);
      trigger.current?.focus();
    } catch {
      if (!controller.signal.aborted) setSaveError(true);
    } finally {
      pending.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  if (!canRecord && !listError && !entries?.length) return null;

  return (
    <div className="petey-stack plant-milestones">
      <h3 className="petey-card-title">Growth milestones</h3>
      {listError ? (
        <p role="alert" className="petey-body-muted">
          Growth milestones are unavailable.{' '}
          <button className="hs-btn-ghost" type="button" onClick={() => {
            setListError(false);
            setReadAttempt((attempt) => attempt + 1);
          }}>Retry</button>
        </p>
      ) : entries ? (
        entries.length ? (
          <ol className="dock-history-list">
            {entries.map(({ id, occurred_at }) => (
              <li key={id}>
                <span>New leaf · Owner reported</span>
                <time dateTime={occurred_at}>{milestoneDate.format(new Date(occurred_at))}</time>
              </li>
            ))}
          </ol>
        ) : <p className="petey-body-muted">No growth milestones recorded yet.</p>
      ) : <p role="status" className="petey-body-muted">Loading growth milestones…</p>}
      {canRecord && <div>
        <button ref={trigger} type="button" className="hs-btn-subtle"
          disabled={!canSave || !entries} aria-expanded={confirming} onClick={() => {
            setNotice('');
            setConfirming(true);
          }}><Sprout className="h-4 w-4" aria-hidden="true" /> Record a new leaf</button>
      </div>}
      {canRecord && confirming && (
        <div className="petey-stack" onKeyDown={(event) => {
          if (event.key === 'Escape' && !saving) cancel();
        }}>
          <p className="petey-body-muted">Did you see a new leaf on this plant?</p>
          <div className="hs-action-inline">
            <button ref={confirm} type="button" className="hs-btn-primary"
              aria-disabled={!canSave || saving} onClick={() => void save()}>
              {saving ? 'Saving…' : 'Save new leaf'}
            </button>
            <button type="button" className="hs-btn-ghost" disabled={saving} onClick={cancel}>Cancel</button>
          </div>
          {saveError && <p role="alert">Couldn’t save the new leaf. Try again.</p>}
        </div>
      )}
      <p role="status" className="petey-body-muted">{notice}</p>
    </div>
  );
}
