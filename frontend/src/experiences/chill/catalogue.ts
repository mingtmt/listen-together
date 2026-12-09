/**
 * Lightweight metadata (no canvas / audio code) so themes can list the
 * wallpapers and sounds without pulling the lazy ChillView chunk.
 */

export interface WallpaperMeta {
  id: string;
  name: string;
  emoji: string;
  description: string;
  /** Three CSS colors used as the placeholder gradient of the thumbnail. */
  colors: [string, string, string];
}

export const WALLPAPERS: readonly WallpaperMeta[] = [
  {
    id: 'rain-window',
    name: 'Cửa sổ mưa đêm',
    emoji: '🌧️',
    description: 'Mưa rơi trên ô cửa kính, ánh đèn thành phố nhòe xa xa.',
    colors: ['#0b1224', '#1e3a5f', '#f59e0b'],
  },
  {
    id: 'lofi-room',
    name: 'Phòng lofi',
    emoji: '☕',
    description: 'Góc bàn với đèn bàn, tách cà phê bốc khói và khung cửa đêm.',
    colors: ['#1a1030', '#4c2a6e', '#fbbf24'],
  },
  {
    id: 'aurora',
    name: 'Sao băng & cực quang',
    emoji: '🌌',
    description: 'Bầu trời sao, cực quang uốn lượn và những vệt sao băng.',
    colors: ['#020617', '#0f766e', '#a78bfa'],
  },
  {
    id: 'ocean-sunset',
    name: 'Hoàng hôn biển',
    emoji: '🌅',
    description: 'Mặt trời lặn trên biển, sóng nhẹ nhàng vỗ bờ.',
    colors: ['#7c2d5a', '#f97316', '#fde68a'],
  },
  {
    id: 'fireplace',
    name: 'Lò sưởi ấm',
    emoji: '🔥',
    description: 'Ngọn lửa bập bùng trong căn phòng ấm áp.',
    colors: ['#120806', '#7c2d12', '#fb923c'],
  },
  {
    id: 'sakura',
    name: 'Hoa anh đào',
    emoji: '🌸',
    description: 'Cánh hoa anh đào rơi trong buổi hoàng hôn hồng.',
    colors: ['#3b1d4a', '#f9a8d4', '#fde4ec'],
  },
  {
    id: 'neon-city',
    name: 'Thành phố neon',
    emoji: '🌃',
    description: 'Đường chân trời synthwave với mặt trời neon và lưới chuyển động.',
    colors: ['#1a0536', '#be185d', '#22d3ee'],
  },
] as const;

export const DEFAULT_WALLPAPER_ID = WALLPAPERS[0].id;

export interface SfxMeta {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

export const SFX: readonly SfxMeta[] = [
  { id: 'rain', name: 'Mưa', emoji: '🌧️', description: 'Mưa rơi đều trên mái.' },
  { id: 'thunder', name: 'Sấm', emoji: '⛈️', description: 'Tiếng sấm rền xa xa, thi thoảng mới có.' },
  { id: 'fire', name: 'Lửa cháy', emoji: '🔥', description: 'Củi nổ lách tách.' },
  { id: 'waves', name: 'Sóng biển', emoji: '🌊', description: 'Sóng vỗ vào bờ.' },
  { id: 'wind', name: 'Gió', emoji: '🍃', description: 'Gió thổi lao xao.' },
  { id: 'birds', name: 'Chim hót', emoji: '🐦', description: 'Chim hót buổi sáng.' },
  { id: 'crickets', name: 'Dế đêm', emoji: '🦗', description: 'Tiếng dế kêu đêm hè.' },
  { id: 'vinyl', name: 'Đĩa than', emoji: '💿', description: 'Tiếng xèo xèo của đĩa than cũ.' },
  { id: 'cafe', name: 'Quán cà phê', emoji: '☕', description: 'Tiếng người trò chuyện rì rầm.' },
] as const;
