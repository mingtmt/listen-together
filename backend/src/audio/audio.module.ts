import { Module } from '@nestjs/common';
import { AudioController } from './audio.controller';
import { AudioService } from './audio.service';
import { YtDlpService } from './ytdlp.service';

@Module({
  controllers: [AudioController],
  providers: [AudioService, YtDlpService],
})
export class AudioModule {}
