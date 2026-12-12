export const EQ_MIN_DB = -12;
export const EQ_MAX_DB = 12;

/** Centre frequencies of the 10 bands (Hz). First is a low shelf, last a high shelf. */
export const EQ_FREQS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
export const EQ_LABELS = [
  '31',
  '62',
  '125',
  '250',
  '500',
  '1k',
  '2k',
  '4k',
  '8k',
  '16k',
];

export interface EqPreset {
  id: string;
  label: string;
  /** 10 gains in dB, one per band. */
  gains: number[];
}

export const CUSTOM_PRESET_ID = 'custom';

export const EQ_PRESETS: EqPreset[] = [
  { id: 'flat', label: 'Phẳng (Flat)', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'bass', label: 'Bass Boost', gains: [6, 5, 4, 2, 0, 0, 0, 0, 0, 0] },
  {
    id: 'bass-max',
    label: 'Bass Cực Mạnh',
    gains: [12, 10, 8, 4, 1, 0, -1, -1, 0, 0],
  },
  {
    id: 'treble',
    label: 'Treble Boost',
    gains: [0, 0, 0, 0, 0, 1, 3, 5, 6, 7],
  },
  { id: 'vocal', label: 'Vocal', gains: [-3, -2, -1, 1, 3, 4, 3, 1, 0, -1] },
  { id: 'pop', label: 'Pop', gains: [-1, 2, 4, 4, 2, 0, -1, -1, 1, 2] },
  { id: 'rock', label: 'Rock', gains: [5, 4, 2, 1, -1, -1, 1, 3, 4, 5] },
  { id: 'jazz', label: 'Jazz', gains: [3, 2, 1, 2, -2, -2, 0, 1, 2, 3] },
  {
    id: 'classical',
    label: 'Cổ điển (Classical)',
    gains: [2, 2, 1, 1, 0, 0, -1, 1, 2, 3],
  },
  {
    id: 'edm',
    label: 'Electronic / EDM',
    gains: [6, 5, 3, 0, -2, -1, 1, 3, 5, 6],
  },
  { id: 'hiphop', label: 'Hip-hop', gains: [6, 6, 3, 2, -1, -1, 1, -1, 2, 3] },
  { id: 'lofi', label: 'Lofi', gains: [3, 3, 2, 1, 0, -1, -3, -5, -7, -9] },
  {
    id: 'acoustic',
    label: 'Acoustic',
    gains: [4, 4, 3, 1, 1, 1, 2, 3, 3, 2],
  },
  {
    id: 'loudness',
    label: 'Loudness',
    gains: [6, 4, 1, 0, -1, -1, 0, 2, 4, 5],
  },
  {
    id: 'latenight',
    label: 'Đêm khuya (Late Night)',
    gains: [-4, -3, -1, 1, 2, 2, 1, 0, -2, -4],
  },
];
