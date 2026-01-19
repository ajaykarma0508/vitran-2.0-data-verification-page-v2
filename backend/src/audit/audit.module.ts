import { Module } from '@nestjs/common';
import { AuditService } from './audit.service';
import { AuditController } from './audit.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { AuditCronService } from './audit-cron.service';

@Module({
    imports: [PrismaModule],
    providers: [AuditService, AuditCronService],
    controllers: [AuditController],
    exports: [AuditService],
})
export class AuditModule { }
