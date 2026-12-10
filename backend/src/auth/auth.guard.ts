import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiError } from '../common/api-error';
import { AuthService } from './auth.service';
import type { UserDocument } from './user.schema';

interface AuthedRequest extends Request {
  user?: UserDocument;
  token?: string;
}

export const bearerToken = (req: Request) => {
  const header = req.headers.authorization ?? '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
};

/** Requires `Authorization: Bearer <token>`; attaches the user to the request. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const token = bearerToken(req);
    const user = token ? await this.auth.userForToken(token) : null;
    if (!user) {
      throw new ApiError(
        HttpStatus.UNAUTHORIZED,
        'NOT_AUTHENTICATED',
        'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại',
      );
    }
    req.user = user;
    req.token = token;
    return true;
  }
}

/** The logged-in user (only on routes behind AuthGuard). */
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<AuthedRequest>().user as UserDocument,
);
