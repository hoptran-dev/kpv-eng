import type {
  HourId,
  LiturgicalSection,
  VestmentColor,
} from '../types/liturgy';

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return new Date();
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function shiftIsoDate(iso: string, deltaDays: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + deltaDays);
  return formatIsoDate(d);
}

export function formatDisplayDate(iso: string, short = false): string {
  const d = parseIsoDate(iso);
  if (short) {
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getSuggestedHour(localHour24: number): HourId {
  if (localHour24 >= 0 && localHour24 < 5) return 'invitatory';
  if (localHour24 >= 5 && localHour24 < 10) return 'lauds';
  if (localHour24 >= 10 && localHour24 < 16) return 'daytime';
  if (localHour24 >= 16 && localHour24 < 20) return 'vespers';
  return 'compline';
}

export function getVestmentMeta(color: VestmentColor): {
  label: string;
  swatch: string;
  border: string;
} {
  switch (color) {
    case 'purple':
      return {
        label: 'Purple',
        swatch: '#6B3F8E',
        border: 'rgba(107, 63, 142, 0.35)',
      };
    case 'white':
      return {
        label: 'White',
        swatch: '#EFECE3',
        border: 'rgba(140, 128, 108, 0.45)',
      };
    case 'gold':
      return {
        label: 'White / Gold',
        swatch: '#B88928',
        border: 'rgba(184, 137, 40, 0.4)',
      };
    case 'red':
      return {
        label: 'Red',
        swatch: '#9B1F28',
        border: 'rgba(155, 31, 40, 0.35)',
      };
    case 'rose':
      return {
        label: 'Rose',
        swatch: '#C5708A',
        border: 'rgba(197, 112, 138, 0.4)',
      };
    case 'green':
    default:
      return {
        label: 'Green',
        swatch: '#2F6B48',
        border: 'rgba(47, 107, 72, 0.35)',
      };
  }
}

export function normalizeVestmentColor(value: string | undefined): VestmentColor {
  const normalized = (value || '').toLowerCase();
  if (normalized.includes('rose') || normalized.includes('pink')) return 'rose';
  if (normalized.includes('violet') || normalized.includes('purple')) return 'purple';
  if (normalized.includes('red') || normalized.includes('crimson')) return 'red';
  if (normalized.includes('gold')) return 'gold';
  if (normalized.includes('white')) return 'white';
  return 'green';
}

export function extractJsonFromText<T>(raw: string): T {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    throw new Error('Model returned an empty response.');
  }

  // Direct parse first
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    // Strip ```json ... ``` fences if present
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch?.[1]) {
      return JSON.parse(fenceMatch[1].trim()) as T;
    }

    // Fallback: slice outer object
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1)) as T;
    }

    throw new Error('Could not parse structured data from the response.');
  }
}

export function flattenSectionsForSpeech(sections: LiturgicalSection[]): string {
  const parts: string[] = [];
  for (const section of sections) {
    if (section.title) parts.push(section.title);
    for (const block of section.blocks) {
      if (block.kind === 'rubric' || block.kind === 'note') continue;
      const cleaned = block.text
        .replace(/[℣℟✠†*—]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (cleaned) parts.push(cleaned);
    }
  }
  return parts.join('. ');
}

export function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const d = parseIsoDate(dateStr);
  return formatIsoDate(d) === dateStr;
}
