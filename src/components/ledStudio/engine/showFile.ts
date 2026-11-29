import type {
  ChoreoCue,
  ChoreoDirection,
  ChoreoFormation,
  ChoreoMotion,
  ChoreoTransition,
} from '../types';
import {
  CHOREO_FORMATIONS,
  CHOREO_MOTIONS,
  CHOREO_TRANSITIONS,
  createChoreoCue,
} from './choreography';

export interface ChoreographyShowFile {
  schema: string;
  title?: string;
  exportedAt?: string;
  bpm: number;
  timeScale: number;
  loop: boolean;
  cues: ChoreoCue[];
}

const SCHEMA = 'gridline.choreography/v2';
/** Guard rail so a malformed file cannot stall the editor. */
const MAX_CUES = 200;

const MOTIONS = new Set<string>(CHOREO_MOTIONS.map((entry) => entry.id));
const FORMATIONS = new Set<string>(CHOREO_FORMATIONS.map((entry) => entry.id));
const TRANSITIONS = new Set<string>(CHOREO_TRANSITIONS.map((entry) => entry.id));

const DEFAULT_ACCENT = '#22d3ee';

const pick = <T extends string>(value: unknown, allowed: Set<string>, fallback: T): T =>
  typeof value === 'string' && allowed.has(value) ? (value as T) : fallback;

/** Numbers from disk may be NaN, null, strings or huge; keep them usable. */
const finite = (value: unknown, fallback: number, min: number, max: number): number => {
  const number =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
};

/**
 * Only inline images and http(s)/blob URLs are allowed into a show. Anything
 * with an active scheme (`javascript:`, `vbscript:`, `file:`) is dropped so a
 * shared show file cannot smuggle script into the LED wall.
 */
function sanitizeAssetUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const url = value.trim();
  if (!url) return null;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(url);
  if (!scheme) return url; // same-origin relative path
  const protocol = scheme[1].toLowerCase();
  if (protocol === 'data') {
    return /^data:image\//i.test(url) ? url : null;
  }
  if (protocol === 'http' || protocol === 'https' || protocol === 'blob') return url;
  return null;
}

function sanitizeCue(raw: unknown, index: number): ChoreoCue {
  if (!raw || typeof raw !== 'object') {
    throw new Error(`Cue ${index + 1} is not an object`);
  }
  const cue = raw as Record<string, unknown>;
  const assets = Array.isArray(cue.assetUrls)
    ? cue.assetUrls
        .map(sanitizeAssetUrl)
        .filter((url): url is string => Boolean(url))
    : [];
  const castSlots = Array.isArray(cue.castSlots)
    ? cue.castSlots
        .map((slot) => (typeof slot === 'number' && Number.isFinite(slot) ? Math.round(slot) : 0))
        .filter((slot) => slot >= 1)
    : undefined;

  return createChoreoCue(assets, {
    id: typeof cue.id === 'string' && cue.id.trim() ? cue.id.trim() : undefined,
    name: typeof cue.name === 'string' && cue.name.trim() ? cue.name.trim().slice(0, 80) : undefined,
    motion: pick<ChoreoMotion>(cue.motion, MOTIONS, 'orbit'),
    formation: pick<ChoreoFormation>(cue.formation, FORMATIONS, 'troupe'),
    transition: pick<ChoreoTransition>(cue.transition, TRANSITIONS, 'glide'),
    direction: (cue.direction === -1 ? -1 : 1) as ChoreoDirection,
    durationBeats: finite(cue.durationBeats, 8, 1, 64),
    speed: finite(cue.speed, 1, 0.1, 4),
    intensity: finite(cue.intensity, 0.72, 0, 1),
    transitionMs: finite(cue.transitionMs, 1200, 0, 8000),
    assetUrls: assets,
    castSlots,
    accent: typeof cue.accent === 'string' && /^#[0-9a-f]{3,8}$/i.test(cue.accent) ? cue.accent : DEFAULT_ACCENT,
  });
}

/** Parse an imported show file, rejecting anything that is not a valid show. */
export function parseChoreographyShow(raw: string): ChoreographyShowFile {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error('That file is not valid JSON — pick a choreography show exported from the studio');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Invalid show file structure');
  }
  const file = data as Record<string, unknown>;
  if (file.schema !== SCHEMA) {
    throw new Error(`Unsupported choreography schema: ${String(file.schema ?? 'none')}`);
  }
  if (!Array.isArray(file.cues) || file.cues.length === 0) {
    throw new Error('Show file contains no cues');
  }
  if (file.cues.length > MAX_CUES) {
    throw new Error(`Show file has ${file.cues.length} cues — the limit is ${MAX_CUES}`);
  }

  const cues = file.cues.map(sanitizeCue);

  return {
    schema: SCHEMA,
    title: typeof file.title === 'string' ? file.title.slice(0, 200) : undefined,
    exportedAt: typeof file.exportedAt === 'string' ? file.exportedAt.slice(0, 40) : undefined,
    bpm: Math.round(finite(file.bpm, 120, 20, 240)),
    timeScale: finite(file.timeScale, 0.65, 0.1, 1.5),
    loop: typeof file.loop === 'boolean' ? file.loop : true,
    cues,
  };
}
