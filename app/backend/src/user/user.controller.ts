import {
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  UseInterceptors,
  Controller,
  Get,
  Body,
  Patch,
  Post,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { UserService } from './user.service';
import { type UpdateProfile } from 'shared';
import 'multer';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import type { UserProfile, UserPublic } from 'shared';
@Controller('user')
export class UserController {
  constructor(readonly userService: UserService) {}

  @Patch('update')
  @UseGuards(JwtAuthGuard)
  async update(
    @Req() req: { user: UserPublic },
    @Body() updateUserDto: UpdateProfile,
  ) {
    const updatedUser = await this.userService.update(
      req.user.id,
      updateUserDto,
    );
    return {
      message: `User updated correctly`,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        username: updatedUser.username,
        name: updatedUser.name,
      },
    };
  }

  @Patch('update/picture')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadPicture(
    @Req() req: { user: UserPublic },
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }),
          new FileTypeValidator({ fileType: /^image\/(png|jpe?g|gif)$/ }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    const updatedUser = await this.userService.updatePicture(req.user.id, file);
    return { message: 'Picture updated', user: updatedUser };
  }

  @Get('friendlist')
  @UseGuards(JwtAuthGuard)
  getFriendList(@Req() req: { user: UserProfile }) {
    return this.userService.getFriendList(req.user.id);
  }

  @Get('pendinglist')
  @UseGuards(JwtAuthGuard)
  getPendingList(@Req() req: { user: UserProfile }) {
    return this.userService.getPendingList(req.user.id);
  }

  @Post('friends/add/:username')
  @UseGuards(JwtAuthGuard)
  async addFriend(
    @Req() req: { user: { id: string } },
    @Param('username') friendUsername: string,
  ) {
    return this.userService.addFriend(req.user.id, friendUsername);
  }

  @Patch('friends/deny/:friendId')
  @UseGuards(JwtAuthGuard)
  async denyRequest(
    @Req() req: { user: { id: string } },
    @Param('friendId') friendId: string,
  ) {
    return this.userService.denyFriend(req.user.id, friendId);
  }

  @Patch('friends/accept/:friendId')
  @UseGuards(JwtAuthGuard)
  async acceptRequest(
    @Req() req: { user: { id: string } },
    @Param('friendId') friendId: string,
  ) {
    return this.userService.acceptFriend(req.user.id, friendId);
  }

  @Get('publicProfile/:username')
  @UseGuards(JwtAuthGuard)
  async getPublicProfile(@Param('username') username: string) {
    return this.userService.getPublicProfile(username);
  }
}
