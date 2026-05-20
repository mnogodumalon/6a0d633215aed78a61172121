// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface AnmeldungZurFeier {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    vorname?: string;
    nachname?: string;
    email?: string;
    telefon?: string;
    teilnahme?: LookupValue;
    anzahl_begleitpersonen?: number;
    ernaehrung?: LookupValue[];
    allergien?: string;
    hinweise?: string;
  };
}

export const APP_IDS = {
  ANMELDUNG_ZUR_FEIER: '6a0d63246b87a127aed77889',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'anmeldung_zur_feier': {
    teilnahme: [{ key: "nimmt_teil", label: "Ich nehme teil" }, { key: "nimmt_nicht_teil", label: "Ich nehme leider nicht teil" }],
    ernaehrung: [{ key: "vegetarisch", label: "Vegetarisch" }, { key: "vegan", label: "Vegan" }, { key: "glutenfrei", label: "Glutenfrei" }, { key: "laktosefrei", label: "Laktosefrei" }, { key: "keine_wuensche", label: "Keine besonderen Wünsche" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'anmeldung_zur_feier': {
    'vorname': 'string/text',
    'nachname': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'teilnahme': 'lookup/radio',
    'anzahl_begleitpersonen': 'number',
    'ernaehrung': 'multiplelookup/checkbox',
    'allergien': 'string/textarea',
    'hinweise': 'string/textarea',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateAnmeldungZurFeier = StripLookup<AnmeldungZurFeier['fields']>;