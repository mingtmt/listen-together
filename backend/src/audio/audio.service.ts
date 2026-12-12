import {
  BadGatewayException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ResolvedAudio } from './audio.types';
import { YtDlpResult, YtDlpService } from './ytdlp.service';

const FALLBACK_TTL_MS = 60 * 60 * 1000;
const EXPIRY_MARGIN_MS = 10 * 60 * 1000;
const NOT_FOUND_TTL_MS = 60 * 1000;
const MIME_TYPES: Record<string, string> = {
  m4a: 'audio/mp4',
  mp4: 'audio/mp4',
  webm: 'audio/webm',
  opus: 'audio/ogg',
  ogg: 'audio/ogg',
  mp3: 'audio/mpeg',
};

@Injectable()
export class AudioService {
  private readonly cache = new Map<string, ResolvedAudio>();
  private readonly inflight = new Map<string, Promise<ResolvedAudio>>();
  private readonly notFound = new Map<string, number>();

  constructor(private readonly ytdlp: YtDlpService) {}

  /** Resolves (cached + deduped) the direct audio URL and metadata. */
  async resolve(videoId: string): Promise<ResolvedAudio> {
    const cached = this.cache.get(videoId);
    if (cached && cached.expiresAt > Date.now()) return cached;

    if ((this.notFound.get(videoId) ?? 0) > Date.now()) {
      throw new NotFoundException('Video không khả dụng hoặc không tồn tại');
    }

    let pending = this.inflight.get(videoId);
    if (!pending) {
      pending = this.load(videoId).finally(() => this.inflight.delete(videoId));
      this.inflight.set(videoId, pending);
    }
    return pending;
  }

  invalidate(videoId: string): void {
    this.cache.delete(videoId);
  }

  /**
   * Some extracted URLs answer 403 straight away (YouTube picks a client per
   * request and not every client's URLs are fetchable). One fresh extraction
   * usually returns a working URL.
   */
  private async load(videoId: string): Promise<ResolvedAudio> {
    try {
      return await this.loadOnce(videoId);
    } catch (error) {
      if (!(error instanceof BadGatewayException)) throw error;
      return this.loadOnce(videoId);
    }
  }

  private async loadOnce(videoId: string): Promise<ResolvedAudio> {
    let result: YtDlpResult;
    try {
      result = await this.ytdlp.resolve(videoId);
    } catch (error) {
      if (error instanceof NotFoundException) {
        this.notFound.set(videoId, Date.now() + NOT_FOUND_TTL_MS);
      }
      throw error;
    }

    const headers = result.headers;
    const probe = await fetch(result.url, {
      headers: { ...headers, Range: 'bytes=0-0' },
      signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    const size = Number(probe?.headers.get('content-range')?.split('/')[1]);
    void probe?.body?.cancel();
    if (!probe || ![200, 206].includes(probe.status) || !size) {
      throw new BadGatewayException('Không thể lấy âm thanh từ YouTube');
    }

    const resolved: ResolvedAudio = {
      videoId,
      title: result.title,
      duration: result.duration,
      mimeType: MIME_TYPES[result.ext] ?? 'audio/mp4',
      url: result.url,
      headers,
      size,
      expiresAt: this.expiryOf(result.url),
    };
    this.cache.set(videoId, resolved);
    this.prune();
    return resolved;
  }

  private expiryOf(url: string): number {
    const expire = Number(new URL(url).searchParams.get('expire'));
    const at = expire ? expire * 1000 - EXPIRY_MARGIN_MS : 0;
    return at > Date.now() ? at : Date.now() + FALLBACK_TTL_MS;
  }

  private prune(): void {
    const now = Date.now();
    for (const [id, entry] of this.cache) {
      if (entry.expiresAt <= now) this.cache.delete(id);
    }
    for (const [id, until] of this.notFound) {
      if (until <= now) this.notFound.delete(id);
    }
  }
}
