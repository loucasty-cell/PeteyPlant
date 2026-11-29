import { useMemo } from 'react';
import {
  ArrowRight,
  Box,
  ClipboardCheck,
  FlaskConical,
} from 'lucide-react';
import {
  SPECIES_ASSET_MANIFEST,
  getRegistryCoverageSummary,
} from '../../lib/three/speciesAssetRegistry';
import { BotanicalThumbnail } from '../../lib/three/BotanicalThumbnails';
import { PeteyLogo } from './PeteyLogo';
import type { useGardenWorkspace } from './useGardenWorkspace';

export function GardenMoreView({ ws }: { ws: ReturnType<typeof useGardenWorkspace> }) {
  const registrySummary = useMemo(() => getRegistryCoverageSummary(), []);

  return (
    <section className="petey-page-container" aria-labelledby="more-heading">
      <header className="petey-page-header">
        <div className="flex items-center gap-3">
          <PeteyLogo size={42} />
          <div>
            <span className="petey-small-label">Care, companion settings & botanical roster</span>
            <h1 id="more-heading" className="petey-page-title">
              More from Petey Plant
            </h1>
          </div>
        </div>
      </header>

      <section className="petey-card petey-stack" aria-labelledby="care-reminders-heading">
        <h2 id="care-reminders-heading" className="petey-card-title">Care reminders</h2>
        <p className="petey-body-muted">
          Open Care to see which pots need checking. To save a future check in your calendar,
          open the plant’s profile and download its estimated check date.
        </p>
        <div className="hs-action-inline">
          <button type="button" className="hs-btn-primary" onClick={() => ws.setView('care')}>
            Open Care <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      <section className="petey-card petey-stack" aria-labelledby="companion-display-heading">
        <h2 id="companion-display-heading" className="petey-card-title">Companion display</h2>
        <div className="hs-action-inline">
          <button
            type="button"
            className="hs-btn-ghost"
            onClick={ws.handleToggleDisable3D}
          >
            <Box className="h-4 w-4" aria-hidden="true" />
            Companion stage: {ws.disable3D ? '2D botanical mode' : '3D interactive mode'}
          </button>
        </div>
      </section>

      <div className="petey-garden-grid">
        <div className="petey-card petey-stack">
          <span className="petey-small-label">Plant Health Triage</span>
          <h2 className="petey-card-title">Conversational condition check</h2>
          <p className="petey-body-muted">
            Walk through environment, watering, and visible signs for practical next steps backed by extension sources.
          </p>
          <div>
            <button
              type="button"
              className="hs-btn-primary"
              onClick={() => ws.openHealthModal(ws.activePlant?.id ?? null)}
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Start condition check
            </button>
          </div>
        </div>

        <div className="petey-card petey-stack">
          <span className="petey-small-label">Experimental Demo</span>
          <h2 className="petey-card-title">Plant Lab (synthetic data)</h2>
          <p className="petey-body-muted">
            Explore the experimental biophysics simulation workbench. Data in Plant Lab is clearly labeled as synthetic.
          </p>
          <div>
            <button
              type="button"
              className="hs-btn-subtle"
              onClick={() => ws.setView('lab')}
            >
              <FlaskConical className="h-4 w-4" aria-hidden="true" />
              Open Plant Lab
            </button>
          </div>
        </div>

        <div className="petey-card petey-stack">
          <span className="petey-small-label">Connection & Preview Mode</span>
          <h2 className="petey-card-title">
            {ws.previewActive
              ? 'Development preview active'
              : ws.connection === 'ready'
                ? 'Connected to backend'
                : 'Backend unreachable'}
          </h2>
          <p className="petey-body-muted">
            {ws.previewActive
              ? 'Using local session sample plants. Exit preview mode to connect directly to the FastAPI backend.'
              : 'Petey Plant reads and writes real garden records via the FastAPI backend API.'}
          </p>
          <div className="petey-btn-row">
            {ws.previewActive ? (
              <button
                type="button"
                className="hs-btn-subtle"
                onClick={() => ws.togglePreviewMode(false)}
              >
                Exit preview mode
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="hs-btn-subtle"
                  onClick={() => ws.togglePreviewMode(true)}
                >
                  Try development preview
                </button>
                {ws.connection !== 'ready' && (
                  <button
                    type="button"
                    className="hs-btn-ghost"
                    onClick={ws.retryBackendConnection}
                  >
                    Retry backend
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <section className="petey-stack" aria-labelledby="pals-catalog-heading">
        <div className="petey-page-header">
          <div>
            <span className="petey-small-label">
              {registrySummary.counts.authored} Blender companions
            </span>
            <h2 id="pals-catalog-heading" className="petey-card-title mt-1 text-subhead">
              Botanical Companion Roster
            </h2>
          </div>
        </div>

        <div className="petey-garden-grid">
          {SPECIES_ASSET_MANIFEST.map((entry) => (
            <article key={entry.speciesId} className="petey-plant-card">
              <div className="petey-roster-portrait">
                <BotanicalThumbnail speciesId={entry.speciesId} size={116} preferRender />
              </div>
              <div>
                <span className="petey-small-label">{entry.traitLabel}</span>
                <h3 className="petey-card-title">{entry.commonName}</h3>
                <p className="petey-scientific">{entry.scientificName}</p>
              </div>
              <p className="petey-body-muted">{entry.botanicalSilhouetteNote}</p>
              <div className="petey-roster-action border-t">
                <span className="text-caption font-mono text-[var(--petey-ink-secondary)]">
                  3D: {entry.assetStatus === 'procedural_fallback' ? 'Procedural rig' : entry.assetStatus}
                </span>
                <button
                  type="button"
                  className="hs-inline-link"
                  disabled={ws.connection !== 'ready'}
                  onClick={() => ws.startAddPlant(entry.speciesId, false)}
                >
                  Add to garden <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
