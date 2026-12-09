/** Metadata of the beat effects (so themes can list / explain them). */
export interface BeatFxMeta {
  id: string;
  name: string;
  /** `bar` effects last several beats; `beat` effects punch on a single beat. */
  scope: 'beat' | 'bar';
}

export const BEAT_FX: readonly BeatFxMeta[] = [
  { id: 'flash', name: 'Chớp sáng', scope: 'beat' },
  { id: 'ring', name: 'Vòng sóng', scope: 'beat' },
  { id: 'shake', name: 'Rung màn hình', scope: 'beat' },
  { id: 'zoom', name: 'Zoom giật + tia tốc độ', scope: 'beat' },
  { id: 'chroma', name: 'Tách màu', scope: 'beat' },
  { id: 'glitch', name: 'Glitch cắt lát', scope: 'beat' },
  { id: 'confetti', name: 'Pháo giấy', scope: 'beat' },
  { id: 'stripes', name: 'Sọc quét chéo', scope: 'beat' },
  { id: 'strobe', name: 'Strobe (nhịp đầu ô nhịp)', scope: 'beat' },
  { id: 'scanlines', name: 'Scanline', scope: 'bar' },
  { id: 'vignette', name: 'Vignette thở', scope: 'bar' },
  { id: 'lightleak', name: 'Light leak', scope: 'bar' },
  { id: 'hue', name: 'Đổi tông màu', scope: 'bar' },
  { id: 'kinetic', name: 'Chữ chuyển động (tên bài hát)', scope: 'bar' },
] as const;
