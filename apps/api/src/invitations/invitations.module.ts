import { Module } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { MailModule } from '../mail/mail.module';
import { InvitationsController } from './invitations.controller';
import { InvitationsService } from './invitations.service';

@Module({
  imports: [MailModule],
  controllers: [InvitationsController],
  providers: [InvitationsService, PrismaService],
  exports: [InvitationsService]
})
export class InvitationsModule {}
