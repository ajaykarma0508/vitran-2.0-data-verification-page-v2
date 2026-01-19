import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AuditService } from './audit.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditCronService {
    private readonly logger = new Logger(AuditCronService.name);

    constructor(
        private readonly auditService: AuditService,
        private readonly prisma: PrismaService,
    ) { }

    /**
     * Daily Job (11:59 PM)
     * Finalizes today's stats and ensures the day's record is initialized if missing.
     * In a production environment, this could also fetch data from Bill/Payment tables.
     */
    @Cron('59 23 * * *')
    async handleDailyAuditJob() {
        this.logger.log('Running Daily Audit Job at 11:59 PM');
        try {
            const now = new Date();
            const month = now.getMonth() + 1;
            const year = now.getFullYear();

            // 1. Recalculate stats for the current month to ensure everything is up to date
            const auditMonth = await this.prisma.auditMonth.findUnique({
                where: { month_year: { month, year } }
            });

            if (auditMonth) {
                await this.auditService.calculateMonthlyStats(auditMonth.id);
                this.logger.log(`Daily stats finalized for ${month}/${year}`);
            } else {
                this.logger.warn(`No active audit month found for ${month}/${year} during daily job`);
            }
        } catch (error) {
            this.logger.error(`Daily audit job failed: ${error.message}`);
        }
    }

    /**
     * Monthly Job (At 00:01 on the 1st day of every month)
     * 1. Closes the previous month.
     * 2. Automatically initializes the new month with the carry-forward balance.
     */
    @Cron('1 0 1 * *')
    async handleMonthlyAuditJob() {
        this.logger.log('Running Monthly Audit Job at 00:01 AM on the 1st');
        try {
            // Get previous month info
            const now = new Date();
            let prevMonth = now.getMonth(); // Date object's month is 0-indexed (so 1 is Feb, 0 is Jan)
            let prevYear = now.getFullYear();

            if (prevMonth === 0) {
                prevMonth = 12;
                prevYear -= 1;
            }

            this.logger.log(`Transitioning from ${prevMonth}/${prevYear} to ${now.getMonth() + 1}/${now.getFullYear()}`);

            // 1. Find and close the previous month
            const lastMonth = await this.prisma.auditMonth.findUnique({
                where: { month_year: { month: prevMonth, year: prevYear } }
            });

            if (lastMonth && !lastMonth.isClosed) {
                await this.prisma.auditMonth.update({
                    where: { id: lastMonth.id },
                    data: { isClosed: true }
                });
                this.logger.log(`Closed audit month ${prevMonth}/${prevYear}`);
            }

            // 2. Create the new month (AuditService.createAuditMonth handles carry-forward automatically)
            const currentMonth = now.getMonth() + 1;
            const currentYear = now.getFullYear();

            // Check if it already exists (to avoid duplicates if manually created)
            const existing = await this.prisma.auditMonth.findUnique({
                where: { month_year: { month: currentMonth, year: currentYear } }
            });

            if (!existing) {
                await this.auditService.createAuditMonth({
                    month: currentMonth,
                    year: currentYear
                });
                this.logger.log(`Automatically initialized audit month ${currentMonth}/${currentYear}`);
            } else {
                this.logger.log(`Audit month ${currentMonth}/${currentYear} already exists.`);
            }

        } catch (error) {
            this.logger.error(`Monthly audit job failed: ${error.message}`);
        }
    }
}
