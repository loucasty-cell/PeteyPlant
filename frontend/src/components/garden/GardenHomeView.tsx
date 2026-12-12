import { lazy, Suspense, useEffect, useRef, useState, type PointerEvent } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  Camera,
  Check,
  ChevronDown,
  Hand,
  MapPin,
  Plus,
  RefreshCw,
  ShoppingBasket,
  Sparkles,
  X,
} from 'lucide-react';
import {
  formatWeatherReading,
  NATURE_THEME_CATEGORIES,
  WEATHER_LOCATIONS,
  WEATHER_THEMES,
} from '../../lib/weatherService';
import { buildWateringIntelligence } from '../../lib/care/careIntelligence';
import { BotanicalThumbnail } from '../../lib/three/BotanicalThumbnails';
import { PeteyLogo } from './PeteyLogo';
import { WeatherBackdrop } from './WeatherBackdrop';
import { MonsteraRoom, useRoomPeriod, type PotTurn } from './MonsteraRoom';
import { HomeCareSurface } from './HomeCareSurface';
import { ATMOSPHERE_LIST, STATUS_LABELS, WeatherIcon } from './gardenShellShared';
import type { useGardenWorkspace } from './useGardenWorkspace';
import { CompanionViewControls, DEFAULT_COMPANION_ZOOM } from './CompanionViewControls';
import './home-refinements.css';
import { useSceneVisibility } from './useSceneVisibility';

const InteractivePlantStage = lazy(() =>
  import('./InteractivePlantStage').then((module) => ({ default: module.InteractivePlantStage })),
);

export function GardenHomeView({ ws }: { ws: ReturnType<typeof useGardenWorkspace> }) {
  const isHome = ws.view === 'home';
  const weatherTrigger = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLElement>(null);
  const stageVisible = useSceneVisibility(stageRef);
  const stillScene = ws.reduced || ws.scenePaused;

  const weatherPopover = useRef<HTMLDivElement>(null);
  const lastWeatherTrigger = useRef<HTMLButtonElement>(null);
  const [lampOn, setLampOn] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [potTurn, setPotTurn] = useState<PotTurn>({ seq: 0, action: 'reset' });
  const roomPlant = !ws.previewActive && ws.activePlant?.species_id === 'Monstera deliciosa' ? ws.activePlant : null;
  const companionPlant = ws.activePlant;
  const waitingForGarden = !companionPlant && ws.connection === 'loading';
  const missingCompanion = !companionPlant && Boolean(ws.selectedId);
  const [zoom, setZoom] = useState(DEFAULT_COMPANION_ZOOM);
  const companionMessage = ws.activeIntel?.companionSpeech.message;
  const hasCompanionNote = !roomPlant && Boolean(companionPlant && companionMessage);
  const greetCompanion = companionPlant ? () => ws.triggerCompanionGreet(`Hello, ${companionPlant.name}.`) : undefined;

  const period = useRoomPeriod(Boolean(roomPlant));
  const { scrollY } = useScroll();
  const toolbarEdge = useSpring(useTransform(scrollY, [0, 56], [0, 1]), { stiffness: 320, damping: 36 });
  const backdropY = useSpring(useTransform(scrollY, [0, 220], [0, 14]), { stiffness: 170, damping: 30 });

  useEffect(() => {
    setControlsOpen(false);
    setZoom(DEFAULT_COMPANION_ZOOM);
  }, [ws.selectedId]);

  useEffect(() => {
    if (isHome && ws.weatherMenuOpen) weatherPopover.current?.focus();
  }, [isHome, ws.weatherMenuOpen]);

  function moveRoom(event: PointerEvent<HTMLElement>) {
    if (stillScene || event.pointerType === 'touch') return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    if (roomPlant) {
      event.currentTarget.style.setProperty('--room-x', `${x * 5}px`);
      event.currentTarget.style.setProperty('--room-y', `${y * 4}px`);
    } else {
      ws.setStageParallax({ x, y });
    }
  }

  function closeWeatherSettings() {
    ws.setWeatherMenuOpen(false);
    (lastWeatherTrigger.current ?? weatherTrigger.current)?.focus();
  }

  return (
    <div className="hs-home-workspace" hidden={!isHome} data-living-room={roomPlant ? "" : undefined}
      data-companion-note={hasCompanionNote ? "" : undefined}>
      <header className="hs-toolbar" aria-label="Workspace toolbar">
        <motion.span className="hs-toolbar-scroll-edge" style={{ opacity: ws.reduced ? 0 : toolbarEdge }} aria-hidden="true" />
        <div className="hs-toolbar-left">
          <button
            type="button"
            className="hs-toolbar-brand-mobile"
            onClick={() => ws.setView('more')}
            aria-label="Petey Plant settings"
          >
            <PeteyLogo size={26} />
          </button>

          {ws.prioritizedPlants.length > 0 ? (
            <div
              className="lv-switcher-wrap"
              onKeyDown={(event) => {
                if (event.key !== 'Escape' || !ws.switcherOpen) return;
                event.stopPropagation();
                ws.setSwitcherOpen(false);
                ws.plantSwitcherTrigger.current?.focus();
              }}
            >
              <h1 className="hs-toolbar-plant-name min-w-0 m-0">
                <button
                  type="button"
                  className="lv-plant-switcher-btn"
                  aria-expanded={ws.switcherOpen}
                  ref={ws.plantSwitcherTrigger}
                  aria-controls={ws.switcherOpen ? 'petey-plant-switcher' : undefined}
                  onClick={() => {
                    ws.setSwitcherOpen((open) => !open);
                    ws.setWeatherMenuOpen(false);
                  }}
                >
                  <span className="min-w-0">{companionPlant?.name ?? 'Choose a plant'}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#515D55] shrink-0" aria-hidden="true" />
                </button>
              </h1>

              {ws.switcherOpen && (
                <div className="lv-switcher-popover" id="petey-plant-switcher" role="group" aria-label="Switch active plant">
                  {ws.prioritizedPlants.map((p) => {
                    const selected = p.id === ws.activePlant?.id;
                    const pIntel = buildWateringIntelligence(p, { unit: ws.waterUnit });
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={selected}
                        className={`lv-switcher-item ${selected ? 'is-selected' : ''}`}
                        onClick={() => {
                          ws.setSelectedId(p.id);
                          ws.setSwitcherOpen(false);
                          ws.plantSwitcherTrigger.current?.focus();
                        }}
                      >
                        <BotanicalThumbnail speciesId={p.species_id} size={28} />
                        <span className="min-w-0 flex-1 text-left">
                          <strong className="petey-plant-name block text-body text-[#202923]">{p.name}</strong>
                          <small className="block text-caption text-[#5C6860] truncate">
                            {STATUS_LABELS[p.status]}
                          </small>
                        </span>
                        <span className="hs-severity-dot" data-severity={pIntel.urgency} aria-hidden="true" />
                        {selected && <Check className="h-3.5 w-3.5 text-[#234D36] shrink-0" aria-hidden="true" />}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    className="lv-switcher-footer"
                    onClick={() => {
                      ws.setSwitcherOpen(false);
                      ws.setView('garden');
                    }}
                  >
                    Manage in My Garden
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <h1 className="hs-toolbar-plant-name m-0">
              {ws.activePlant ? ws.activePlant.name : 'Petey Plant'}
            </h1>
          )}
        </div>

        <div className="hs-toolbar-right">
          <button
            type="button"
            className="hs-toolbar-pill"
            ref={weatherTrigger}
            onClick={(event) => {
              lastWeatherTrigger.current = event.currentTarget;
              ws.setWeatherMenuOpen((open) => !open);
              ws.setSwitcherOpen(false);
            }}
            aria-expanded={ws.weatherMenuOpen}
            aria-controls={ws.weatherMenuOpen ? "petey-outdoor-atmosphere" : undefined}
            aria-label="Outdoor weather atmosphere settings"
          >
            <WeatherIcon atmosphere={ws.weather.atmosphere} />
            {ws.weather.source === 'google-weather' ? (
              <>
                <span className="font-mono font-semibold">{formatWeatherReading(ws.weather.temperatureC, '°C') ?? '—'}</span>
                <span className="hs-hide-xs">Outdoor</span>
              </>
            ) : <span>Preview</span>}
          </button>

          {ws.validCartPlantIds.length > 0 && (
            <button
              type="button"
              className="hs-toolbar-pill hs-toolbar-cart-pill"
              onClick={() => ws.setView('care')}
              aria-label={`${ws.validCartPlantIds.length} plants queued in Hydration Cart`}
            >
              <ShoppingBasket className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono font-semibold">{ws.validCartPlantIds.length}</span>
            </button>
          )}

          {ws.activeAlerts.length > 0 && (
            <button
              type="button"
              className="hs-toolbar-pill hs-toolbar-alert-pill"
              onClick={() => ws.setView('care')}
              aria-label={`${ws.activeAlerts.length} active plant care alerts`}
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono font-semibold">{ws.activeAlerts.length}</span>
            </button>
          )}
        </div>
      </header>

      <div className="companion-shell">
        <section
          ref={stageRef}
          className={`companion-stage${roomPlant ? ' monstera-room' : hasCompanionNote ? ' companion-stage-with-note' : ''}`}
          data-scene-motion={stillScene || !stageVisible || !isHome ? 'paused' : 'playing'}
          data-period={roomPlant ? period : undefined}
          data-lamp={roomPlant && lampOn ? 'on' : undefined}
          aria-label="Interactive plant companion stage"
          onPointerMove={moveRoom}
          onPointerDownCapture={(event) => {
            if (roomPlant && event.target instanceof HTMLCanvasElement) setControlsOpen(true);
          }}
          onPointerLeave={(event) => {
            if (roomPlant) {
              if (event.pointerType === 'mouse' && !event.currentTarget.querySelector('.monstera-room-controls :focus')) {
                setControlsOpen(false);
              }
              event.currentTarget.style.removeProperty('--room-x');
              event.currentTarget.style.removeProperty('--room-y');
            } else if (!ws.reduced) ws.setStageParallax({ x: 0, y: 0 });
          }}
        >
          {roomPlant ? (
            <MonsteraRoom
              name={roomPlant.name}
              period={period}
              theme={ws.weatherTheme}
              lampOn={lampOn}
              controlsOpen={controlsOpen}
              onControlsOpen={setControlsOpen}
              onLamp={() => setLampOn((on) => !on)}
              weatherOpen={ws.weatherMenuOpen}
              onWeather={(trigger) => {
                lastWeatherTrigger.current = trigger;
                ws.setWeatherMenuOpen(true);
                ws.setSwitcherOpen(false);
              }}
              onTurn={(action) => {
                if (action === 'reset') setZoom(DEFAULT_COMPANION_ZOOM);
                setPotTurn((turn) => ({ seq: turn.seq + 1, action }));
              }}
              onGreet={() => ws.triggerCompanionGreet(`Hello, ${roomPlant.name}.`)}
              onProfile={() => ws.openPlantProfile(roomPlant.id)}
              onJournal={() => ws.openPlantProfile(roomPlant.id, true)}
            />
          ) : (
            <motion.div className="lv-stage-weather" style={{ y: stillScene ? 0 : backdropY }} aria-hidden="true">
              <WeatherBackdrop theme={ws.weatherTheme} parallaxOffset={ws.stageParallax} />
            </motion.div>
          )}

          <div className="lv-stage-portrait">
            {waitingForGarden || missingCompanion ? (
              <div className="stage-fallback" role="status">
                <span className="stage-fallback-card">
                  {waitingForGarden ? 'Opening your Garden…' : 'Selected plant unavailable'}
                </span>
              </div>
            ) : <Suspense
              fallback={
                <div className="stage-fallback" role="status" aria-label="Loading the plant companion">
                  <BotanicalThumbnail speciesId={companionPlant ? companionPlant.species_id : 'Monstera deliciosa'} size={160} preferRender />
                </div>
              }
            >
              <InteractivePlantStage
                speciesId={companionPlant ? companionPlant.species_id : 'Monstera deliciosa'}
                mood={ws.activeIntel?.primaryCondition.companionMood ?? 'happy'}
                animationState={ws.activeIntel?.primaryCondition.animationPreset ?? 'idle'}
                posturePreset={ws.activeIntel?.primaryCondition.posturePreset}
                theme={ws.weatherTheme}
                windKmh={ws.weather.windKmh ?? 0}
                playCount={ws.playCount}
                reactionKind={ws.reactionKind}
                reduced={stillScene}
                suspended={!isHome}
                disable3D={ws.disable3D}
                statusAccessibleLabel={ws.activeIntel?.primaryCondition.staticFallbackLabel}
                onPet={greetCompanion}
                orbitCommand={roomPlant ? potTurn : undefined}
                roomLamp={roomPlant ? lampOn : undefined}
                resting={Boolean(roomPlant && (period === 'evening' || period === 'night'))}
                showAtmosphere={!roomPlant}
                zoom={zoom}
                animateExpression
                greetingActive={Boolean(ws.stageToast?.greeting)}
                waterApproved={ws.connection === 'ready' && !ws.previewActive && companionPlant?.status === 'ready' && ws.activeIntel?.actionType === 'water_now'}
                holdIdleExpression={Boolean(ws.stageToast)}
              />
            </Suspense>}
          </div>

          {!waitingForGarden && !missingCompanion && <CompanionViewControls zoom={zoom} onZoom={setZoom} />}

          {ws.stageToast && (
            <div className="stage-toast" role="status">
              {ws.stageToast.message}
            </div>
          )}

          {roomPlant && companionMessage && (
            <div className="lv-stage-speech-wrap">
              <p className="monstera-room-quote">“{companionMessage}”</p>
            </div>
          )}

          {hasCompanionNote && companionPlant && (
            <>
              <button type="button" className="lv-biome-cycle-btn" onClick={ws.cycleNextNatureTheme}
                aria-label={`Switch nature theme (current: ${ws.weatherTheme.label})`}
                title={ws.weatherTheme.label}>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Biome</span>
              </button>
              <div className="lv-companion-note" role="group" aria-label={`Note from ${companionPlant.name}`}>
                {ws.stageToast?.greeting && <span key={ws.playCount} className="lv-greeting-puff" aria-hidden="true" />}
                <div>
                  <p className="lv-companion-note-name">{companionPlant.name}</p>
                  <p className="lv-companion-note-copy">{companionMessage}</p>
                </div>
                <button type="button" className="petey-instrument" aria-label={`Greet ${companionPlant.name}`}
                  title={`Greet ${companionPlant.name}`} onClick={greetCompanion}>
                  <Hand className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </>
          )}

          {ws.weatherMenuOpen && (
            <div
              className="weather-popover"
              id="petey-outdoor-atmosphere"
              tabIndex={-1}
              ref={weatherPopover}
              role="dialog"
              aria-label="Outdoor weather atmosphere"
              onKeyDown={(event) => {
                if (event.key === 'Escape') closeWeatherSettings();
              }}
            >
              <div className="weather-popover-head">
                <div className="min-w-0">
                  <span className="weather-popover-title block truncate">
                    {ws.weather.locationLabel} · {ws.weatherTheme.label}
                  </span>
                  <span className="weather-popover-sub">
                    Nature theme {ATMOSPHERE_LIST.indexOf(ws.weather.atmosphere) + 1} of{' '}
                    {ATMOSPHERE_LIST.length}
                  </span>
                </div>
                <button
                  type="button"
                  className="weather-popover-close"
                  onClick={closeWeatherSettings}
                  aria-label="Close outdoor weather settings"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="weather-popover-stats">
                <div className="weather-stat-cell">
                  <span className="weather-stat-label">{ws.weather.source === 'google-weather' ? 'Outdoor' : 'Preview'}</span>
                  <span className="weather-stat-val">{formatWeatherReading(ws.weather.temperatureC, '°C') ?? '—'}</span>
                </div>
                <div className="weather-stat-cell">
                  <span className="weather-stat-label">Humidity</span>
                  <span className="weather-stat-val">{formatWeatherReading(ws.weather.relativeHumidity, '%') ?? 'Unavailable'}</span>
                </div>
                <div className="weather-stat-cell">
                  <span className="weather-stat-label">Wind</span>
                  <span className="weather-stat-val">{formatWeatherReading(ws.weather.windKmh, ' km/h') ?? 'Unavailable'}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-2">
                <button
                  type="button"
                  className="care-action care-action-primary care-action-sm flex-1"
                  disabled={ws.weatherLoading}
                  onClick={ws.requestUserGpsWeather}
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  <span>{ws.weatherLoading ? 'Syncing…' : 'Live GPS'}</span>
                </button>
                <button
                  type="button"
                  className="care-action care-action-sage care-action-sm"
                  onClick={ws.cycleNextNatureTheme}
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>Next biome</span>
                </button>
              </div>

              {!ws.reduced && (
                <button type="button" className="weather-choice-btn"
                  aria-label="Pause scene motion" aria-pressed={ws.scenePaused}
                  onClick={() => ws.setScenePaused(!ws.scenePaused)}>
                  Pause scene motion
                </button>
              )}

              {ws.gpsError && (
                <p className="petey-alert petey-alert-error mb-2" role="alert">
                  {ws.gpsError}
                </p>
              )}

              <p className="weather-section-label">Live cities (Google Weather)</p>
              <div className="weather-loc-grid">
                {WEATHER_LOCATIONS.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    className={`weather-choice-btn ${ws.activeLocationId === loc.id ? 'active' : ''}`}
                    aria-pressed={ws.activeLocationId === loc.id}
                    disabled={ws.weatherLoading}
                    onClick={() => void ws.selectLocationPreset(loc.id)}
                  >
                    {loc.label}
                  </button>
                ))}
              </div>

              <div className="weather-section-bar">
                <p className="weather-section-label m-0">
                  Nature themes (
                  {ws.themeCategoryFilter === 'all'
                    ? ATMOSPHERE_LIST.length
                    : ATMOSPHERE_LIST.filter((id) => WEATHER_THEMES[id].category === ws.themeCategoryFilter).length}
                  )
                </p>
              </div>

              <div className="weather-category-chips" role="group" aria-label="Filter nature biome categories">
                <button
                  type="button"
                  aria-pressed={ws.themeCategoryFilter === 'all'}
                  className={`weather-cat-chip ${ws.themeCategoryFilter === 'all' ? 'active' : ''}`}
                  onClick={() => ws.setThemeCategoryFilter('all')}
                >
                  All ({ATMOSPHERE_LIST.length})
                </button>
                {NATURE_THEME_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={ws.themeCategoryFilter === cat}
                    className={`weather-cat-chip ${ws.themeCategoryFilter === cat ? 'active' : ''}`}
                    onClick={() => ws.setThemeCategoryFilter(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="weather-theme-gallery">
                {ATMOSPHERE_LIST.filter(
                  (id) => ws.themeCategoryFilter === 'all' || WEATHER_THEMES[id].category === ws.themeCategoryFilter,
                ).map((id) => {
                  const t = WEATHER_THEMES[id];
                  const isSelected = ws.weather.source === 'preview' && ws.weather.atmosphere === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`weather-theme-card ${isSelected ? 'active' : ''}`}
                      aria-pressed={isSelected}
                      onClick={() => ws.selectAtmospherePreview(id)}
                    >
                      <span
                        className="weather-theme-swatch"
                        style={{
                          background: `linear-gradient(135deg, ${t.skyTop} 0%, ${t.skyMid} 52%, ${t.hillNear} 100%)`,
                        }}
                        aria-hidden="true"
                      />
                      <span className="weather-theme-card-text">
                        <span className="weather-theme-card-title">
                          <WeatherIcon atmosphere={id} />
                          <span className="truncate">{t.label}</span>
                        </span>
                        <span className="weather-theme-card-sub truncate">{t.biomeSubtitle}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="weather-source-note">
                {ws.weather.source === 'google-weather'
                  ? 'Outdoor weather from Google Weather automatically selects the matching nature biome. Does not measure indoor room temperature or potting mix moisture.'
                  : 'Interactive nature biome preview. Pick a city or Live GPS for automatic Google Weather matching.'}
              </p>
            </div>
          )}
        </section>

        <section className="companion-dock" aria-label="Plant care decision">
          <div className="dock-scroll-body">
            {ws.connection === 'loading' && (
              <div className="lv-care-card" role="status">
                <p className="petey-body-muted m-0">Connecting to Petey Plant backend…</p>
              </div>
            )}

            {ws.connection === 'offline' && (
              <div className="lv-care-card" data-tone="details">
                <span className="petey-small-label">Condition unavailable</span>
                <h2 className="lv-offline-title">Garden records are offline</h2>
                <p className="lv-care-summary">
                  {ws.connectionError ||
                    'Petey Plant uses your FastAPI backend as the source of truth for care history and recommendations.'}
                </p>
                <div className="lv-primary-row mt-2">
                  <button
                    type="button"
                    className="care-action care-action-primary care-action-sm flex-1"
                    onClick={ws.retryBackendConnection}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    <span>Retry</span>
                  </button>
                  <button
                    type="button"
                    className="care-action care-action-secondary care-action-sm flex-1"
                    onClick={() => ws.togglePreviewMode(true)}
                  >
                    <span>Enable preview</span>
                  </button>
                </div>
                <p className="hs-disclosure-muted mt-2">
                  Development preview uses temporary sample plants in browser storage while FastAPI is offline.
                </p>
              </div>
            )}

            {ws.connection === 'ready' && (
              <>
                {ws.activePlant && ws.activeIntel ? (
                  <HomeCareSurface
                    plant={ws.activePlant}
                    fieldNote={Boolean(roomPlant)}
                    onOpenHealth={(id) => ws.openHealthModal(id)}
                    intel={ws.activeIntel}
                    unit={ws.waterUnit}
                    reducedMotion={ws.reduced}
                    onUnitChange={ws.handleUnitChange}
                    showCheckChoices={ws.showCheckChoices}
                    onShowCheckChoices={ws.setShowCheckChoices}
                    carePendingId={ws.carePendingId}
                    careError={ws.careError}
                    careNotice={ws.careNoticePlantId === ws.activePlant.id ? ws.careNotice : ''}
                    onRecordCare={(p, kind) => void ws.recordCareForPlant(p, kind)}
                    onSymptomCheck={ws.openHealthModal}
                    onOpenConditionCheck={(id) =>
                      ws.previewActive || !id ? ws.openHealthModal(id) : ws.setCheckupPlantId(id)
                    }
                    onOpenProfile={(id) => ws.openPlantProfile(id)}
                    inHydrationCart={ws.validCartPlantIds.includes(ws.activePlant.id)}
                    onToggleHydrationCart={(id) => ws.toggleCartPlant(id)}
                    activeBiomeLabel={roomPlant ? undefined : ws.weatherTheme.label}
                    weatherLocationLabel={
                      ws.weather.source === 'google-weather' ? ws.weather.locationLabel : 'Atmosphere preview'
                    }
                    onCycleBiome={ws.cycleNextNatureTheme}
                  />
                ) : missingCompanion ? (
                  <div className="lv-care-card">
                    <h2 className="lv-offline-title">{ws.plants.length ? 'Choose a plant for Home' : 'Selected plant unavailable'}</h2>
                    <p className="lv-care-summary">{ws.plants.length ? 'Your previous selection is unavailable.' : 'Refresh your Garden to look for your saved plant.'}</p>
                    <button type="button" className="care-action care-action-secondary care-action-sm"
                      onClick={ws.plants.length ? () => ws.setView('garden') : ws.retryBackendConnection}>
                      {ws.plants.length ? 'Open My Garden' : 'Refresh Garden'}
                    </button>
                  </div>
                ) : (
                  <div className="lv-care-card" data-tone="rest">
                    <span className="petey-small-label">Welcome to Petey Plant</span>
                    <h2 className="lv-offline-title">Add your first houseplant</h2>
                    <p className="lv-care-summary">
                      Add a real plant you own, share a quick note on its pot and soil, and get simple care guidance.
                    </p>
                    <div className="lv-primary-row mt-2">
                      <button
                        type="button"
                        className="care-action care-action-primary care-action-sm flex-1"
                        onClick={() => ws.startAddPlant()}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Add your plant</span>
                      </button>
                      <button
                        type="button"
                        className="care-action care-action-secondary care-action-sm"
                        onClick={() => ws.setView('lens')}
                      >
                        <Camera className="h-4 w-4" aria-hidden="true" />
                        <span>Use Lens</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
