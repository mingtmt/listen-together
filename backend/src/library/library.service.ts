import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { Model } from 'mongoose';
import { ApiError, invalidInput } from '../common/api-error';
import {
  body,
  optBool,
  optString,
  reqString,
  stringArray,
} from '../common/validate';
import { Playlist } from '../playlists/playlist.schema';
import { LibraryTrack } from './library.schema';

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
export const MAX_LIBRARY_SIZE = 5000;

export interface TrackDto {
  id: string;
  videoId: string;
  title: string;
  author: string;
  thumbnail: string;
  customTitle?: string;
  artist?: string;
  tags: string[];
  mood?: string;
  note?: string;
  favorite: boolean;
  addedAt: string;
}

export const toTrackDto = (t: LibraryTrack): TrackDto => ({
  id: t.id,
  videoId: t.videoId,
  title: t.title,
  author: t.author ?? '',
  thumbnail: t.thumbnail ?? '',
  customTitle: t.customTitle,
  artist: t.artist,
  tags: t.tags ?? [],
  mood: t.mood,
  note: t.note,
  favorite: !!t.favorite,
  addedAt: new Date(t.addedAt).toISOString(),
});

/** Editable metadata fields, validated. Only keys present in `b` are returned. */
export function parseTrackMeta(b: Record<string, unknown>) {
  const out: Partial<LibraryTrack> = {};
  if ('customTitle' in b)
    out.customTitle = optString(b.customTitle, 'customTitle', 300);
  if ('artist' in b) out.artist = optString(b.artist, 'artist', 200);
  if ('mood' in b) out.mood = optString(b.mood, 'mood', 60);
  if ('note' in b) out.note = optString(b.note, 'note', 2000);
  if ('tags' in b && b.tags !== undefined) {
    out.tags = stringArray(b.tags, 'tags', {
      maxItems: 50,
      maxLen: 60,
      unique: true,
    });
  }
  if ('favorite' in b) out.favorite = optBool(b.favorite, 'favorite') ?? false;
  return out;
}

/** Full track as sent on add/import (id/addedAt only honoured on import). */
export function parseNewTrack(b: Record<string, unknown>) {
  const videoId = reqString(b.videoId, 'videoId', 20);
  if (!VIDEO_ID.test(videoId)) throw invalidInput('videoId không hợp lệ');
  return {
    videoId,
    title: reqString(b.title, 'title', 300),
    author: optString(b.author, 'author', 200) ?? '',
    thumbnail: optString(b.thumbnail, 'thumbnail', 500) ?? '',
    tags: [] as string[],
    favorite: false,
    ...parseTrackMeta(b),
  };
}

const notFound = () =>
  new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Không tìm thấy bài hát');

@Injectable()
export class LibraryService {
  constructor(
    @InjectModel(LibraryTrack.name)
    private readonly tracks: Model<LibraryTrack>,
    @InjectModel(Playlist.name) private readonly playlists: Model<Playlist>,
  ) {}

  async list(owner: string) {
    const rows = await this.tracks.find({ owner }).sort({ addedAt: -1 }).lean();
    return rows.map(toTrackDto);
  }

  async add(owner: string, raw: unknown) {
    const input = parseNewTrack(body(raw));
    if ((await this.tracks.countDocuments({ owner })) >= MAX_LIBRARY_SIZE) {
      throw invalidInput(`Thư viện đã đạt tối đa ${MAX_LIBRARY_SIZE} bài`);
    }
    try {
      const created = await this.tracks.create({
        ...input,
        owner,
        id: randomUUID(),
        addedAt: new Date(),
      });
      return toTrackDto(created);
    } catch (err) {
      if ((err as { code?: number }).code === 11000) {
        throw new ApiError(
          HttpStatus.CONFLICT,
          'DUPLICATE',
          'Bài hát đã có trong thư viện',
        );
      }
      throw err;
    }
  }

  async update(owner: string, id: string, raw: unknown) {
    const b = body(raw);
    const patch: Partial<LibraryTrack> = parseTrackMeta(b);
    if ('title' in b) patch.title = reqString(b.title, 'title', 300);
    if ('author' in b) patch.author = optString(b.author, 'author', 200) ?? '';
    if ('thumbnail' in b) {
      patch.thumbnail = optString(b.thumbnail, 'thumbnail', 500) ?? '';
    }
    // Optional fields cleared by the client are removed instead of stored empty.
    const $set: Record<string, unknown> = {};
    const $unset: Record<string, ''> = {};
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined) $unset[k] = '';
      else $set[k] = v;
    }
    const updated = await this.tracks.findOneAndUpdate(
      { owner, id },
      {
        ...(Object.keys($set).length ? { $set } : {}),
        ...(Object.keys($unset).length ? { $unset } : {}),
      },
      { returnDocument: 'after', lean: true },
    );
    if (!updated) throw notFound();
    return toTrackDto(updated);
  }

  async remove(owner: string, id: string) {
    await this.tracks.deleteOne({ owner, id });
    await this.playlists.updateMany(
      { owner, trackIds: id },
      { $pull: { trackIds: id } },
    );
  }
}
