import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { UserDocument } from '../auth/user.schema';
import { invalidInput } from '../common/api-error';
import { body, isObject, optString, stringArray } from '../common/validate';
import { LibraryTrack } from '../library/library.schema';
import { MAX_LIBRARY_SIZE, parseNewTrack } from '../library/library.service';
import { Playlist } from '../playlists/playlist.schema';
import {
  MAX_PLAYLISTS,
  parseCover,
  parseTrackIds,
} from '../playlists/playlist.service';
import { Room } from '../room/room.schema';

const CLIENT_ID = /^[A-Za-z0-9_-]{1,64}$/;

const hasClientId = (v: unknown) =>
  isObject(v) && typeof v.id === 'string' && CLIENT_ID.test(v.id);

const parseDate = (v: unknown) => {
  const d = typeof v === 'string' ? new Date(v) : null;
  return d && !Number.isNaN(d.getTime()) ? d : new Date();
};

/** Maps items, silently dropping ones that fail validation. */
function safeMap<T>(
  items: unknown[],
  fn: (item: Record<string, unknown>) => T,
) {
  const out: T[] = [];
  for (const item of items) {
    if (!isObject(item)) continue;
    try {
      out.push(fn(item));
    } catch {
      /* skip malformed legacy entries */
    }
  }
  return out;
}

const list = (v: unknown, field: string, max: number): unknown[] => {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > max) {
    throw invalidInput(`Trường "${field}" không hợp lệ`);
  }
  return v;
};

/**
 * Imports library tracks, playlists and room ownerships that the old
 * localStorage-only frontend kept. Client ids are preserved so playlist
 * trackIds keep pointing at the right tracks; anything that already exists
 * (same id or same videoId) is skipped, so re-running is harmless.
 */
@Injectable()
export class ImportService {
  constructor(
    @InjectModel(LibraryTrack.name)
    private readonly tracks: Model<LibraryTrack>,
    @InjectModel(Playlist.name) private readonly playlists: Model<Playlist>,
    @InjectModel(Room.name) private readonly rooms: Model<Room>,
  ) {}

  async import(user: UserDocument, raw: unknown) {
    const b = body(raw);
    const owner = String(user._id);

    const trackDocs = safeMap(
      list(b.library, 'library', MAX_LIBRARY_SIZE).filter(hasClientId),
      (t) => ({
        ...parseNewTrack(t),
        owner,
        id: t.id as string,
        addedAt: parseDate(t.addedAt),
      }),
    );

    const playlistDocs = safeMap(
      list(b.playlists, 'playlists', MAX_PLAYLISTS).filter(hasClientId),
      (p) => ({
        owner,
        id: p.id as string,
        name: optString(p.name, 'name', 120) || 'Playlist mới',
        description: optString(p.description, 'description', 1000),
        cover: parseCover(p.cover),
        trackIds: p.trackIds === undefined ? [] : parseTrackIds(p.trackIds),
        createdAt: parseDate(p.createdAt),
        updatedAt: parseDate(p.updatedAt),
      }),
    );

    const roomIds =
      b.rooms === undefined
        ? []
        : stringArray(b.rooms, 'rooms', {
            maxItems: 500,
            maxLen: 20,
            unique: true,
          }).map((r) => r.toUpperCase());

    const library = await this.insertNew(this.tracks, trackDocs);
    const playlists = await this.insertNew(this.playlists, playlistDocs, {
      timestamps: false,
    });
    // Only rooms nobody owns yet can be claimed.
    const claimed = roomIds.length
      ? await this.rooms.updateMany(
          {
            roomId: { $in: roomIds },
            $or: [{ ownerKey: { $exists: false } }, { ownerKey: null }],
          },
          { $set: { ownerKey: user.nameKey, ownerName: user.name } },
        )
      : { modifiedCount: 0 };

    return { library, playlists, rooms: claimed.modifiedCount };
  }

  /** insertMany that skips duplicates; returns how many were inserted. */
  private async insertNew<T>(
    model: Model<T>,
    docs: object[],
    options: { timestamps?: boolean } = {},
  ) {
    if (!docs.length) return 0;
    try {
      const res = await model.insertMany(docs, { ordered: false, ...options });
      return res.length;
    } catch (err) {
      const e = err as {
        code?: number;
        insertedDocs?: unknown[];
        writeErrors?: unknown[];
      };
      if (e.code === 11000 || e.writeErrors) return e.insertedDocs?.length ?? 0;
      throw err;
    }
  }
}
