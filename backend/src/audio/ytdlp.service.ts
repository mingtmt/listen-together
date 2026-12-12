import {
  BadGatewayException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { execFile } from 'node:child_process';

interface YtDlpOutput {
  title?: string;
  duration?: number;
  url: string;
  ext: string;
  http_headers?: Record<string, string>;
}

export interface YtDlpResult {
  title: string;
  duration: number;
  url: string;
  ext: string;
  headers: Record<string, string>;
}

const TIMEOUT_MS = 25_000;
const MAX_CONCURRENT = 3;
const NOT_FOUND_PATTERN =
  /unavailable|private video|removed|terminated|does not exist|not a valid url|age|members-only|copyright/i;

/** Runs the yt-dlp CLI (args array, no shell) with a concurrency cap. */
@Injectable()
export class YtDlpService {
  private readonly logger = new Logger(YtDlpService.name);
  private running = 0;
  private readonly waiting: Array<() => void> = [];

  constructor(private readonly config: ConfigService) {}

  async resolve(videoId: string): Promise<YtDlpResult> {
    await this.acquire();
    try {
      return await this.run(videoId);
    } finally {
      this.release();
    }
  }

  private run(videoId: string): Promise<YtDlpResult> {
    const bin = this.config.get<string>('YTDLP_PATH') || 'yt-dlp';
    const cookies = this.config.get<string>('YTDLP_COOKIES');
    const args = [
      '-f',
      'bestaudio[ext=m4a]/bestaudio',
      '--print',
      '%(.{title,duration,url,ext,http_headers})j',
      '--no-playlist',
      '--no-warnings',
      ...(cookies ? ['--cookies', cookies] : []),
      '--',
      `https://www.youtube.com/watch?v=${videoId}`,
    ];

    return new Promise((resolve, reject) => {
      execFile(
        bin,
        args,
        { timeout: TIMEOUT_MS, killSignal: 'SIGKILL', maxBuffer: 1024 * 1024 },
        (error, stdout, stderr) => {
          if (error) {
            this.logger.warn(
              `yt-dlp failed for ${videoId}: ${(stderr || error.message).trim().slice(0, 300)}`,
            );
            return reject(
              !error.killed && NOT_FOUND_PATTERN.test(stderr)
                ? new NotFoundException(
                    'Video không khả dụng hoặc không tồn tại',
                  )
                : new BadGatewayException('Không thể lấy âm thanh từ YouTube'),
            );
          }
          try {
            const out = JSON.parse(stdout.trim().split('\n')[0]) as YtDlpOutput;
            if (!out.url) throw new Error('missing url');
            resolve({
              title: out.title ?? videoId,
              duration: out.duration ?? 0,
              url: out.url,
              ext: out.ext,
              headers: out.http_headers ?? {},
            });
          } catch {
            reject(
              new BadGatewayException('Không thể lấy âm thanh từ YouTube'),
            );
          }
        },
      );
    });
  }

  private acquire(): Promise<void> {
    if (this.running < MAX_CONCURRENT) {
      this.running++;
      return Promise.resolve();
    }
    return new Promise((resolve) => this.waiting.push(resolve));
  }

  private release(): void {
    const next = this.waiting.shift();
    if (next) next();
    else this.running--;
  }
}
