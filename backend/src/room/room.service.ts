import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Room, VideoItem } from './room.schema';
import { generateShortId } from '../utils/string.util';
import type { UserDocument } from '../auth/user.schema';

@Injectable()
export class RoomService {
  constructor(@InjectModel(Room.name) private roomModel: Model<Room>) {}

  async createRoom(name: string, owner: UserDocument): Promise<Room> {
    let roomId = '';
    let isUnique = false;

    while (!isUnique) {
      roomId = generateShortId(6)
      
      const existingRoom = await this.roomModel.findOne({ roomId }).exec();
      if (!existingRoom) isUnique = true;
    }

    const newRoom = new this.roomModel({
      roomId,
      name,
      ownerName: owner.name,
      ownerKey: owner.nameKey,
      playlist: [],
    });

    return newRoom.save();
  }

  async getRoom(roomId: string): Promise<Room> {
    const room = await this.roomModel.findOne({ roomId }).exec();

    if (!room) {
      throw new NotFoundException(`Room not found: ${roomId}`);
    }
    
    return room;
  }

  async getAllRooms(): Promise<Room[]> {
    return this.roomModel.find().sort({ createdAt: -1 }).exec();
  }

  async addVideo(roomId: string, video: VideoItem): Promise<Room> {
    const room = await this.roomModel.findOneAndUpdate(
      { roomId },
      { $push: { playlist: video } },
      { returnDocument: 'after' },
    );
    
    if (!room) {
      throw new NotFoundException(`Room not found: ${roomId}`);
    }
    
    return room;
  }

  async updateRoomStatus(roomId: string, settings: Partial<Room>): Promise<Room> {
    const room = await this.roomModel.findOneAndUpdate(
      { roomId },
      { $set: { ...settings } },
      { returnDocument: 'after' },
    );
    
    if (!room) {
      throw new NotFoundException(`Room not found: ${roomId}`);
    }
    
    return room;
  }

  async clearPlaylist(roomId: string): Promise<Room> {
    const room = await this.roomModel.findOneAndUpdate(
      { roomId },
      { 
        $set: { 
          playlist: [], 
          currentIdx: 0, 
          isPlaying: false 
        } 
      },
      { returnDocument: 'after' },
    );

    if (!room) {
      throw new NotFoundException(`Room not found: ${roomId}`);
    }

    return room;
  }

  async removeVideo(roomId: string, index: number): Promise<Room> {
    const room = await this.roomModel.findOne({ roomId });
    if (!room) {
      throw new NotFoundException(`Room not found: ${roomId}`);
    }
    
    room.playlist.splice(index, 1);

  
    if (index < room.currentIdx) {
      room.currentIdx -= 1;
    } else if (index === room.currentIdx) {
      room.isPlaying = false; 
    }

    return room.save();
  }
}