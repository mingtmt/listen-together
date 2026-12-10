export type ServiceErrorCode =
  | 'NOT_AUTHENTICATED'
  | 'INVALID_NAME'
  | 'PASSCODE_TOO_SHORT'
  | 'WRONG_PASSCODE'
  | 'LOCKED'
  | 'INVALID_URL'
  | 'DUPLICATE'
  | 'NOT_FOUND'
  | 'INVALID_INPUT'
  | 'NETWORK';

/** Error thrown by services. `message` is Vietnamese and safe to show to users. */
export class ServiceError extends Error {
  readonly code: ServiceErrorCode;
  /** LOCKED: epoch ms when the lock ends. */
  readonly lockedUntil?: number;
  /** WRONG_PASSCODE: attempts left before the name is locked. */
  readonly attemptsLeft?: number;

  constructor(
    code: ServiceErrorCode,
    message: string,
    extra: { lockedUntil?: number; attemptsLeft?: number } = {}
  ) {
    super(message);
    this.name = 'ServiceError';
    this.code = code;
    this.lockedUntil = extra.lockedUntil;
    this.attemptsLeft = extra.attemptsLeft;
  }
}

export const errorMessage = (err: unknown, fallback = 'Đã có lỗi xảy ra') =>
  err instanceof Error && err.message ? err.message : fallback;
