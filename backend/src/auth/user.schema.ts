import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export class UserPreferences {
  @Prop()
  themeId?: string;
}

@Schema({ timestamps: true })
export class User {
  /** Trimmed, lower-cased name: the identity used for login and lookups. */
  @Prop({ required: true, unique: true, index: true })
  nameKey!: string;

  /** Display name exactly as typed on registration. */
  @Prop({ required: true })
  name!: string;

  /** scrypt hash (hex) of the passcode. */
  @Prop({ required: true })
  passHash!: string;

  @Prop({ required: true })
  passSalt!: string;

  @Prop({ default: 0 })
  failedAttempts!: number;

  @Prop({ type: Date, default: null })
  lockedUntil!: Date | null;

  @Prop({ type: UserPreferences, default: {} })
  preferences!: UserPreferences;

  createdAt!: Date;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);

@Schema()
export class Session {
  /** sha256 of the bearer token: a leaked database does not leak sessions. */
  @Prop({ required: true, unique: true, index: true })
  tokenHash!: string;

  @Prop({ required: true, index: true })
  userId!: string;

  /** MongoDB removes the session once this passes (TTL index). */
  @Prop({ type: Date, required: true, expires: 0 })
  expiresAt!: Date;
}

export const SessionSchema = SchemaFactory.createForClass(Session);
