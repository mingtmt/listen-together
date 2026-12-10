import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomUUID } from 'crypto';
import { Model } from 'mongoose';
import { ApiError, invalidInput } from '../common/api-error';
import {
  body,
  isObject,
  optString,
  reqString,
  stringArray,
} from '../common/validate';
import { Playlist, PlaylistCover } from './playlist.schema';

export const MAX_PLAYLISTS = 500;
const MAX_TRACKS_PER_PLAYLIST = 2000;

export interface PlaylistDto {
  id: string;
  name: string;
  description?: string;
  cover?: PlaylistCover;
  trackIds: string[];
  createdAt: string;
  updatedAt: string;
}

export const toPlaylistDto = (p: Playlist): PlaylistDto => ({
  id: p.id,
  name: p.name,
  description: p.description,
  cover: p.cover ? { color: p.cover.color, emoji: p.cover.emoji } : undefined,
  trackIds: p.trackIds ?? [],
  createdAt: new Date(p.createdAt).toISOString(),
  updatedAt: new Date(p.updatedAt).toISOString(),
});

export function parseCover(v: unknown): PlaylistCover | undefined {
  if (v === undefined || v === null) return undefined;
  if (!isObject(v)) throw invalidInput('Trường "cover" không hợp lệ');
  return {
    color: reqString(v.color, 'cover.color', 40),
    emoji: reqString(v.emoji, 'cover.emoji', 16),
  };
}

export const parseTrackIds = (v: unknown) =>
  stringArray(v, 'trackIds', {
    maxItems: MAX_TRACKS_PER_PLAYLIST,
    maxLen: 64,
    unique: true,
  });

const notFound = () =>
  new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Không tìm thấy playlist');

@Injectable()
export class PlaylistService {
  constructor(
    @InjectModel(Playlist.name) private readonly playlists: Model<Playlist>,
  ) {}

  async list(owner: string) {
    const rows = await this.playlists
      .find({ owner })
      .sort({ createdAt: -1 })
      .lean();
    return rows.map(toPlaylistDto);
  }

  async create(owner: string, raw: unknown) {
    const b = body(raw);
    if ((await this.playlists.countDocuments({ owner })) >= MAX_PLAYLISTS) {
      throw invalidInput(`Bạn đã có tối đa ${MAX_PLAYLISTS} playlist`);
    }
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    const created = await this.playlists.create({
      owner,
      id: randomUUID(),
      name: name.slice(0, 120) || 'Playlist mới',
      description: optString(b.description, 'description', 1000),
      cover: parseCover(b.cover),
      trackIds: [],
    });
    return toPlaylistDto(created);
  }

  async update(owner: string, id: string, raw: unknown) {
    const b = body(raw);
    const $set: Record<string, unknown> = {};
    const $unset: Record<string, ''> = {};
    if ('name' in b) {
      const name = optString(b.name, 'name', 120);
      if (name) $set.name = name; // blank names keep the old one
    }
    if ('description' in b) {
      const d = optString(b.description, 'description', 1000);
      if (d) $set.description = d;
      else $unset.description = '';
    }
    if ('cover' in b) {
      const c = parseCover(b.cover);
      if (c) $set.cover = c;
      else $unset.cover = '';
    }
    if ('trackIds' in b) $set.trackIds = parseTrackIds(b.trackIds);

    const updated = await this.playlists.findOneAndUpdate(
      { owner, id },
      {
        $set: { ...$set, updatedAt: new Date() },
        ...(Object.keys($unset).length ? { $unset } : {}),
      },
      { returnDocument: 'after', lean: true },
    );
    if (!updated) throw notFound();
    return toPlaylistDto(updated);
  }

  async remove(owner: string, id: string) {
    await this.playlists.deleteOne({ owner, id });
  }
}
