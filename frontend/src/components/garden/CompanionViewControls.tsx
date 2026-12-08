import { Minus, Plus } from 'lucide-react';

export const DEFAULT_COMPANION_ZOOM = 1.12;
const ZOOM_LEVELS = [0.94, DEFAULT_COMPANION_ZOOM, 1.22, 1.32] as const;

export function CompanionViewControls({ zoom, onZoom }: { zoom: number; onZoom: (zoom: number) => void }) {
  const step = ZOOM_LEVELS.findIndex(level => level === zoom);
  const canZoomIn = step < ZOOM_LEVELS.length - 1;
  const canZoomOut = step > 0;
  return (
    <div className="companion-zoom" role="group" aria-label="Companion zoom">
      <button type="button" aria-label="Zoom in plant" aria-disabled={!canZoomIn}
        onClick={() => { if (canZoomIn) onZoom(ZOOM_LEVELS[step + 1]); }}>
        <Plus aria-hidden="true" />
      </button>
      <button type="button" aria-label="Zoom out plant" aria-disabled={!canZoomOut}
        onClick={() => { if (canZoomOut) onZoom(ZOOM_LEVELS[step - 1]); }}>
        <Minus aria-hidden="true" />
      </button>
    </div>
  );
}
