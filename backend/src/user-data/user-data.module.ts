import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { LibraryTrack, LibraryTrackSchema } from '../library/library.schema';
import { LibraryService } from '../library/library.service';
import { Playlist, PlaylistSchema } from '../playlists/playlist.schema';
import { PlaylistService } from '../playlists/playlist.service';
import { Room, RoomSchema } from '../room/room.schema';
import { ImportService } from './import.service';
import {
  LibraryController,
  MeController,
  PlaylistController,
} from './user-data.controllers';

/** Everything that belongs to one logged-in user: library, playlists, profile. */
@Module({
  imports: [
    AuthModule,
    MongooseModule.forFeature([
      { name: LibraryTrack.name, schema: LibraryTrackSchema },
      { name: Playlist.name, schema: PlaylistSchema },
      { name: Room.name, schema: RoomSchema },
    ]),
  ],
  controllers: [LibraryController, PlaylistController, MeController],
  providers: [LibraryService, PlaylistService, ImportService],
})
export class UserDataModule {}
