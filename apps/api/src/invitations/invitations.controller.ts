import { Body, Controller, Get, HttpCode, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Role } from '../auth/roles';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AcceptInvitationDto, CreateInvitationDto, VerifyInvitationDto } from './dto';
import { InvitationsService } from './invitations.service';

@Controller('invitations')
export class InvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  @Get()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.ADMIN)
  listInvitations() {
    return this.invitations.listInvitations();
  }

  @Post()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.ADMIN)
  createInvitation(
    @Body() body: CreateInvitationDto,
    @Req() req: { user: { id: string; name: string } }
  ) {
    return this.invitations.createInvitation(body, req.user);
  }

  @Post(':id/resend')
  @HttpCode(200)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.ADMIN)
  resendInvitation(
    @Param('id') id: string,
    @Req() req: { user: { id: string; name: string } }
  ) {
    return this.invitations.resendInvitation(id, req.user);
  }

  @Post(':id/revoke')
  @HttpCode(200)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles(Role.ADMIN)
  revokeInvitation(@Param('id') id: string) {
    return this.invitations.revokeInvitation(id);
  }

  // Public endpoint — verifies invitation token status without authentication
  @Post('verify')
  @HttpCode(200)
  verifyInvitation(@Body() body: VerifyInvitationDto) {
    return this.invitations.verifyInvitation(body.token);
  }

  // Public endpoint — accepts invitation and creates/activates the user account
  @Post('accept')
  @HttpCode(200)
  acceptInvitation(@Body() body: AcceptInvitationDto) {
    return this.invitations.acceptInvitation(body);
  }
}
