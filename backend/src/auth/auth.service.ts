import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  createHash,
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
} from 'crypto';
import { promisify } from 'util';
import { ApiError } from '../common/api-error';
import { Session, User, UserDocument } from './user.schema';

const scrypt = promisify(scryptCb) as (
  password: string,
  salt: string,
  keylen: number,
) => Promise<Buffer>;

export const MIN_PASSCODE_LENGTH = 4;
export const MAX_FAILED_ATTEMPTS = 6;
export const LOCK_DURATION_MS = 60 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_NAME_LENGTH = 40;

export const toNameKey = (name: string) => name.trim().toLowerCase();

/** What the API returns about a user (never the hash). */
export interface PublicUser {
  name: string;
  createdAt: string;
  preferences: { themeId?: string };
}

export const toPublicUser = (u: User): PublicUser => ({
  name: u.name,
  createdAt: new Date(u.createdAt).toISOString(),
  preferences: { themeId: u.preferences?.themeId },
});

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

async function hashPasscode(passcode: string, salt: string) {
  return (await scrypt(passcode, salt, 32)).toString('hex');
}

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly users: Model<User>,
    @InjectModel(Session.name) private readonly sessions: Model<Session>,
  ) {}

  async status(rawName: string) {
    const user = await this.users
      .findOne({ nameKey: toNameKey(rawName) })
      .lean();
    const lockedUntil =
      user?.lockedUntil && user.lockedUntil.getTime() > Date.now()
        ? user.lockedUntil.getTime()
        : null;
    return { exists: !!user, lockedUntil };
  }

  /** Logs in, registering the name on first use. Returns a new session token. */
  async login(rawName: string, passcode: string) {
    const name = rawName.trim();
    if (!name || name.length > MAX_NAME_LENGTH) {
      throw new ApiError(
        HttpStatus.BAD_REQUEST,
        'INVALID_NAME',
        'Vui lòng nhập tên (tối đa 40 ký tự)',
      );
    }
    const nameKey = toNameKey(name);
    const existing = await this.users.findOne({ nameKey });

    if (!existing) {
      const created = await this.register(name, nameKey, passcode);
      if (created) return this.issue(created, true);
      // Lost a registration race: the name exists now, log in normally.
      const raced = await this.users.findOne({ nameKey });
      if (!raced) throw new Error('User vanished after duplicate key');
      return this.verify(raced, passcode);
    }
    return this.verify(existing, passcode);
  }

  async logout(token: string) {
    await this.sessions.deleteOne({ tokenHash: hashToken(token) });
  }

  /** Resolves a bearer token to its user, or null. */
  async userForToken(token: string): Promise<UserDocument | null> {
    const session = await this.sessions
      .findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } })
      .lean();
    if (!session) return null;
    return this.users.findById(session.userId);
  }

  async setTheme(user: UserDocument, themeId: string) {
    user.preferences = { ...user.preferences, themeId };
    await user.save();
    return toPublicUser(user);
  }

  private async register(name: string, nameKey: string, passcode: string) {
    if (passcode.length < MIN_PASSCODE_LENGTH) {
      throw new ApiError(
        HttpStatus.BAD_REQUEST,
        'PASSCODE_TOO_SHORT',
        `Mã bí mật cần ít nhất ${MIN_PASSCODE_LENGTH} ký tự`,
      );
    }
    const passSalt = randomBytes(16).toString('hex');
    try {
      return await this.users.create({
        name,
        nameKey,
        passSalt,
        passHash: await hashPasscode(passcode, passSalt),
      });
    } catch (err) {
      if ((err as { code?: number }).code === 11000) return null;
      throw err;
    }
  }

  private async verify(user: UserDocument, passcode: string) {
    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      throw this.lockedError(user.lockedUntil, 'Tên này đang bị khoá tạm thời');
    }

    const expected = Buffer.from(user.passHash, 'hex');
    const actual = Buffer.from(
      await hashPasscode(passcode, user.passSalt),
      'hex',
    );
    if (
      expected.length === actual.length &&
      timingSafeEqual(expected, actual)
    ) {
      if (user.failedAttempts || user.lockedUntil) {
        await this.users.updateOne(
          { _id: user._id },
          { $set: { failedAttempts: 0, lockedUntil: null } },
        );
      }
      return this.issue(user, false);
    }

    // Atomic increment so parallel guesses cannot skip the lock.
    const updated = await this.users.findOneAndUpdate(
      { _id: user._id },
      { $inc: { failedAttempts: 1 } },
      { returnDocument: 'after' },
    );
    const attempts = updated?.failedAttempts ?? MAX_FAILED_ATTEMPTS;
    if (attempts >= MAX_FAILED_ATTEMPTS) {
      const lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
      await this.users.updateOne(
        { _id: user._id },
        { $set: { failedAttempts: 0, lockedUntil } },
      );
      throw this.lockedError(
        lockedUntil,
        'Nhập sai quá nhiều lần, tên này bị khoá 1 giờ',
      );
    }
    const attemptsLeft = MAX_FAILED_ATTEMPTS - attempts;
    throw new ApiError(
      HttpStatus.UNAUTHORIZED,
      'WRONG_PASSCODE',
      `Sai mã bí mật, còn ${attemptsLeft} lần thử`,
      { attemptsLeft },
    );
  }

  private lockedError(until: Date, message: string) {
    return new ApiError(HttpStatus.LOCKED, 'LOCKED', message, {
      lockedUntil: until.getTime(),
    });
  }

  private async issue(user: UserDocument, isNew: boolean) {
    const token = randomBytes(32).toString('base64url');
    await this.sessions.create({
      tokenHash: hashToken(token),
      userId: String(user._id),
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    });
    return { token, isNew, user: toPublicUser(user) };
  }
}
