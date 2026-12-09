import { extractVideoId } from '@/utils';
import { ServiceError } from './errors';

export interface VideoInfo {
  title: string;
  author: string;
  thumbnail: string;
}

export const thumbnailUrl = (videoId: string, quality: 'mq' | 'hq' = 'hq') =>
  `https://img.youtube.com/vi/${videoId}/${quality}default.jpg`;

export const youtubeService = {
  /** Video id from any YouTube link form, or null. */
  parseVideoId: (url: string): string | null => extractVideoId(url.trim()),

  /** Title/author/thumbnail via noembed; never throws (falls back to defaults). */
  async fetchInfo(videoId: string): Promise<VideoInfo> {
    const fallback: VideoInfo = {
      title: 'Không rõ tiêu đề',
      author: '',
      thumbnail: thumbnailUrl(videoId),
    };
    try {
      const url = encodeURIComponent(
        `https://www.youtube.com/watch?v=${videoId}`
      );
      const res = await fetch(`https://noembed.com/embed?url=${url}`);
      const data = await res.json();
      return {
        title: data.title || fallback.title,
        author: data.author_name || '',
        thumbnail: data.thumbnail_url || fallback.thumbnail,
      };
    } catch {
      return fallback;
    }
  },

  /** Parses a link and fetches its info. Throws ServiceError INVALID_URL. */
  async resolve(url: string): Promise<VideoInfo & { videoId: string }> {
    const videoId = youtubeService.parseVideoId(url);
    if (!videoId) {
      throw new ServiceError('INVALID_URL', 'Link YouTube không hợp lệ');
    }
    return { videoId, ...(await youtubeService.fetchInfo(videoId)) };
  },
};
