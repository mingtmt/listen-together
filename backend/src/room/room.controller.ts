import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import type { UserDocument } from '../auth/user.schema';
import { body, reqString } from '../common/validate';
import { RoomService } from './room.service';

@Controller('rooms')
export class RoomController {
  constructor(private readonly roomService: RoomService) {}

  /** Logged-in users only; the creator becomes the room owner. */
  @Post()
  @UseGuards(AuthGuard)
  async createRoom(@CurrentUser() user: UserDocument, @Body() raw: unknown) {
    const name = reqString(body(raw).name, 'name', 80);
    const room = await this.roomService.createRoom(name, user);
    return {
      message: 'Tạo phòng thành công',
      data: room,
    };
  }

  @Get(':id')
  async getRoom(@Param('id') id: string) {
    return this.roomService.getRoom(id);
  }

  @Get()
  async getAllRooms() {
    return this.roomService.getAllRooms();
  }
}
