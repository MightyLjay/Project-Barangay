import type { HelpRequestType } from './constants';

/**
 * SMS command vocabulary (DESIGN §6). The app pre-fills texts with these words and the server's
 * parser (Step 8) reads them, so both sides use this one table.
 * Bisaya keywords still need a native speaker — DESIGN §6 / PROGRESS Q4.
 */

export const SMS_COMMAND_KEYWORDS = {
  SAFE: ['SAFE', 'LIGTAS', 'LUWAS'],
  HELP: ['HELP', 'TULONG', 'TABANG'],
  STATUS: ['STATUS'],
  CANCEL: ['CANCEL'],
  EVAC: ['EVAC'],
  REG: ['REG'],
  STOP: ['STOP'],
} as const;
export type SmsCommand = keyof typeof SMS_COMMAND_KEYWORDS;

/** First word after HELP. food_water has two words each, so "FOOD" and "WATER" both work. */
export const HELP_TYPE_KEYWORDS: Record<Exclude<HelpRequestType, 'other'>, readonly string[]> = {
  rescue: ['RESCUE', 'SAGIP'],
  medical: ['MEDICAL', 'MEDIKAL'],
  food_water: ['FOOD', 'WATER', 'PAGKAIN', 'TUBIG'],
  shelter: ['SHELTER', 'TIRAHAN'],
};

type SmsLanguage = 'en' | 'tl';

const HELP_WORD: Record<SmsLanguage, string> = { en: 'HELP', tl: 'TULONG' };
const SAFE_WORD: Record<SmsLanguage, string> = { en: 'SAFE', tl: 'LIGTAS' };
const TYPE_WORD: Record<SmsLanguage, Record<HelpRequestType, string | null>> = {
  en: { rescue: 'RESCUE', medical: 'MEDICAL', food_water: 'FOOD', shelter: 'SHELTER', other: null },
  tl: {
    rescue: 'SAGIP',
    medical: 'MEDIKAL',
    food_water: 'PAGKAIN',
    shelter: 'TIRAHAN',
    other: null,
  },
};

function smsLanguage(language: string): SmsLanguage {
  return language === 'tl' ? 'tl' : 'en';
}

/** Keeps a text to one plain line — SMS bodies with line breaks confuse some phones' parsers. */
function clean(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

/** `TULONG SAGIP 5 San Isidro tabi ng kapilya` */
export function buildHelpSms(options: {
  language: string;
  type: HelpRequestType;
  peopleCount: number;
  barangayName: string;
  landmark?: string | null;
}): string {
  const lang = smsLanguage(options.language);
  return [
    HELP_WORD[lang],
    TYPE_WORD[lang][options.type],
    String(options.peopleCount),
    clean(options.barangayName),
    clean(options.landmark),
  ]
    .filter(Boolean)
    .join(' ');
}

/** `LIGTAS 4 Juan Cruz San Isidro` */
export function buildSafeSms(options: {
  language: string;
  count: number;
  name: string;
  barangayName: string;
}): string {
  const lang = smsLanguage(options.language);
  return [SAFE_WORD[lang], String(options.count), clean(options.name), clean(options.barangayName)]
    .filter(Boolean)
    .join(' ');
}
