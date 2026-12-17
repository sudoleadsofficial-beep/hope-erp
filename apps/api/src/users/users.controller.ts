import { Body, Controller, Delete, Get, GoneException, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Role } from '../auth/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UpdateUserDto } from './dto';
import { UsersService } from './users.service';

@Controller('users')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Roles(Role.ADMIN)
  listUsers(@Query('take') take?: string, @Query('skip') skip?: string) {
    return this.users.listUsers(take, skip);
  }

  @Post()
  @Roles(Role.ADMIN)
  createUser() {
    throw new GoneException(
      'Direct password-based user creation has been replaced by secure user invitations. Use POST /api/invitations instead.'
    );
  }

  @Put(':id')
  @Roles(Role.ADMIN)
  updateUser(@Param('id') id: string, @Body() body: UpdateUserDto) {
    return this.users.updateUser(id, body);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  deleteUser(@Param('id') id: string) {
    return this.users.deleteUser(id);
  }
}
