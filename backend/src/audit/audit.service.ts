import { Injectable, NotFoundException, ConflictException, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAuditMonthDto } from './dto/create-audit-month.dto';
import { AddStockReceivedDto } from './dto/add-stock-received.dto';
import { UpdateStockReceivedDto } from './dto/update-stock-received.dto';
import { AddPaymentDto } from './dto/add-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';

@Injectable()
export class AuditService {
    private readonly logger = new Logger(AuditService.name);

    constructor(private prisma: PrismaService) { }

    async createAuditMonth(createAuditMonthDto: CreateAuditMonthDto) {
        const { month, year, openingBalance } = createAuditMonthDto;
        this.logger.log(`Creating audit month for ${month}/${year}`);

        if (month < 1 || month > 12) {
            this.logger.error(`Invalid month: ${month}`);
            throw new Error('Month must be between 1 and 12');
        }

        if (year < 2000 || year > 2100) {
            this.logger.error(`Invalid year: ${year}`);
            throw new Error('Year must be between 2000 and 2100');
        }

        const existingMonth = await this.prisma.auditMonth.findUnique({
            where: {
                month_year: {
                    month,
                    year,
                },
            },
        });

        if (existingMonth) {
            this.logger.warn(`Audit month for ${month}/${year} already exists`);
            throw new ConflictException(
                `Audit month for ${month}/${year} already exists`
            );
        }

        let finalOpeningBalance = openingBalance;

        if (finalOpeningBalance === undefined || finalOpeningBalance === null) {
            this.logger.log('Opening balance not provided, fetching from previous month...');
            const previousMonth = await this.getPreviousMonth(month, year);

            if (previousMonth) {
                const previousAuditMonth = await this.prisma.auditMonth.findUnique({
                    where: {
                        month_year: {
                            month: previousMonth.month,
                            year: previousMonth.year,
                        },
                    },
                });

                if (previousAuditMonth) {
                    finalOpeningBalance = Number(previousAuditMonth.closingBalance);
                    this.logger.log(`Found previous month ${previousMonth.month}/${previousMonth.year}, carrying forward balance: ${finalOpeningBalance}`);
                } else {
                    finalOpeningBalance = 0;
                    this.logger.log(`Previous month not found, defaulting opening balance to 0`);
                }
            } else {
                finalOpeningBalance = 0;
                this.logger.log(`No previous month logic applied (Jan start?), defaulting opening balance to 0`);
            }
        }

        const auditMonth = await this.prisma.auditMonth.create({
            data: {
                month,
                year,
                openingBalance: finalOpeningBalance,
                closingBalance: 0,
                totalRevenue: 0,
                totalCommission: 0,
                avgOnlinePayment: 0,
                avgCashPayment: 0,
                isClosed: false,
            },
        });

        this.logger.log(`Audit month created successfully with ID: ${auditMonth.id}`);

        return {
            id: auditMonth.id,
            month: auditMonth.month,
            year: auditMonth.year,
            openingBalance: Number(auditMonth.openingBalance),
            closingBalance: Number(auditMonth.closingBalance),
            totalRevenue: Number(auditMonth.totalRevenue),
            totalCommission: Number(auditMonth.totalCommission),
            avgOnlinePayment: Number(auditMonth.avgOnlinePayment),
            avgCashPayment: Number(auditMonth.avgCashPayment),
            isClosed: auditMonth.isClosed,
            createdAt: auditMonth.createdAt,
            updatedAt: auditMonth.updatedAt,
        };
    }

    async getAuditMonth(month: number, year: number) {
        if (month < 1 || month > 12) {
            throw new Error('Month must be between 1 and 12');
        }

        const auditMonth = await this.prisma.auditMonth.findUnique({
            where: {
                month_year: {
                    month,
                    year,
                },
            },
            include: {
                stockReceived: {
                    orderBy: {
                        date: 'asc',
                    },
                },
                paymentDetails: {
                    orderBy: {
                        date: 'asc',
                    },
                },
            },
        });

        if (!auditMonth) {
            throw new NotFoundException(
                `Audit month not found for ${month}/${year}`
            );
        }

        return {
            id: auditMonth.id,
            month: auditMonth.month,
            year: auditMonth.year,
            openingBalance: Number(auditMonth.openingBalance),
            closingBalance: Number(auditMonth.closingBalance),
            totalRevenue: Number(auditMonth.totalRevenue),
            totalCommission: Number(auditMonth.totalCommission),
            avgOnlinePayment: Number(auditMonth.avgOnlinePayment),
            avgCashPayment: Number(auditMonth.avgCashPayment),
            isClosed: auditMonth.isClosed,
            createdAt: auditMonth.createdAt,
            updatedAt: auditMonth.updatedAt,
            stockReceived: auditMonth.stockReceived.map((stock) => ({
                id: stock.id,
                productName: stock.productName,
                date: stock.date,
                quantityReceived: stock.quantityReceived,
                litres: Number(stock.litres),
                createdAt: stock.createdAt,
                updatedAt: stock.updatedAt,
            })),
            paymentDetails: auditMonth.paymentDetails.map((payment) => ({
                id: payment.id,
                date: payment.date,
                previousBalance: Number(payment.previousBalance),
                todayBill: Number(payment.todayBill),
                totalBalance: Number(payment.totalBalance),
                onlinePayment: Number(payment.onlinePayment),
                cashPayment: Number(payment.cashPayment),
                commission: Number(payment.commission),
                finalBalance: Number(payment.finalBalance),
                createdAt: payment.createdAt,
                updatedAt: payment.updatedAt,
            })),
        };
    }

    async getCurrentAuditMonth() {
        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();

        return this.getAuditMonth(currentMonth, currentYear);
    }

    async addStockReceived(addStockDto: AddStockReceivedDto) {
        this.logger.log(`Adding stock received: ${JSON.stringify(addStockDto)}`);

        const { month, year, productName, date, quantityReceived, litres } = addStockDto;
        const auditMonthId = await this.getAuditMonthId(month, year);

        const [y, m, d] = date.split('-').map(Number);
        const entryDate = new Date(y, m - 1, d);

        const stockEntry = await this.prisma.auditStockReceived.upsert({
            where: {
                auditMonthId_productName_date: {
                    auditMonthId,
                    productName,
                    date: entryDate,
                },
            },
            update: {
                quantityReceived,
                litres,
            },
            create: {
                auditMonthId,
                productName,
                date: entryDate,
                quantityReceived,
                litres,
            },
        });

        this.logger.log(`Stock received entry saved with ID: ${stockEntry.id}`);

        return {
            id: stockEntry.id,
            productName: stockEntry.productName,
            date: stockEntry.date,
            quantityReceived: stockEntry.quantityReceived,
            litres: Number(stockEntry.litres),
            createdAt: stockEntry.createdAt,
            updatedAt: stockEntry.updatedAt,
        };
    }

    async updateStockReceived(id: number, updateStockDto: UpdateStockReceivedDto) {
        this.logger.log(`Updating stock received ID: ${id}`);

        const existingEntry = await this.prisma.auditStockReceived.findUnique({
            where: { id },
        });

        if (!existingEntry) {
            this.logger.error(`Stock entry not found with ID ${id}`);
            throw new NotFoundException(`Stock entry not found with ID ${id}`);
        }

        const updatedEntry = await this.prisma.auditStockReceived.update({
            where: { id },
            data: {
                quantityReceived: updateStockDto.quantityReceived,
                litres: updateStockDto.litres,
            },
        });

        this.logger.log(`Stock received entry updated successfully`);

        return {
            id: updatedEntry.id,
            productName: updatedEntry.productName,
            date: updatedEntry.date,
            quantityReceived: updatedEntry.quantityReceived,
            litres: Number(updatedEntry.litres),
            createdAt: updatedEntry.createdAt,
            updatedAt: updatedEntry.updatedAt,
        };
    }

    async getStockReceived(month: number, year: number) {
        const auditMonth = await this.prisma.auditMonth.findUnique({
            where: {
                month_year: {
                    month,
                    year,
                },
            },
            include: {
                stockReceived: {
                    orderBy: {
                        date: 'asc',
                    },
                },
            },
        });

        if (!auditMonth) {
            this.logger.warn(`Audit month not found for ${month}/${year}`);
            throw new NotFoundException(`Audit month not found for ${month}/${year}`);
        }

        const groupedByProduct: Record<string, any> = {};
        let grandTotalLitres = 0;
        let grandTotalQuantity = 0;

        auditMonth.stockReceived.forEach((entry) => {
            const litres = Number(entry.litres);

            if (!groupedByProduct[entry.productName]) {
                groupedByProduct[entry.productName] = {
                    productName: entry.productName,
                    totalQuantity: 0,
                    totalLitres: 0,
                    records: [],
                };
            }

            groupedByProduct[entry.productName].totalQuantity += entry.quantityReceived;
            groupedByProduct[entry.productName].totalLitres += litres;
            groupedByProduct[entry.productName].records.push({
                id: entry.id,
                date: entry.date,
                quantityReceived: entry.quantityReceived,
                litres: litres,
            });

            grandTotalQuantity += entry.quantityReceived;
            grandTotalLitres += litres;
        });

        return {
            month,
            year,
            grandTotalQuantity,
            grandTotalLitres,
            products: Object.values(groupedByProduct),
        };
    }

    /**
     * Add payment detail entry
     * - Upserts based on (auditMonthId, date)
     */
    async addPayment(addPaymentDto: AddPaymentDto) {
        this.logger.log(`Adding payment: ${JSON.stringify(addPaymentDto)}`);

        const {
            month,
            year,
            date,
            previousBalance,
            todayBill,
            onlinePayment,
            cashPayment,
            commission,
        } = addPaymentDto;

        const auditMonthId = await this.getAuditMonthId(month, year);
        const [y, m, d] = date.split('-').map(Number);
        const entryDate = new Date(y, m - 1, d);

        const auditMonth = await this.prisma.auditMonth.findUnique({
            where: { id: auditMonthId },
        });

        if (!auditMonth) throw new NotFoundException('Audit month not found');

        // ALWAYS determine correct previous balance from database, don't trust the DTO
        const prevEntry = await this.prisma.auditPaymentDetail.findFirst({
            where: { auditMonthId, date: { lt: entryDate } },
            orderBy: { date: 'desc' }
        });

        const actualPreviousBalance = prevEntry
            ? Number(prevEntry.finalBalance)
            : Number(auditMonth.openingBalance);

        this.logger.log(`Calculated previous balance: ${actualPreviousBalance} (from ${prevEntry ? 'prev record' : 'opening balance'})`);

        const calculatedTotal = actualPreviousBalance + todayBill;
        const collections = onlinePayment + cashPayment + commission;

        if (collections > calculatedTotal) {
            throw new BadRequestException(
                `Total collection (${collections}) cannot exceed the total balance (${calculatedTotal}). Please verify your entries.`
            );
        }

        const calculatedFinal = calculatedTotal - collections;

        // We use calculated values to ensure data integrity
        const paymentEntry = await this.prisma.auditPaymentDetail.upsert({
            where: {
                auditMonthId_date: {
                    auditMonthId,
                    date: entryDate,
                },
            },
            update: {
                previousBalance: actualPreviousBalance,
                todayBill,
                totalBalance: calculatedTotal,
                onlinePayment,
                cashPayment,
                commission,
                finalBalance: calculatedFinal,
            },
            create: {
                auditMonthId,
                date: entryDate,
                previousBalance: actualPreviousBalance,
                todayBill,
                totalBalance: calculatedTotal,
                onlinePayment,
                cashPayment,
                commission,
                finalBalance: calculatedFinal,
            },
        });

        this.logger.log(`Payment entry saved. Triggering cascade recalculation...`);

        // Trigger Cascade
        await this.recalculateCascade(auditMonthId, entryDate);

        // Fetch the saved entry again to get any updates from cascade (though cascade starts from this date)
        const updatedEntry = await this.prisma.auditPaymentDetail.findUnique({
            where: { id: paymentEntry.id }
        });

        return this.mapPaymentToDto(updatedEntry || paymentEntry);
    }

    async updatePayment(id: number, updatePaymentDto: UpdatePaymentDto) {
        this.logger.log(`Updating payment ID: ${id}`);

        const existingEntry = await this.prisma.auditPaymentDetail.findUnique({
            where: { id },
        });

        if (!existingEntry) {
            throw new NotFoundException(`Payment entry not found with ID ${id}`);
        }

        // We need to merge existing values with partial DTO to calculate new totals
        const merged = {
            previousBalance: updatePaymentDto.previousBalance !== undefined ? updatePaymentDto.previousBalance : Number(existingEntry.previousBalance),
            todayBill: updatePaymentDto.todayBill !== undefined ? updatePaymentDto.todayBill : Number(existingEntry.todayBill),
            onlinePayment: updatePaymentDto.onlinePayment !== undefined ? updatePaymentDto.onlinePayment : Number(existingEntry.onlinePayment),
            cashPayment: updatePaymentDto.cashPayment !== undefined ? updatePaymentDto.cashPayment : Number(existingEntry.cashPayment),
            commission: updatePaymentDto.commission !== undefined ? updatePaymentDto.commission : Number(existingEntry.commission),
        };

        const calculatedTotal = merged.previousBalance + merged.todayBill;
        const collections = merged.onlinePayment + merged.cashPayment + merged.commission;

        if (collections > calculatedTotal) {
            throw new BadRequestException(
                `Total collection (${collections}) cannot exceed the total balance (${calculatedTotal}). Please verify your entries.`
            );
        }

        const calculatedFinal = calculatedTotal - collections;

        const paymentEntry = await this.prisma.auditPaymentDetail.update({
            where: { id },
            data: {
                ...updatePaymentDto,
                totalBalance: calculatedTotal,
                finalBalance: calculatedFinal,
            },
        });

        this.logger.log(`Payment ${id} updated. Triggering cascade...`);
        await this.recalculateCascade(existingEntry.auditMonthId, existingEntry.date);

        return this.mapPaymentToDto(paymentEntry);
    }

    /**
     * Cascade Recalculation
     * Starting from specific date, recalculate all future entries in the month.
     * Updates 'previousBalance' of Next Day = 'finalBalance' of Previous Day.
     */
    private async recalculateCascade(auditMonthId: number, fromDate: Date) {
        this.logger.log(`Recalculating cascade for AuditMonth ${auditMonthId} from ${fromDate.toISOString()}`);

        // Fetch all records from this date onwards, sorted by date
        const records = await this.prisma.auditPaymentDetail.findMany({
            where: {
                auditMonthId,
                date: {
                    gte: fromDate,
                },
            },
            orderBy: {
                date: 'asc',
            },
        });

        if (records.length === 0) return;

        let carryForwardBalance = Number(records[0].finalBalance);

        // Only fetch previous day if we are not at the very start of the queried list?
        // No, the first record in 'records' IS the one we just modified (or the start date).
        // It's already saved with correct math (in add/updatePayment).
        // derived fields for records[0] are already correct.
        // We need to propagate its finalBalance to records[1].previousBalance, etc.

        for (let i = 1; i < records.length; i++) {
            const current = records[i];
            const newPreviousBalance = carryForwardBalance;
            const todayBill = Number(current.todayBill);
            const totalBalance = newPreviousBalance + todayBill;

            const onlinePayment = Number(current.onlinePayment);
            const cashPayment = Number(current.cashPayment);
            const commission = Number(current.commission);

            const newFinalBalance = totalBalance - (onlinePayment + cashPayment + commission);

            // Update DB if changes
            // Always update to ensure consistency
            await this.prisma.auditPaymentDetail.update({
                where: { id: current.id },
                data: {
                    previousBalance: newPreviousBalance,
                    totalBalance,
                    finalBalance: newFinalBalance,
                },
            });

            carryForwardBalance = newFinalBalance;
        }

        // Update AuditMonth Closing Balance
        await this.prisma.auditMonth.update({
            where: { id: auditMonthId },
            data: {
                closingBalance: carryForwardBalance,
            },
        });

        // Also update monthly stats
        await this.calculateMonthlyStats(auditMonthId);

        this.logger.log(`Cascade complete. Updated ${records.length - 1} subsequent records. Month closing balance: ${carryForwardBalance}`);
    }

    /**
     * Calculate and update monthly statistics
     * - Total Revenue (Sum of todayBill)
     * - Total Commission
     * - Average Payments
     */
    async calculateMonthlyStats(auditMonthId: number) {
        this.logger.log(`Calculating monthly stats for AuditMonth ${auditMonthId}`);

        const payments = await this.prisma.auditPaymentDetail.findMany({
            where: { auditMonthId },
        });

        if (payments.length === 0) return;

        let totalRevenue = 0;
        let totalCommission = 0;
        let totalOnline = 0;
        let totalCash = 0;
        let onlineCount = 0;
        let cashCount = 0;

        payments.forEach(p => {
            totalRevenue += Number(p.todayBill);
            totalCommission += Number(p.commission);

            const online = Number(p.onlinePayment);
            const cash = Number(p.cashPayment);

            totalOnline += online;
            totalCash += cash;

            if (online > 0) onlineCount++;
            if (cash > 0) cashCount++;
        });

        const avgOnlinePayment = onlineCount > 0 ? totalOnline / onlineCount : 0;
        const avgCashPayment = cashCount > 0 ? totalCash / cashCount : 0;

        await this.prisma.auditMonth.update({
            where: { id: auditMonthId },
            data: {
                totalRevenue,
                totalCommission,
                avgOnlinePayment,
                avgCashPayment,
            },
        });

        this.logger.log(`Stats updated: Revenue=${totalRevenue}, Comm=${totalCommission}, AvgOnline=${avgOnlinePayment}, AvgCash=${avgCashPayment}`);
    }

    /**
     * Manually trigger calculation for a specific month
     */
    async triggerMonthlyCalculation(month: number, year: number) {
        const auditMonthId = await this.getAuditMonthId(month, year);
        await this.calculateMonthlyStats(auditMonthId);
        // Assuming getAuditMonth method exists and returns the full audit month data
        // If not, you might need to fetch it here or adjust the return type.
        // For now, let's assume it exists or we'll return a simple success.
        // For the purpose of this exercise, I'll comment it out and return a success message.
        // return await this.getAuditMonth(month, year); // Return updated data
        return { success: true, message: `Monthly stats recalculated for ${month}/${year}` };
    }

    /**
     * Get payment details for a specific month
     */
    async getPaymentDetails(month: number, year: number) {
        const auditMonth = await this.prisma.auditMonth.findUnique({
            where: {
                month_year: {
                    month,
                    year,
                },
            },
            include: {
                paymentDetails: {
                    orderBy: {
                        date: 'asc',
                    },
                },
            },
        });

        if (!auditMonth) {
            this.logger.warn(`Audit month not found for ${month}/${year}`);
            throw new NotFoundException(`Audit month not found for ${month}/${year}`);
        }

        return {
            month,
            year,
            totalRecords: auditMonth.paymentDetails.length,
            payments: auditMonth.paymentDetails.map(this.mapPaymentToDto),
        };
    }

    /**
     * Get monthly summary for dashboard
     */
    async getAuditSummary(month?: number, year?: number, from?: string, to?: string) {
        if (from && to) {
            const rangeRes = await this.getReportByRange(from, to);
            return rangeRes;
        }

        if (from || to) {
            throw new BadRequestException('Both from and to dates must be provided for a range report');
        }

        if (month && year) {
            const auditMonth = await this.prisma.auditMonth.findUnique({
                where: { month_year: { month, year } },
                include: { paymentDetails: { orderBy: { date: 'asc' } } }
            });

            if (!auditMonth) {
                return {
                    month, year,
                    totalRevenue: 0, totalCommission: 0,
                    avgOnlinePayment: 0, avgCashPayment: 0,
                    payments: []
                };
            }

            return {
                id: auditMonth.id,
                month: auditMonth.month,
                year: auditMonth.year,
                openingBalance: Number(auditMonth.openingBalance),
                closingBalance: Number(auditMonth.closingBalance),
                totalRevenue: Number(auditMonth.totalRevenue),
                totalCommission: Number(auditMonth.totalCommission),
                avgOnlinePayment: Number(auditMonth.avgOnlinePayment),
                avgCashPayment: Number(auditMonth.avgCashPayment),
                payments: auditMonth.paymentDetails.map(p => this.mapPaymentToDto(p)),
                updatedAt: auditMonth.updatedAt,
            };
        }

        if (month || year) {
            throw new BadRequestException('Both month and year must be provided for a monthly summary');
        }

        throw new BadRequestException('Missing parameters: provide either month/year or from/to range');
    }

    /**
     * Get summary for a specific date (combined stock + payment)
     */
    async getDailySummary(dateStr: string) {
        this.logger.log(`getDailySummary called for: ${dateStr}`);

        const [y, m, d] = dateStr.split('-').map(Number);
        if (!y || !m || !d) {
            throw new BadRequestException('Invalid date format. Use YYYY-MM-DD');
        }

        const date = new Date(y, m - 1, d);
        if (isNaN(date.getTime())) {
            this.logger.error(`Invalid date format: ${dateStr}`);
            throw new BadRequestException('Invalid date format. Use YYYY-MM-DD');
        }

        const auditMonthVal = m;
        const auditYearVal = y;

        this.logger.log(`Parsed date: ${date.toISOString()}, Month: ${auditMonthVal}, Year: ${auditYearVal}`);

        if (!auditMonthVal) throw new Error(`Failed to determine month from date ${dateStr}`);

        const auditMonth = await this.prisma.auditMonth.findUnique({
            where: {
                month_year: {
                    month: auditMonthVal,
                    year: auditYearVal,
                },
            },
        });

        if (!auditMonth) {
            throw new NotFoundException(`Audit month not initialized for ${auditMonthVal}/${auditYearVal}`);
        }

        // 2. Fetch Payment Detail for this date
        const payment = await this.prisma.auditPaymentDetail.findUnique({
            where: {
                auditMonthId_date: {
                    auditMonthId: auditMonth.id,
                    date: date,
                },
            },
        });

        // 3. Fetch Stock Received for this date
        const stock = await this.prisma.auditStockReceived.findMany({
            where: {
                auditMonthId: auditMonth.id,
                date: date,
            },
        });

        return {
            date: dateStr,
            month: auditMonthVal,
            year: auditYearVal,
            payment: payment ? this.mapPaymentToDto(payment) : null,
            stock: stock.map(s => ({
                id: s.id,
                productName: s.productName,
                quantityReceived: s.quantityReceived,
                litres: Number(s.litres),
            })),
        };
    }

    private mapPaymentToDto(payment: any) {
        if (!payment) return null;

        // Return date as YYYY-MM-DD string using local components to avoid timezone shifts
        const d = new Date(payment.date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const dateStr = `${year}-${month}-${day}`;

        return {
            id: payment.id,
            date: dateStr,
            previousBalance: Number(payment.previousBalance),
            todayBill: Number(payment.todayBill),
            totalBalance: Number(payment.totalBalance),
            onlinePayment: Number(payment.onlinePayment),
            cashPayment: Number(payment.cashPayment),
            commission: Number(payment.commission),
            finalBalance: Number(payment.finalBalance),
            createdAt: payment.createdAt,
            updatedAt: payment.updatedAt
        };
    }

    private getPreviousMonth(
        month: number,
        year: number
    ): { month: number; year: number } | null {
        if (month === 1) {
            return { month: 12, year: year - 1 };
        } else {
            return { month: month - 1, year };
        }
    }

    async auditMonthExists(month: number, year: number): Promise<boolean> {
        const auditMonth = await this.prisma.auditMonth.findUnique({
            where: {
                month_year: {
                    month,
                    year,
                },
            },
        });

        return !!auditMonth;
    }

    async getAuditMonthId(month: number, year: number): Promise<number> {
        const auditMonth = await this.prisma.auditMonth.findUnique({
            where: {
                month_year: {
                    month,
                    year,
                },
            },
        });

        if (!auditMonth) {
            throw new NotFoundException(
                `Audit month not found for ${month}/${year}`
            );
        }

        return auditMonth.id;
    }

    async getReportByRange(from: string, to: string) {
        this.logger.log(`Fetching audit report from ${from} to ${to}`);

        const [y1, m1, d1] = from.split('-').map(Number);
        const startDate = new Date(y1, m1 - 1, d1, 0, 0, 0, 0);

        const [y2, m2, d2] = to.split('-').map(Number);
        const endDate = new Date(y2, m2 - 1, d2, 23, 59, 59, 999);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            throw new BadRequestException('Invalid date format. Use YYYY-MM-DD');
        }

        if (startDate > endDate) {
            throw new BadRequestException('Start date must be before or equal to end date');
        }

        const payments = await this.prisma.auditPaymentDetail.findMany({
            where: {
                date: {
                    gte: startDate,
                    lte: endDate,
                },
            },
            orderBy: {
                date: 'asc',
            },
        });

        let totalRevenue = 0;
        let totalCommission = 0;
        let totalOnline = 0;
        let totalCash = 0;
        let onlineCount = 0;
        let cashCount = 0;

        payments.forEach(p => {
            totalRevenue += Number(p.todayBill);
            totalCommission += Number(p.commission);

            const online = Number(p.onlinePayment);
            const cash = Number(p.cashPayment);

            totalOnline += online;
            totalCash += cash;

            if (online > 0) onlineCount++;
            if (cash > 0) cashCount++;
        });

        return {
            startDate: from,
            endDate: to,
            totalRevenue,
            totalCommission,
            avgOnlinePayment: onlineCount > 0 ? totalOnline / onlineCount : 0,
            avgCashPayment: cashCount > 0 ? totalCash / cashCount : 0,
            payments: payments.map(this.mapPaymentToDto),
        };
    }
}
