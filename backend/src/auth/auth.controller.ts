import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { body, reqString } from '../common/validate';
import { AuthGuard, bearerToken } from './auth.guard';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() raw: unknown) {
    const b = body(raw);
    const name = reqString(b.name, 'name', 100);
    if (typeof b.passcode !== 'string' || b.passcode.length > 200) {
      return this.auth.login(name, '');
    }
    return this.auth.login(name, b.passcode);
  }

  @Get('status')
  status(@Query('name') name?: string) {
    return this.auth.status(typeof name === 'string' ? name : '');
  }

  @Post('logout')
  @HttpCode(204)
  @UseGuards(AuthGuard)
  async logout(@Req() req: Request) {
    await this.auth.logout(bearerToken(req));
  }
}
