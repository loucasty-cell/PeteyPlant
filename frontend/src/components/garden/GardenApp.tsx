import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { PlantDetailProfile } from './PlantDetailProfile';
import { CareAlertCenter } from './CareAlertCenter';
import { AddPlantFlow } from './AddPlantFlow';
import { GardenSidebar, GardenBottomNav } from './GardenShellNav';
import { GardenHomeView } from './GardenHomeView';
import { GardenCollectionView } from './GardenCollectionView';
import { GardenMoreView } from './GardenMoreView';
import { useGardenWorkspace } from './useGardenWorkspace';
import './companion-stage.css';
import './greenhouse.css';

const PeteyLens = lazy(() => import('./PeteyLens'));
const CheckupDialog = lazy(() => import('./CheckupDialog'));
const PlantHealth = lazy(() => import('./PlantHealth'));
const PlantLab = lazy(() => import('../lab/PlantLab'));

export default function GardenApp() {
  const ws = useGardenWorkspace();
  const isHome = ws.view === 'home';
  const [hasOpenedHome, setHasOpenedHome] = useState(isHome);
  useEffect(() => {
    if (ws.view === 'home' || ws.view === 'lab') setHasOpenedHome(ws.view === 'home');
  }, [ws.view]);

  const quotaBanner = ws.gmpQuotaExceeded && (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-caption md:text-body text-center sticky top-0 z-50">
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  );

  const previewBanner = ws.previewActive && (
    <div className="petey-preview-banner" role="status">
      <span>
        Development preview — sample plants stored locally in browser session (not connected to FastAPI database).
      </span>
      <button type="button" onClick={() => ws.togglePreviewMode(false)}>
        Exit preview
      </button>
    </div>
  );

  if (ws.view === 'lab') {
    return (
      <div className="petey-shell">
        {quotaBanner}
        <div className="flex items-center justify-between px-4 py-3 bg-[#FFFFFF] border-b border-[#DDE2DA]">
          <button type="button" className="petey-back-btn" onClick={() => ws.setView('more')}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Petey Plant
          </button>
          <span className="petey-small-label">Plant Lab · Synthetic experimental demo</span>
        </div>
        <Suspense fallback={<p className="p-6 text-body" role="status">Opening Plant Lab…</p>}>
          <PlantLab />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="petey-shell">
      {quotaBanner}
      {previewBanner}
      {ws.refreshState === 'unavailable' && ws.connection === 'ready' && !ws.previewActive && (
        <div className="petey-preview-banner" role="status">
          <span>Showing your last saved garden. Reconnect to check the latest watering advice.</span>
          <button type="button" onClick={ws.retryBackendConnection}>Refresh garden</button>
        </div>
      )}

      <a href="#petey-main" className="petey-skip-link">
        Skip to main content
      </a>

      <div className="petey-frame">
        <GardenSidebar
          view={ws.view}
          plantsCount={ws.plants.length}
          alertsCount={ws.activeAlerts.length}
          connectionReady={ws.connection === 'ready'}
          onNavigate={ws.setView}
          onAddPlant={() => ws.startAddPlant()}
        />

        <main
          id="petey-main"
          className={`petey-main-area ${isHome ? 'is-home-view' : ''}`}
          tabIndex={-1}
        >
          {(isHome || hasOpenedHome) && <GardenHomeView ws={ws} />}

          {ws.view === 'detail' && !ws.profilePlant && (
            <section className="petey-page-container" aria-labelledby="plant-link-heading">
              {ws.connection === 'loading' ? (
                <p role="status">Opening plant profile…</p>
              ) : (
                <>
                  <h1 id="plant-link-heading" className="petey-page-title">
                    {ws.connection === 'offline' ? 'Plant profile unavailable offline' : 'Plant link unavailable'}
                  </h1>
                  <p className="petey-page-sub">
                    {ws.connection === 'offline'
                      ? 'Reconnect to open this plant’s profile.'
                      : 'This plant is unavailable in your Garden.'}
                  </p>
                  {ws.connection === 'offline' && (
                    <button type="button" className="petey-btn-primary" onClick={ws.retryBackendConnection}>
                      Try again
                    </button>
                  )}
                  <button type="button" className="petey-btn-secondary" onClick={() => ws.setView('garden')}>
                    Open My Garden
                  </button>
                </>
              )}
            </section>
          )}

          {ws.view === 'detail' && ws.profilePlant && ws.profileIntel && (
            <PlantDetailProfile
              plant={ws.profilePlant}
              showJournal={ws.showJournal}
              showMilestones={!ws.previewActive}
              canRecordMilestone={ws.profilePlant.species_id === 'Monstera deliciosa'}
              canSaveMilestone={ws.connection === 'ready' && ws.refreshState === 'current' && !ws.previewActive}
              canExportSoilCheck={ws.connection === 'ready' && ws.refreshState === 'current' && !ws.previewActive}
              intel={ws.profileIntel}
              weather={ws.weather}
              unit={ws.waterUnit}
              onUnitChange={ws.handleUnitChange}
              technicalView={ws.technicalView}
              onToggleTechnicalView={() => ws.setTechnicalView((v) => !v)}
              showCheckChoices={ws.showCheckChoices}
              onShowCheckChoices={ws.setShowCheckChoices}
              carePendingId={ws.carePendingId}
              careError={ws.careError}
              careNotice={ws.careNotice}
              onRecordCare={(p, kind) => void ws.recordCareForPlant(p, kind)}
              onOpenConditionCheck={(id) =>
                ws.previewActive || !id ? ws.openHealthModal(id) : ws.setCheckupPlantId(id)
              }
              onOpenOn3DStage={(id) => {
                ws.setSelectedId(id);
                ws.setView('home');
              }}
              onBack={() => ws.setView('home')}
              catalog={ws.catalog}
              onUpdatePlant={ws.patchPlantDetails}
            />
          )}

          {ws.view === 'garden' && <GardenCollectionView ws={ws} />}

          {ws.view === 'lens' && (
            <Suspense fallback={<p className="petey-page-container" role="status">Opening Petey Lens…</p>}>
              <PeteyLens
                catalog={ws.catalog}
                reducedMotion={ws.reduced}
                onBack={() => ws.setView('home')}
                onManual={() => ws.startAddPlant(undefined, true)}
                onAdd={(speciesId) => ws.startAddPlant(speciesId, false)}
              />
            </Suspense>
          )}

          {ws.view === 'care' && (
            <CareAlertCenter
              connection={ws.connection}
              connectionError={ws.connectionError}
              activePlant={ws.activePlant}
              plants={ws.prioritizedPlants}
              activeAlerts={ws.activeAlerts}
              ackedAlerts={ws.ackedAlerts}
              waitingPlants={ws.careGroups.waiting}
              restingPlants={ws.careGroups.resting}
              cartPlantIds={ws.validCartPlantIds}
              waterUnit={ws.waterUnit}
              reducedMotion={ws.reduced}
              carePendingId={ws.carePendingId}
              cartBatchBusy={ws.cartBatchBusy}
              careError={ws.careError}
              careNotice={ws.careNotice}
              onUnitChange={ws.handleUnitChange}
              onRetryConnection={ws.retryBackendConnection}
              onEnablePreview={() => ws.togglePreviewMode(true)}
              onStartAddPlant={() => ws.startAddPlant()}
              onInspectPlant={(id) => {
                ws.setSelectedId(id);
                ws.setView('home');
              }}
              onOpenProfile={(id) => ws.openPlantProfile(id)}
              onOpenConditionCheck={(id) =>
                ws.previewActive || !id ? ws.openHealthModal(id) : ws.setCheckupPlantId(id)
              }
              onAcknowledgeAlert={ws.handleAcknowledgeAlert}
              onRestoreAlert={ws.handleRestoreAlert}
              onRecordCare={(p, kind) => void ws.recordCareForPlant(p, kind)}
              onToggleCartPlant={ws.toggleCartPlant}
              onQueueAllReady={ws.queueAllReadyToCart}
              onClearCart={ws.clearHydrationCart}
              onConfirmCartRound={ws.confirmCartRound}
            />
          )}

          {ws.view === 'more' && <GardenMoreView ws={ws} />}

          {ws.view === 'add' && ws.draft && (
            <AddPlantFlow
              key={ws.draft.id}
              initial={ws.draft}
              chooseSpecies={ws.chooseSpecies}
              catalog={ws.catalog}
              onBack={() => ws.setView('home')}
              createPlant={ws.createPlant}
              onSave={(saved) => {
                ws.setDraft(null);
                ws.setSelectedId(saved.id);
                ws.setView('home');
              }}
            />
          )}
        </main>
      </div>

      <GardenBottomNav
        view={ws.view}
        alertsCount={ws.activeAlerts.length}
        onNavigate={ws.setView}
      />

      {ws.checkupPlant && !ws.previewActive && (
        <Suspense fallback={null}>
          <CheckupDialog
            key={ws.checkupPlant.id}
            plant={ws.checkupPlant}
            gardenUnavailable={ws.refreshState === 'unavailable' || ws.connection === 'offline'}
            onClose={ws.closeCheckup}
            onConfirm={ws.confirmCheckup}
            onRefreshGarden={ws.retryBackendConnection}
          />
        </Suspense>
      )}
      {ws.healthModalOpen && (
        <Suspense fallback={null}>
          <PlantHealth
            key={ws.healthPlantId ?? 'general'}
            plant={ws.checkedHealthPlant}
            asModal
            onBack={() => ws.setHealthModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
