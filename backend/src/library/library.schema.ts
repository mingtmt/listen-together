import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ timestamps: false, versionKey: false })
export class LibraryTrack {
  /** The owning user's _id. */
  @Prop({ required: true, index: true })
  owner!: string;

  /** Client-facing uuid; playlists reference it. Unique per owner. */
  @Prop({ required: true })
  id!: string;

  @Prop({ required: true })
  videoId!: string;

  @Prop({ required: true })
  title!: string;

  @Prop({ default: '' })
  author!: string;

  @Prop({ default: '' })
  thumbnail!: string;

  @Prop()
  customTitle?: string;

  @Prop()
  artist?: string;

  @Prop({ type: [String], default: [] })
  tags!: string[];

  @Prop()
  mood?: string;

  @Prop()
  note?: string;

  @Prop({ default: false })
  favorite!: boolean;

  @Prop({ type: Date, required: true })
  addedAt!: Date;
}

export type LibraryTrackDocument = HydratedDocument<LibraryTrack>;
export const LibraryTrackSchema = SchemaFactory.createForClass(LibraryTrack);
LibraryTrackSchema.index({ owner: 1, id: 1 }, { unique: true });
LibraryTrackSchema.index({ owner: 1, videoId: 1 }, { unique: true });
