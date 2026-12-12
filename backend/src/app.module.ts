import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { RoomModule } from './room/room.module';
import { AuthModule } from './auth/auth.module';
import { UserDataModule } from './user-data/user-data.module';
import { HealthController } from './health/health.controller';
import { AudioModule } from './audio/audio.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI'),
      }),
      inject: [ConfigService],
    }),
    RoomModule,
    AuthModule,
    UserDataModule,
    AudioModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
