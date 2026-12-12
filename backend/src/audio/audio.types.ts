export interface AudioInfo {
  videoId: string;
  title: string;
  duration: number;
  mimeType: string;
}

export interface ResolvedAudio extends AudioInfo {
  url: string;
  headers: Record<string, string>;
  size: number;
  expiresAt: number;
}
