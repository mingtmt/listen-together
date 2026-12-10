import { HttpException, HttpStatus } from '@nestjs/common';

/** Machine-readable codes shared with the frontend's ServiceError. */
export type ApiErrorCode =
  | 'NOT_AUTHENTICATED'
  | 'INVALID_NAME'
  | 'PASSCODE_TOO_SHORT'
  | 'WRONG_PASSCODE'
  | 'LOCKED'
  | 'INVALID_INPUT'
  | 'DUPLICATE'
  | 'NOT_FOUND';

/**
 * HTTP error whose body is `{ code, message, ...extra }`. `message` is
 * Vietnamese and safe to show to users.
 */
export class ApiError extends HttpException {
  constructor(
    status: HttpStatus,
    code: ApiErrorCode,
    message: string,
    extra: Record<string, unknown> = {},
  ) {
    super({ code, message, ...extra }, status);
  }
}

export const invalidInput = (message: string) =>
  new ApiError(HttpStatus.BAD_REQUEST, 'INVALID_INPUT', message);
