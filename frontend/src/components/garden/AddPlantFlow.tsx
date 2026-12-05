import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Search } from 'lucide-react';
import {
  gardenPlacementLabel,
  type Drainage,
  type GardenPlant,
  type GardenSpecies,
  type PlantDraft,
} from '../../lib/gardenApi';
import { FLAGSHIP_SPECIES_MANIFEST } from '../../lib/three/speciesAssetRegistry';
import { BotanicalThumbnail } from '../../lib/three/BotanicalThumbnails';

export const DRAFT_KEY = 'petey-plant-draft-v1';

function SpeciesChoice({ species, onChoose }: { species: GardenSpecies; onChoose: (species: GardenSpecies) => void }) {
  const badgeId = `advice-${species.id.replace(/[^a-z0-9]/gi, '-')}`;
  const placement = gardenPlacementLabel(species.placement);
  return (
    <div className="petey-stack gap-1">
      <button
        type="button"
        className="petey-plant-card text-left w-full"
        aria-describedby={species.advice_status || placement ? badgeId : undefined}
        onClick={() => onChoose(species)}
      >
        <div className="petey-plant-card-head">
          <BotanicalThumbnail speciesId={species.id} size={48} />
          <div className="min-w-0">
            <strong className="block truncate text-body text-[#202923]">{species.name}</strong>
            <span className="petey-scientific block truncate">{species.acceptedName ?? species.id}</span>
          </div>
        </div>
      </button>
      {(species.advice_status || placement) && (
        <span id={badgeId} className="text-caption px-1 text-[#526156]" data-advice-status={species.advice_status}>
          {placement && <strong className="block">{placement}</strong>}
          {species.advice_status === 'verified' && 'Verified watering guide'}
          {species.advice_status === 'none' && 'Identity only (manual checks)'}
        </span>
      )}
    </div>
  );
}

export function AddPlantFlow({
  catalog,
  initial,
  chooseSpecies,
  onBack,
  createPlant,
  onSave,
}: {
  catalog: GardenSpecies[];
  initial: PlantDraft;
  chooseSpecies: boolean;
  onBack: () => void;
  createPlant: (draft: PlantDraft) => Promise<GardenPlant>;
  onSave: (plant: GardenPlant) => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [step, setStep] = useState<'species' | 'details'>(
    !chooseSpecies && (initial.species_id || initial.name) ? 'details' : 'species',
  );
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submitLock = useRef(false);

  const search = query.trim().toLowerCase().replace(/\s+/g, ' ');
  const flagshipIds = useMemo(() => new Set(FLAGSHIP_SPECIES_MANIFEST.map((m) => m.speciesId)), []);
  const results = useMemo(() => {
    const filtered = catalog.filter((species) => {
      if (species.discoverability === 'saved_only') return false;
      if (!search) return species.discoverability !== 'search_only' && species.placement !== 'outdoor_warning';
      const matches = (name: string) => name.toLowerCase().includes(search);
      const identities = [species.id, species.acceptedName ?? '', species.cultivar, ...(species.aliases ?? [])];
      if (species.discoverability === 'search_only') {
        const lead = catalog.find((entry) => species.pickerGroup && entry.pickerGroup === species.pickerGroup
          && entry.discoverability === undefined);
        return identities.some(matches) && !(lead && [lead.name, lead.id].some(matches));
      }
      return [species.name, ...identities].some(matches);
    });
    return [...filtered].sort((a, b) => {
      const aVerified = a.advice_status === 'verified' ? 0 : 1;
      const bVerified = b.advice_status === 'verified' ? 0 : 1;
      if (aVerified !== bVerified) return aVerified - bVerified;
      if (!search) {
        const aFlag = flagshipIds.has(a.id) ? 0 : 1;
        const bFlag = flagshipIds.has(b.id) ? 0 : 1;
        if (aFlag !== bFlag) return aFlag - bFlag;
      }
      return a.name.localeCompare(b.name);
    });
  }, [catalog, search, flagshipIds]);
  const selectedSpecies = catalog.find((species) => species.id === draft.species_id);
  const selectedPlacement = gardenPlacementLabel(selectedSpecies?.placement);

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage errors
    }
  }, [draft]);

  function choose(species: GardenSpecies | null) {
    setDraft((cur) => ({
      ...cur,
      species_id: species?.id ?? null,
      name: cur.name || species?.name || '',
    }));
    setError('');
    setStep('details');
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (submitLock.current || !draft.name.trim()) return;
    submitLock.current = true;
    setBusy(true);
    setError('');
    try {
      const saved = await createPlant(draft);
      sessionStorage.removeItem(DRAFT_KEY);
      onSave(saved);
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : 'Your plant could not be saved. Try again.',
      );
      submitLock.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="petey-page-container" aria-labelledby="add-plant-heading">
      <div>
        <button
          type="button"
          className="petey-back-btn"
          disabled={busy}
          onClick={step === 'details' ? () => setStep('species') : onBack}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {step === 'details' ? 'Choose species' : 'Back'}
        </button>
      </div>

      <header>
        <span className="petey-small-label">{step === 'species' ? 'Step 1 of 2' : 'Step 2 of 2'}</span>
        <h1 id="add-plant-heading" className="petey-page-title">
          {step === 'species' ? 'Choose your plant species' : 'Name your plant'}
        </h1>
        <p className="petey-page-sub">
          {step === 'species'
            ? 'Start with a real houseplant you already care for.'
            : (selectedSpecies?.acceptedName ?? draft.species_id) ?? 'Unidentified houseplant — you can update species details later.'}
        </p>
        {step === 'details' && selectedPlacement && <p className="petey-body-muted">{selectedPlacement}</p>}
      </header>

      {step === 'species' ? (
        <div className="petey-stack">
          <label className="petey-search-box">
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="sr-only">Search species</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by common or scientific name"
            />
          </label>

          <div className="petey-garden-grid">
            {results.map((species) => {
              const alternates = species.pickerGroup && species.discoverability === undefined
                ? catalog.filter((entry) => entry.pickerGroup === species.pickerGroup
                    && entry.discoverability === 'search_only' && !results.includes(entry))
                : [];
              return (
                <div key={species.id} className="petey-stack gap-1">
                  <SpeciesChoice species={species} onChoose={choose} />
                  {alternates.length > 0 && (
                    <details className="petey-stack gap-1">
                      <summary className="cursor-pointer text-caption px-1">Other {species.name} species</summary>
                      {alternates.map((alternate) => (
                        <SpeciesChoice key={alternate.id} species={alternate} onChoose={choose} />
                      ))}
                    </details>
                  )}
                </div>
              );
            })}
          </div>

          {results.length === 0 && (
            <p className="petey-body-muted">No species in the catalog match “{query}”.</p>
          )}

          <div>
            <button type="button" className="petey-link-btn" onClick={() => choose(null)}>
              I’m not sure which species I have <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <form className="petey-card petey-stack max-w-lg" onSubmit={(e) => void save(e)}>
          <label className="petey-field">
            Plant nickname
            <input
              required
              maxLength={60}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder="e.g. Window Monstera"
              autoFocus
              disabled={busy}
            />
          </label>

          <fieldset className="petey-fieldset" disabled={busy}>
            <legend className="petey-legend">Does its inner pot have drainage holes?</legend>
            <div className="petey-choice-grid-3">
              {(
                [
                  ['yes', 'Yes'],
                  ['no', 'No'],
                  ['unknown', 'Not sure'],
                ] as [Drainage, string][]
              ).map(([value, label]) => (
                <label
                  key={value}
                  className={`petey-choice-card ${draft.drainage === value ? 'selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="add-drainage"
                    checked={draft.drainage === value}
                    onChange={() => setDraft({ ...draft, drainage: value })}
                  />
                  <span>
                    <strong>{label}</strong>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {error && (
            <div className="petey-alert petey-alert-error" role="alert">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="petey-btn-row">
            <button type="submit" className="hs-btn-primary" disabled={busy || !draft.name.trim()}>
              {busy ? 'Saving…' : 'Save plant'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
