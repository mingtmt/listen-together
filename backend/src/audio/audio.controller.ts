import {
  BadRequestException,
  Controller,
  Get,
  Headers,
  Param,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { once } from 'node:events';
import { AudioService } from './audio.service';
import { AudioInfo } from './audio.types';

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const CHUNK_SIZE = 10 * 1024 * 1024;

@Controller('audio')
export class AudioController {
  constructor(private readonly audio: AudioService) {}

  @Get(':videoId/info')
  async info(@Param('videoId') videoId: string): Promise<AudioInfo> {
    const { title, duration, mimeType } = await this.audio.resolve(
      this.validate(videoId),
    );
    return { videoId, title, duration, mimeType };
  }

  @Get(':videoId')
  async stream(
    @Param('videoId') videoId: string,
    @Headers('range') rangeHeader: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const media = await this.audio.resolve(this.validate(videoId));

    const range = this.parseRange(rangeHeader, media.size);
    if (!range) {
      res
        .status(416)
        .set('Content-Range', `bytes */${media.size}`)
        .json({ message: 'Phạm vi yêu cầu không hợp lệ' });
      return;
    }
    const { start, end } = range;

    const abort = new AbortController();
    res.on('close', () => abort.abort());

    let first: globalThis.Response | undefined = await this.open(
      videoId,
      start,
      end,
      abort.signal,
    );
    if (![200, 206].includes(first.status)) {
      void first.body?.cancel();
      res.status(502).json({ message: 'Không thể lấy âm thanh từ YouTube' });
      return;
    }

    res.status(rangeHeader ? 206 : 200).set({
      'Content-Type': media.mimeType,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
      'Cache-Control': 'private, max-age=3600',
      ...(rangeHeader && {
        'Content-Range': `bytes ${start}-${end}/${media.size}`,
      }),
    });
    res.flushHeaders();

    try {
      let pos = start;
      while (pos <= end) {
        const response: globalThis.Response =
          first ?? (await this.open(videoId, pos, end, abort.signal));
        first = undefined;
        if (!response.body || ![200, 206].includes(response.status)) {
          throw new Error(`upstream status ${response.status}`);
        }
        for await (const data of response.body) {
          pos += data.length;
          if (!res.write(data)) await once(res, 'drain');
        }
      }
      res.end();
    } catch {
      // Headers already sent: the best we can do is cut the connection.
      abort.abort();
      req.socket.destroy();
    }
  }

  /**
   * Fetches one upstream chunk starting at `start` (at most CHUNK_SIZE bytes,
   * never past `end`). On 403 (expired URL) re-resolves and retries once.
   */
  private async open(
    videoId: string,
    start: number,
    end: number,
    signal: AbortSignal,
  ): Promise<globalThis.Response> {
    const chunkEnd = Math.min(start + CHUNK_SIZE - 1, end);
    const request = async () => {
      const media = await this.audio.resolve(videoId);
      return fetch(media.url, {
        headers: { ...media.headers, Range: `bytes=${start}-${chunkEnd}` },
        signal,
      });
    };

    const response = await request();
    if (response.status !== 403) return response;
    void response.body?.cancel();
    this.audio.invalidate(videoId);
    return request();
  }

  private validate(videoId: string): string {
    if (!VIDEO_ID.test(videoId)) {
      throw new BadRequestException('videoId không hợp lệ');
    }
    return videoId;
  }

  /** Parses a single `bytes=` range; returns null when unsatisfiable. */
  private parseRange(
    header: string | undefined,
    size: number,
  ): { start: number; end: number } | null {
    if (!header) return { start: 0, end: size - 1 };
    const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
    if (!match || (!match[1] && !match[2])) return null;

    let start: number;
    let end: number;
    if (!match[1]) {
      start = Math.max(size - Number(match[2]), 0);
      end = size - 1;
    } else {
      start = Number(match[1]);
      end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
    }
    return start <= end && start < size ? { start, end } : null;
  }
}
