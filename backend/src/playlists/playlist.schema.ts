import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export class PlaylistCover {
  @Prop({ required: true })
  color!: string;

  @Prop({ required: true })
  emoji!: string;
}

@Schema({ timestamps: true, versionKey: false })
export class Playlist {
  /** The owning user's _id. */
  @Prop({ required: true, index: true })
  owner!: string;

  /** Client-facing uuid, unique per owner. */
  @Prop({ required: true })
  id!: string;

  @Prop({ required: true })
  name!: string;

  @Prop()
  description?: string;

  @Prop({ type: PlaylistCover })
  cover?: PlaylistCover;

  /** Ordered LibraryTrack.id values. */
  @Prop({ type: [String], default: [] })
  trackIds!: string[];

  createdAt!: Date;
  updatedAt!: Date;
}

export type PlaylistDocument = HydratedDocument<Playlist>;
export const PlaylistSchema = SchemaFactory.createForClass(Playlist);
PlaylistSchema.index({ owner: 1, id: 1 }, { unique: true });
