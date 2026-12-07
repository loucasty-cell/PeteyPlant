import { useEffect, useRef, useState } from 'react';
import { Hand, RotateCcw, RotateCw, ScanLine, SlidersHorizontal } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import type { WeatherAtmosphereTheme } from '../../lib/weatherService';
import { WeatherBackdrop } from './WeatherBackdrop';
import './monstera-room.css';

export type PotTurn = { seq: number; action: 'left' | 'right' | 'reset' };

export function useRoomPeriod(active: boolean) {
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    if (!active) return;
    const update = () => setHour(new Date().getHours());
    update();
    const timer = window.setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [active]);
  if (hour < 6 || hour >= 21) return 'night';
  if (hour >= 17) return 'evening';
  if (hour >= 16) return 'golden';
  return hour < 12 ? 'morning' : 'afternoon';
}

export function MonsteraRoom({ name, period, theme, lampOn, controlsOpen, weatherOpen,
  onLamp, onWeather, onTurn, onGreet, onControlsOpen, onProfile, onJournal }: {
  name: string;
  period: ReturnType<typeof useRoomPeriod>;
  theme: WeatherAtmosphereTheme;
  lampOn: boolean;
  controlsOpen: boolean;
  weatherOpen: boolean;
  onLamp: () => void;
  onWeather: (trigger: HTMLButtonElement) => void;
  onTurn: (action: PotTurn['action']) => void;
  onGreet: () => void;
  onControlsOpen: (open: boolean) => void;
  onProfile: () => void;
  onJournal: () => void;
}) {
  const reduced = useReducedMotion();
  const dockTrigger = useRef<HTMLButtonElement>(null);
  const greeting = period === 'golden' ? 'afternoon' : period === 'night' ? 'evening' : period;

  return (
    <>
      <div className="monstera-room-scenery" aria-hidden="true">
        <div className="monstera-room-window">
          <WeatherBackdrop theme={theme} throughWindow />
          <div className="monstera-room-window-cross" />
          <div className="monstera-room-curtain" />
        </div>
        <div className="monstera-room-glow" />
        <div className="monstera-room-shelf" />
      </div>
      <div className="monstera-room-greeting">
        <span>Good {greeting}</span>
        <button type="button" className="monstera-room-name petey-plant-name" onClick={onProfile}
          aria-label={`View ${name}’s profile`}>{name}</button>
      </div>
      <button type="button" className="monstera-window-target" aria-label="Look out the window"
        aria-expanded={weatherOpen} aria-controls={weatherOpen ? 'petey-outdoor-atmosphere' : undefined}
        onClick={(event) => onWeather(event.currentTarget)} />
      <button type="button" className="monstera-room-lamp" aria-label="Room lamp" aria-pressed={lampOn}
        title="Room lamp" onClick={onLamp}>
        <span className="monstera-lamp-art" aria-hidden="true"><i /><b /></span>
      </button>
      <button type="button" className="monstera-notebook" aria-label="Plant journal" title="Plant journal" onClick={onJournal}>
        <span className="monstera-notebook-cover" aria-hidden="true"><i /><b /></span>
      </button>
      <div className="monstera-room-controls" onKeyDown={(event) => {
        if (event.key !== 'Escape' || !controlsOpen) return;
        event.stopPropagation();
        onControlsOpen(false);
        dockTrigger.current?.focus();
      }}>
        <button type="button" className="petey-instrument" ref={dockTrigger} aria-label="Companion controls"
          title="Companion controls" aria-expanded={controlsOpen}
          aria-controls={controlsOpen ? 'monstera-controls' : undefined}
          onClick={() => onControlsOpen(!controlsOpen)}><SlidersHorizontal aria-hidden="true" /></button>
        {controlsOpen && (
          <motion.div id="monstera-controls" className="monstera-instrument-dock" role="group" aria-label="Companion instruments"
            initial={reduced ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
            transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 33 }}>
            <button type="button" className="petey-instrument" aria-label={`Greet ${name}`} title={`Greet ${name}`} onClick={onGreet}><Hand aria-hidden="true" /></button>
            <div className="monstera-room-rotation">
              <button type="button" className="petey-instrument" aria-label="Turn pot left" title="Turn pot left" onClick={() => onTurn('left')}><RotateCcw aria-hidden="true" /></button>
              <button type="button" className="petey-instrument" aria-label="Turn pot right" title="Turn pot right" onClick={() => onTurn('right')}><RotateCw aria-hidden="true" /></button>
              <button type="button" className="petey-instrument" aria-label="Reset pot view" title="Reset pot view" onClick={() => onTurn('reset')}><ScanLine aria-hidden="true" /></button>
            </div>
          </motion.div>
        )}
      </div>
    </>
  );
}
