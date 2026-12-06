import { useEffect, useState } from 'react';
import { BookOpen, Droplets, Hand, Lamp, RotateCcw, RotateCw, ScanLine } from 'lucide-react';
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
  return hour < 6 || hour >= 17 ? 'evening' : hour < 12 ? 'morning' : 'afternoon';
}

export function MonsteraRoom({ name, period, theme, lampOn, canCheck, weatherOpen,
  onLamp, onWeather, onTurn, onGreet, onCheck, onJournal }: {
  name: string;
  period: ReturnType<typeof useRoomPeriod>;
  theme: WeatherAtmosphereTheme;
  lampOn: boolean;
  canCheck: boolean;
  weatherOpen: boolean;
  onLamp: () => void;
  onWeather: (trigger: HTMLButtonElement) => void;
  onTurn: (action: PotTurn['action']) => void;
  onGreet: () => void;
  onCheck: () => void;
  onJournal: () => void;
}) {
  return (
    <>
      <div className="monstera-room-scenery" aria-hidden="true">
        <div className="monstera-room-window">
          <WeatherBackdrop theme={theme} />
          <div className="monstera-room-window-cross" />
          <div className="monstera-room-curtain" />
        </div>
        <div className="monstera-room-glow" />
        <div className="monstera-room-shelf" />
      </div>
      <div className="monstera-room-greeting">
        <span>Good {period}</span>
        <strong className="petey-plant-name">{name}</strong>
      </div>
      <button type="button" className="monstera-window-target" aria-label="Look out the window"
        aria-expanded={weatherOpen} aria-controls={weatherOpen ? "petey-outdoor-atmosphere" : undefined}
        onClick={(event) => onWeather(event.currentTarget)} />
      <button type="button" className="monstera-room-lamp" aria-label="Room lamp" aria-pressed={lampOn}
        title="Room lamp" onClick={onLamp}><Lamp aria-hidden="true" /></button>
      <div className="monstera-room-controls" role="group" aria-label="Room interactions">
        <button type="button" aria-label={`Greet ${name}`} title={`Greet ${name}`} onClick={onGreet}><Hand aria-hidden="true" /></button>
        <div className="monstera-room-rotation">
          <button type="button" aria-label="Turn pot left" title="Turn pot left" onClick={() => onTurn('left')}><RotateCcw aria-hidden="true" /></button>
          <button type="button" aria-label="Turn pot right" title="Turn pot right" onClick={() => onTurn('right')}><RotateCw aria-hidden="true" /></button>
          <button type="button" aria-label="Reset pot view" title="Reset pot view" onClick={() => onTurn('reset')}><ScanLine aria-hidden="true" /></button>
        </div>
      </div>
      <div className="monstera-room-objects" role="group" aria-label="Plant records">
        <button type="button" disabled={!canCheck} onClick={onCheck}><Droplets aria-hidden="true" /><span>Check plant</span></button>
        <button type="button" onClick={onJournal}><BookOpen aria-hidden="true" /><span>Journal</span></button>
      </div>
    </>
  );
}
