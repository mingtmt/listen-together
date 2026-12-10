import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { AuthService, toPublicUser } from '../auth/auth.service';
import type { UserDocument } from '../auth/user.schema';
import { body, reqString } from '../common/validate';
import { invalidInput } from '../common/api-error';
import { LibraryService } from '../library/library.service';
import { PlaylistService } from '../playlists/playlist.service';
import { ImportService } from './import.service';

const ownerOf = (u: UserDocument) => String(u._id);
const THEME_ID = /^[a-z0-9_-]{1,40}$/;

@Controller('library')
@UseGuards(AuthGuard)
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Get()
  list(@CurrentUser() user: UserDocument) {
    return this.library.list(ownerOf(user));
  }

  @Post()
  add(@CurrentUser() user: UserDocument, @Body() raw: unknown) {
    return this.library.add(ownerOf(user), raw);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: UserDocument,
    @Param('id') id: string,
    @Body() raw: unknown,
  ) {
    return this.library.update(ownerOf(user), id, raw);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentUser() user: UserDocument, @Param('id') id: string) {
    await this.library.remove(ownerOf(user), id);
  }
}

@Controller('playlists')
@UseGuards(AuthGuard)
export class PlaylistController {
  constructor(private readonly playlists: PlaylistService) {}

  @Get()
  list(@CurrentUser() user: UserDocument) {
    return this.playlists.list(ownerOf(user));
  }

  @Post()
  create(@CurrentUser() user: UserDocument, @Body() raw: unknown) {
    return this.playlists.create(ownerOf(user), raw);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: UserDocument,
    @Param('id') id: string,
    @Body() raw: unknown,
  ) {
    return this.playlists.update(ownerOf(user), id, raw);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentUser() user: UserDocument, @Param('id') id: string) {
    await this.playlists.remove(ownerOf(user), id);
  }
}

@Controller('me')
@UseGuards(AuthGuard)
export class MeController {
  constructor(
    private readonly auth: AuthService,
    private readonly importer: ImportService,
  ) {}

  @Get()
  me(@CurrentUser() user: UserDocument) {
    return toPublicUser(user);
  }

  @Patch('preferences')
  preferences(@CurrentUser() user: UserDocument, @Body() raw: unknown) {
    const themeId = reqString(body(raw).themeId, 'themeId', 40);
    if (!THEME_ID.test(themeId)) throw invalidInput('themeId không hợp lệ');
    return this.auth.setTheme(user, themeId);
  }

  /** One-time upload of data the old frontend kept in localStorage. */
  @Post('import')
  @HttpCode(200)
  import(@CurrentUser() user: UserDocument, @Body() raw: unknown) {
    return this.importer.import(user, raw);
  }
}
