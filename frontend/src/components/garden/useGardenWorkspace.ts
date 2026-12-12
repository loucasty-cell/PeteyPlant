import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackendUnavailableError,
  createUuid,
  gardenApi,
  GardenRequestError,
  isPreviewMode,
  isStoredPreviewPlant,
  resetBackendStatusCache,
  setPreviewMode,
  type CareKind,
  type CheckupInput,
  type GardenPlant,
  type GardenSpecies,
  type PlantDraft,
  type PlantUpdate,
} from '../../lib/gardenApi';
import {
  createPreviewWeather,
  defaultTimeWeather,
  fetchGoogleWeather,
  WEATHER_LOCATIONS,
  WEATHER_THEMES,
  type LiveWeatherState,
  type NatureThemeCategory,
  type WeatherAtmosphereId,
} from '../../lib/weatherService';
import {
  acknowledgeAlertFingerprint,
  careExpiresAt,
  currentCarePresentation,
  buildPlantAlerts,
  buildWateringIntelligence,
  clearAlertAcknowledgement,
  filterEligibleCartIds,
  getHydrationEligibility,
  readAcknowledgedAlerts,
  readWaterUnitPreference,
  saveWaterUnitPreference,
  sortPlantsByActionPriority,
  type WaterVolumeUnit,
} from '../../lib/care/careIntelligence';
import { DRAFT_KEY } from './AddPlantFlow';
import {
  ATMOSPHERE_LIST,
  isDueNow,
  RENDER_MODE_KEY,
  SELECTED_PLANT_KEY,
  useReducedMotion,
  VIEW_TITLES,
  type PrimaryView,
} from './gardenShellShared';

function readDraft(): PlantDraft | null {
  try {
    return JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null') as PlantDraft | null;
  } catch {
    return null;
  }
}

function readDisable3D(): boolean {
  try {
    return localStorage.getItem(RENDER_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

const PREVIEW_SELECTED_PLANT_KEY = 'petey-preview-selected-plant-v1';

function readStoredSelectedPlantId(preview: boolean): string | null {
  try {
    if (preview) return sessionStorage.getItem(PREVIEW_SELECTED_PLANT_KEY);
    return localStorage.getItem(SELECTED_PLANT_KEY);
  } catch {
    return null;
  }
}

export function useGardenWorkspace() {
  const initialQuery = useMemo(() => new URLSearchParams(window.location.search), []);
  const requestedProfileId = initialQuery.get('action') === 'profile' ? initialQuery.get('plant') : null;

  const [view, setCurrentView] = useState<PrimaryView>(() => {
    const v = initialQuery.get('view');
    if (v === 'lab' || v === 'garden' || v === 'lens' || v === 'care' || v === 'more') return v;
    if (requestedProfileId) return 'detail';
    return 'home';
  });

  const [storedPlants, setPlants] = useState<GardenPlant[]>([]);
  const [refreshState, setRefreshState] = useState<'current' | 'checking' | 'unavailable'>('current');
  const refreshCare = useRef<(() => void) | null>(null);
  const localWriteVersion = useRef(0);
  const plantWriteVersions = useRef(new Map<string, number>());
  const acceptedSnapshotVersion = useRef(0);
  const [careClock, setCareClock] = useState(Date.now);
  const [showJournal, setShowJournal] = useState(false);
  const [checkupPlantId, setCheckupPlantId] = useState<string | null>(null);
  const plantSwitcherTrigger = useRef<HTMLButtonElement>(null);
  const pendingCareIds = useRef(new Map<string, string>());

  const plants = useMemo(
    () => storedPlants.map((plant) => currentCarePresentation(plant, careClock, refreshState === 'current')),
    [storedPlants, careClock, refreshState],
  );
  const checkupPlant = plants.find((plant) => plant.id === checkupPlantId);

  useEffect(() => {
    const refreshClock = () => setCareClock(Date.now());
    document.addEventListener('visibilitychange', refreshClock);
    const expires = storedPlants
      .map(careExpiresAt)
      .filter((time): time is number => time !== null && time > careClock);
    const timer = expires.length
      ? window.setTimeout(() => {
          refreshClock();
          if (document.visibilityState === 'visible') refreshCare.current?.();
        }, Math.max(0, Math.min(...expires) - Date.now()) + 1)
      : undefined;
    return () => {
      document.removeEventListener('visibilitychange', refreshClock);
      window.clearTimeout(timer);
    };
  }, [storedPlants, careClock]);

  const [catalog, setCatalog] = useState<GardenSpecies[]>([]);
  const [connection, setConnection] = useState<'loading' | 'ready' | 'offline'>('loading');
  const [connectionError, setConnectionError] = useState('');
  const [previewActive, setPreviewActive] = useState<boolean>(() => isPreviewMode());
  const [livePlantId, setLivePlantId] = useState(() => readStoredSelectedPlantId(false));
  const [previewPlantId, setPreviewPlantId] = useState(() => readStoredSelectedPlantId(true));
  const [profilePlantId, setProfilePlantId] = useState(requestedProfileId);
  const selectedId = previewActive ? previewPlantId : livePlantId;
  const setSelectedId = previewActive ? setPreviewPlantId : setLivePlantId;
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const [waterUnit, setWaterUnit] = useState<WaterVolumeUnit>(() => readWaterUnitPreference());
  const [technicalView, setTechnicalView] = useState(false);
  const [disable3D, setDisable3D] = useState<boolean>(() => readDisable3D());
  const [scenePaused, setScenePaused] = useState(false);

  const [acknowledgedAlerts, setAcknowledgedAlerts] = useState<Record<string, string>>(() =>
    readAcknowledgedAlerts(),
  );
  const [healthModalOpen, setHealthModalOpen] = useState(false);
  const [healthPlantId, setHealthPlantId] = useState<string | null>(null);
  const [chooseSpecies, setChooseSpecies] = useState(false);
  const [draft, setDraft] = useState<PlantDraft | null>(readDraft);

  const [gardenQuery, setGardenQuery] = useState('');
  const [gardenFilter, setGardenFilter] = useState<'all' | 'due' | 'attention' | 'resting'>('all');
  const [gardenSort, setGardenSort] = useState<'priority' | 'name' | 'species'>('priority');
  const [gardenLayout, setGardenLayout] = useState<'list' | 'grid'>('list');

  const [weather, setWeather] = useState<LiveWeatherState>(() => defaultTimeWeather());
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherMenuOpen, setWeatherMenuOpen] = useState(false);
  const [activeLocationId, setActiveLocationId] = useState<string | null>(null);
  const [gpsError, setGpsError] = useState('');
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [themeCategoryFilter, setThemeCategoryFilter] = useState<NatureThemeCategory | 'all'>('all');
  const [stageParallax, setStageParallax] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const [playCount, setPlayCount] = useState(0);
  const [reactionKind, setReactionKind] = useState<'pet' | 'water' | 'observation'>('pet');
  const [stageToast, setStageToast] = useState<{ message: string; greeting: boolean } | null>(null);
  const [carePendingId, setCarePendingId] = useState<string | null>(null);
  const [careError, setCareError] = useState('');
  const [careNotice, setCareNotice] = useState('');
  const [showCheckChoices, setShowCheckChoices] = useState(false);
  const [justRecordedAction, setJustRecordedAction] = useState<{
    plantId: string;
    kind: CareKind;
  } | null>(null);
  const [cartPlantIds, setCartPlantIds] = useState<string[]>(() => {
    try {
      const raw = sessionStorage.getItem('petey-hydration-cart-v1');
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });
  const [cartBatchBusy, setCartBatchBusy] = useState(false);

  const reduced = useReducedMotion();
  const toastTimer = useRef<number | null>(null);
  const weatherRequest = useRef<AbortController | null>(null);
  const careInFlight = useRef(false);
  const deepLinkHandled = useRef(false);
  const initialGardenRequest = useRef<AbortController | null>(null);

  const setView = useCallback((next: PrimaryView) => {
    deepLinkHandled.current = true;
    if (next !== 'home') {
      setSwitcherOpen(false);
      setWeatherMenuOpen(false);
    }
    setCurrentView(next);
  }, []);

  useEffect(() => {
    document.title = VIEW_TITLES[view];
  }, [view]);

  useEffect(() => {
    const onQuota = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const loadGardenData = useCallback(async () => {
    initialGardenRequest.current?.abort();
    const controller = new AbortController();
    initialGardenRequest.current = controller;
    const { signal } = controller;
    setConnection('loading');
    setConnectionError('');
    try {
      let writeVersion = localWriteVersion.current;
      const [initialRecords, species] = await Promise.all([
        gardenApi.plants(signal),
        gardenApi.species(signal),
      ]);
      let records = initialRecords;
      while (!signal.aborted && writeVersion !== localWriteVersion.current) {
        writeVersion = localWriteVersion.current;
        records = await gardenApi.plants(signal);
      }
      if (signal.aborted) return;
      const linkedPlant = !requestedProfileId && !deepLinkHandled.current ? initialQuery.get('plant') : null;
      const linkedPlantId = records.find(plant => plant.id === linkedPlant)?.id;
      const defaultId = sortPlantsByActionPriority(records)[0]?.id ?? null;
      const storedLiveId = previewActive ? null : readStoredSelectedPlantId(false);
      // Older builds stored preview and live selections under the same key.
      const legacyPreviewId = storedLiveId && !records.some(plant => plant.id === storedLiveId)
        && isStoredPreviewPlant(storedLiveId) ? storedLiveId : null;
      acceptedSnapshotVersion.current += 1;
      setPlants(records);
      setCatalog(species);
      setSelectedId((prev) => linkedPlantId ?? (prev !== legacyPreviewId ? prev : null) ?? defaultId);
      setRefreshState('current');
      setConnection('ready');
    } catch (err) {
      if (signal.aborted) return;
      setConnection('offline');
      setConnectionError(
        err instanceof BackendUnavailableError || err instanceof Error
          ? err.message
          : 'Could not reach the Petey Plant backend.',
      );
    }
  }, [initialQuery, previewActive, requestedProfileId, setSelectedId]);

  useEffect(() => {
    void loadGardenData();
    return () => initialGardenRequest.current?.abort();
  }, [loadGardenData, previewActive]);

  useEffect(() => {
    if (connection === 'ready' || previewActive) return;
    function reconnect() {
      resetBackendStatusCache();
      void loadGardenData();
    }
    window.addEventListener('online', reconnect);
    return () => window.removeEventListener('online', reconnect);
  }, [connection, loadGardenData, previewActive]);

  // Re-read after an overlapping save because response order does not establish
  // which snapshot reflects the latest committed plant.
  useEffect(() => {
    if (connection !== 'ready' || previewActive) return;
    let controller: AbortController | undefined;
    function markOffline() {
      controller?.abort();
      setRefreshState('unavailable');
    }
    async function refresh() {
      if (!navigator.onLine) {
        markOffline();
        return;
      }
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      setRefreshState('checking');
      try {
        while (!signal.aborted) {
          const writeVersion = localWriteVersion.current;
          const records = await gardenApi.plants(signal);
          if (signal.aborted) return;
          if (writeVersion !== localWriteVersion.current) continue;
          acceptedSnapshotVersion.current += 1;
          setPlants(records);
          setLivePlantId((id) => id ?? sortPlantsByActionPriority(records)[0]?.id ?? null);
          setRefreshState('current');
          return;
        }
      } catch {
        if (!signal.aborted) setRefreshState('unavailable');
      }
    }
    function refreshWhenVisible() {
      if (document.visibilityState === 'visible') void refresh();
    }
    refreshCare.current = refresh;
    document.addEventListener('visibilitychange', refreshWhenVisible);
    window.addEventListener('online', refreshWhenVisible);
    window.addEventListener('offline', markOffline);
    if (!navigator.onLine) markOffline();
    return () => {
      controller?.abort();
      refreshCare.current = null;
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      window.removeEventListener('online', refreshWhenVisible);
      window.removeEventListener('offline', markOffline);
    };
  }, [connection, previewActive]);

  useEffect(() => {
    if (deepLinkHandled.current || connection !== 'ready') return;
    deepLinkHandled.current = true;
    const requestedPlant = initialQuery.get('plant');
    const requestedAction = initialQuery.get('action');
    if (requestedPlant && plants.some((p) => p.id === requestedPlant)) {
      if (requestedAction === 'check') {
        setCheckupPlantId(requestedPlant);
      } else if (requestedAction === 'profile') {
        setCurrentView('detail');
      }
    }
  }, [initialQuery, plants, connection]);

  useEffect(() => {
    const controller = new AbortController();
    weatherRequest.current = controller;
    const initialLoc = WEATHER_LOCATIONS[0];
    setWeatherLoading(true);
    void fetchGoogleWeather(initialLoc.lat, initialLoc.lng, initialLoc.label, controller.signal)
      .then((live) => {
        if (!controller.signal.aborted && live) {
          setWeather(live);
          setActiveLocationId(initialLoc.id);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setWeatherLoading(false);
      });
    return () => weatherRequest.current?.abort();
  }, []);

  useEffect(() => {
    setShowCheckChoices(false);
    setCareNotice('');
    setCareError('');
    setStageToast(null);
    setSwitcherOpen(false);
  }, [selectedId, profilePlantId, previewActive]);

  const selectedPlantExists = storedPlants.some((plant) => plant.id === selectedId);
  useEffect(() => {
    if (selectedId && selectedPlantExists) {
      try {
        if (previewActive) sessionStorage.setItem(PREVIEW_SELECTED_PLANT_KEY, selectedId);
        else localStorage.setItem(SELECTED_PLANT_KEY, selectedId);
      } catch {
        // Ignore storage restrictions
      }
    }
  }, [previewActive, selectedId, selectedPlantExists]);

  const prioritizedPlants = useMemo(() => sortPlantsByActionPriority(plants), [plants]);
  const activePlant = plants.find((plant) => plant.id === selectedId) ?? null;
  const activePlantId = activePlant?.id;
  const displayedPlantId = useRef(activePlantId);
  useEffect(() => {
    displayedPlantId.current = activePlantId;
  }, [activePlantId]);
  const profilePlant = view === 'detail' ? plants.find((plant) => plant.id === profilePlantId) ?? null : null;
  const weatherTheme = WEATHER_THEMES[weather.atmosphere];

  const activeIntel = useMemo(
    () =>
      activePlant
        ? buildWateringIntelligence(activePlant, {
            unit: waterUnit,
            weather,
            justRecordedAction,
          })
        : null,
    [activePlant, waterUnit, weather, justRecordedAction],
  );
  const profileIntel = profilePlant && buildWateringIntelligence(profilePlant, { unit: waterUnit, weather, justRecordedAction });

  const allAlerts = useMemo(
    () => buildPlantAlerts(plants, acknowledgedAlerts),
    [plants, acknowledgedAlerts],
  );
  const activeAlerts = useMemo(() => allAlerts.filter((a) => !a.acknowledged), [allAlerts]);
  const ackedAlerts = useMemo(() => allAlerts.filter((a) => a.acknowledged), [allAlerts]);

  const careGroups = useMemo(() => {
    const waiting = prioritizedPlants.filter((p) => p.status === 'wait');
    const resting = prioritizedPlants.filter((p) => p.status === 'rest');
    return { waiting, resting };
  }, [prioritizedPlants]);

  const filteredGarden = useMemo(() => {
    const q = gardenQuery.trim().toLowerCase();
    const list = prioritizedPlants.filter((p) => {
      if (q && !`${p.name} ${p.species_id ?? ''} ${p.common_name ?? ''}`.toLowerCase().includes(q)) {
        return false;
      }
      if (gardenFilter === 'due') return isDueNow(p);
      if (gardenFilter === 'attention') return p.status === 'details';
      if (gardenFilter === 'resting') return p.status === 'rest' || p.status === 'wait';
      return true;
    });
    if (gardenSort === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (gardenSort === 'species') {
      return [...list].sort((a, b) => (a.species_id ?? '').localeCompare(b.species_id ?? ''));
    }
    return list;
  }, [prioritizedPlants, gardenQuery, gardenFilter, gardenSort]);

  function flashStageToast(message: string, greeting = false) {
    setStageToast({ message, greeting });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setStageToast(null), 2400);
  }

  function triggerCompanionGreet(message?: string) {
    setReactionKind('pet');
    setPlayCount((c) => c + 1);
    flashStageToast(
      message ?? (activeIntel ? activeIntel.companionSpeech.message : `${activePlant?.name ?? 'Companion'} says hello`),
      true,
    );
  }

  function handleUnitChange(next: WaterVolumeUnit) {
    setWaterUnit(next);
    saveWaterUnitPreference(next);
  }

  function handleToggleDisable3D() {
    setDisable3D((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(RENDER_MODE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }

  function handleAcknowledgeAlert(fingerprint: string) {
    setAcknowledgedAlerts(acknowledgeAlertFingerprint(fingerprint));
  }

  function handleRestoreAlert(fingerprint: string) {
    setAcknowledgedAlerts(clearAlertAcknowledgement(fingerprint));
  }

  function togglePreviewMode(enable: boolean) {
    if (enable === previewActive) return;
    initialGardenRequest.current?.abort();
    acceptedSnapshotVersion.current += 1;
    setConnection('loading');
    setPlants([]);
    setPreviewMode(enable);
    setPreviewActive(enable);
    if (!enable) resetBackendStatusCache();
  }

  function retryBackendConnection() {
    resetBackendStatusCache();
    if (refreshCare.current) refreshCare.current();
    else void loadGardenData();
  }

  function startWeatherRequest() {
    weatherRequest.current?.abort();
    const controller = new AbortController();
    weatherRequest.current = controller;
    setGpsError('');
    setWeatherLoading(true);
    return controller.signal;
  }

  async function loadSelectedWeather(
    location: { id: string; lat: number; lng: number; label: string },
    signal: AbortSignal,
  ) {
    if (signal.aborted) return;
    const live = await fetchGoogleWeather(location.lat, location.lng, location.label, signal);
    if (signal.aborted) return;
    setWeatherLoading(false);
    if (live) {
      setWeather(live);
      setActiveLocationId(location.id);
      if (location.id === 'gps') setWeatherMenuOpen(false);
      flashStageToast(`Live weather · ${location.label}`);
    } else {
      setGpsError(`Live weather for ${location.label} is unavailable. You can still choose a theme below.`);
    }
  }

  function selectLocationPreset(presetId: string) {
    const preset = WEATHER_LOCATIONS.find((l) => l.id === presetId);
    if (preset) void loadSelectedWeather(preset, startWeatherRequest());
  }

  function requestUserGpsWeather() {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported in this browser.');
      return;
    }
    const signal = startWeatherRequest();
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        void loadSelectedWeather({ id: 'gps', lat: coords.latitude, lng: coords.longitude, label: 'Your location' }, signal);
      },
      () => {
        if (signal.aborted) return;
        setWeatherLoading(false);
        setGpsError('Could not get your location. Pick a city or a weather preview.');
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  }

  function selectAtmospherePreview(id: WeatherAtmosphereId) {
    weatherRequest.current?.abort();
    setWeatherLoading(false);
    setActiveLocationId(null);
    setGpsError('');
    setWeather(createPreviewWeather(id));
  }

  function cycleNextNatureTheme() {
    const currentIndex = ATMOSPHERE_LIST.indexOf(weather.atmosphere);
    const nextId = ATMOSPHERE_LIST[(currentIndex + 1) % ATMOSPHERE_LIST.length];
    selectAtmospherePreview(nextId);
    flashStageToast(`Nature biome · ${WEATHER_THEMES[nextId].label}`);
  }

  function startAddPlant(species?: string, manual = false) {
    setChooseSpecies(manual);
    const match = catalog.find((entry) => entry.id === species);
    setDraft(
      match
        ? { id: createUuid(), species_id: match.id, name: match.name, drainage: 'unknown' }
        : readDraft() ?? { id: createUuid(), species_id: null, name: '', drainage: 'unknown' },
    );
    setView('add');
  }

  async function savePlant(plantId: string, write: () => Promise<GardenPlant>, signal?: AbortSignal) {
    const snapshotVersion = acceptedSnapshotVersion.current;
    const plantVersion = plantWriteVersions.current.get(plantId) ?? 0;
    let updated: GardenPlant;
    try {
      updated = await write();
    } catch (error) {
      // A lost reply can follow a committed write. Suspend dated actions while checking.
      if (!(error instanceof GardenRequestError) || error.status >= 500 || error.status === 409) {
        refreshCare.current?.();
      }
      throw error;
    }
    if (updated.id !== plantId) {
      refreshCare.current?.();
      throw new Error('Petey received a different plant. Reopen the record and try again.');
    }

    const latestPlantVersion = plantWriteVersions.current.get(plantId) ?? 0;
    plantWriteVersions.current.set(plantId, latestPlantVersion + 1);
    localWriteVersion.current += 1;
    if (signal?.aborted || snapshotVersion !== acceptedSnapshotVersion.current || plantVersion !== latestPlantVersion) {
      // A snapshot or another save was accepted while this request was pending.
      // Read again because responses can arrive out of database commit order.
      refreshCare.current?.();
      return updated;
    }

    setPlants((cur) =>
      cur.some((item) => item.id === updated.id)
        ? cur.map((item) => (item.id === updated.id ? updated : item))
        : [updated, ...cur],
    );
    return updated;
  }

  function createPlant(draft: PlantDraft) {
    return savePlant(draft.id, () => gardenApi.create(draft));
  }

  async function patchPlantDetails(plantId: string, patch: PlantUpdate) {
    await savePlant(plantId, () => gardenApi.update(plantId, patch));
  }

  function confirmCheckup(plantId: string, assessmentId: string, input: CheckupInput, signal?: AbortSignal) {
    return savePlant(plantId, () => gardenApi.confirm(plantId, assessmentId, input, signal), signal);
  }

  function closeCheckup(saved: boolean) {
    setCheckupPlantId(null);
    if (!saved || view !== 'home' || checkupPlant?.id !== activePlant?.id || !activePlant
      || activePlant.species_id !== 'Monstera deliciosa') return;
    setReactionKind('observation');
    setPlayCount((count) => count + 1);
    flashStageToast(`Observation saved for ${activePlant.name}.`);
  }

  function openHealthModal(plantId: string | null = null) {
    setHealthPlantId(plantId);
    setHealthModalOpen(true);
  }

  function openPlantProfile(plantId: string, journal = false) {
    setShowJournal(journal);
    setProfilePlantId(plantId);
    setView('detail');
  }

  const validCartPlantIds = useMemo(
    () => filterEligibleCartIds(cartPlantIds, plants),
    [cartPlantIds, plants],
  );

  useEffect(() => {
    if (connection !== 'ready' || refreshState !== 'current') return;
    if (validCartPlantIds.length !== cartPlantIds.length) setCartPlantIds(validCartPlantIds);
    try {
      sessionStorage.setItem('petey-hydration-cart-v1', JSON.stringify(validCartPlantIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartPlantIds, connection, refreshState, validCartPlantIds]);

  function toggleCartPlant(plantId: string) {
    const plant = plants.find((p) => p.id === plantId);
    if (!plant) return;
    setCartPlantIds((prev) => {
      if (prev.includes(plantId)) return prev.filter((id) => id !== plantId);
      if (getHydrationEligibility(plant) !== 'eligible') return prev;
      return [...prev, plantId];
    });
  }

  function queueAllReadyToCart() {
    setCartPlantIds(
      prioritizedPlants.filter((p) => getHydrationEligibility(p) === 'eligible').map((p) => p.id),
    );
  }

  function clearHydrationCart() {
    setCartPlantIds([]);
  }

  async function persistCare(plantId: string, kind: CareKind) {
    const key = `petey-pending-care:${plantId}:${kind}`;
    let id = pendingCareIds.current.get(key);
    try { id ??= sessionStorage.getItem(key) ?? undefined; } catch { /* Use in-memory retry ID. */ }
    id ??= createUuid();
    pendingCareIds.current.set(key, id);
    try { sessionStorage.setItem(key, id); } catch { /* Use in-memory retry ID. */ }
    const saved = await savePlant(plantId, () => gardenApi.record(plantId, { id, kind }));
    pendingCareIds.current.delete(key);
    try { sessionStorage.removeItem(key); } catch { /* Server confirmed. */ }
    return saved;
  }

  async function confirmCartRound(plantsInCart: GardenPlant[]) {
    if (careInFlight.current || plantsInCart.length === 0) return;
    careInFlight.current = true;
    setCartBatchBusy(true);
    setCareError('');
    setCareNotice('');
    const succeededIds: string[] = [];
    const failedNames: string[] = [];

    try {
      for (const plant of plantsInCart) {
        try {
          const updated = await persistCare(plant.id, 'watered');
          succeededIds.push(updated.id);
          setJustRecordedAction({ plantId: updated.id, kind: 'watered' });
        } catch {
          failedNames.push(plant.name);
        }
      }

      if (succeededIds.length > 0) {
        setCartPlantIds((prev) => prev.filter((id) => !succeededIds.includes(id)));
        if (displayedPlantId.current && succeededIds.includes(displayedPlantId.current)) {
          setReactionKind('water');
          setPlayCount((c) => c + 1);
        }
        setCareNotice(
          `Watering recorded for ${succeededIds.length} ${succeededIds.length === 1 ? 'plant' : 'plants'}. Reassessment pending.`,
        );
      }
      if (failedNames.length > 0) {
        setCareError(
          `Could not record watering for ${failedNames.join(', ')}. Those plants remain in your Hydration Cart.`,
        );
      }
    } finally {
      careInFlight.current = false;
      setCartBatchBusy(false);
    }
  }

  async function recordCareForPlant(plant: GardenPlant, kind: CareKind) {
    if (careInFlight.current) return;
    careInFlight.current = true;
    setCarePendingId(plant.id);
    setCareError('');
    setCareNotice('');
    try {
      const updated = await persistCare(plant.id, kind);
      setShowCheckChoices(false);
      setJustRecordedAction({ plantId: updated.id, kind });
      const isDisplayed = displayedPlantId.current === updated.id;
      if (kind === 'watered') {
        setCartPlantIds((prev) => prev.filter((id) => id !== updated.id));
        setCareNotice(`Watering logged for ${updated.name}. Reassessment pending.`);
      } else {
        setCareNotice(`Soil observation saved for ${updated.name}.`);
      }
      if (isDisplayed) {
        setReactionKind(kind === 'watered' ? 'water' : 'pet');
        setPlayCount((c) => c + 1);
        flashStageToast(kind === 'watered' ? `Action recorded · ${updated.name}`
          : kind === 'moist' ? 'Moist mix noted · hold watering' : 'Observation saved');
      }
    } catch (failure) {
      setCareError(
        failure instanceof Error
          ? failure.message
          : 'Could not save this care action. Nothing was marked complete.',
      );
    } finally {
      careInFlight.current = false;
      setCarePendingId(null);
    }
  }

  const checkedHealthPlant = plants.find((p) => p.id === healthPlantId);

  return {
    view,
    setView,
    plants,
    prioritizedPlants,
    activePlant,
    profilePlant,
    profileIntel,
    activeIntel,
    catalog,
    connection,
    connectionError,
    refreshState,
    previewActive,
    selectedId,
    setSelectedId,
    switcherOpen,
    setSwitcherOpen,
    plantSwitcherTrigger,
    waterUnit,
    handleUnitChange,
    technicalView,
    setTechnicalView,
    disable3D,
    handleToggleDisable3D,
    scenePaused,
    setScenePaused,
    activeAlerts,
    ackedAlerts,
    careGroups,
    filteredGarden,
    gardenQuery,
    setGardenQuery,
    gardenFilter,
    setGardenFilter,
    gardenSort,
    setGardenSort,
    gardenLayout,
    setGardenLayout,
    weather,
    weatherTheme,
    weatherLoading,
    weatherMenuOpen,
    setWeatherMenuOpen,
    activeLocationId,
    gpsError,
    gmpQuotaExceeded,
    themeCategoryFilter,
    setThemeCategoryFilter,
    stageParallax,
    setStageParallax,
    playCount,
    reactionKind,
    stageToast,
    carePendingId,
    careError,
    careNotice,
    careNoticePlantId: justRecordedAction?.plantId,
    showCheckChoices,
    setShowCheckChoices,
    validCartPlantIds,
    cartBatchBusy,
    reduced,
    checkupPlant,
    setCheckupPlantId,
    healthModalOpen,
    setHealthModalOpen,
    healthPlantId,
    checkedHealthPlant,
    chooseSpecies,
    draft,
    setDraft,
    triggerCompanionGreet,
    handleAcknowledgeAlert,
    handleRestoreAlert,
    togglePreviewMode,
    retryBackendConnection,
    selectLocationPreset,
    requestUserGpsWeather,
    selectAtmospherePreview,
    cycleNextNatureTheme,
    startAddPlant,
    createPlant,
    confirmCheckup,
    closeCheckup,
    showJournal,
    patchPlantDetails,
    openHealthModal,
    openPlantProfile,
    toggleCartPlant,
    queueAllReadyToCart,
    clearHydrationCart,
    confirmCartRound,
    recordCareForPlant,
  };
}
