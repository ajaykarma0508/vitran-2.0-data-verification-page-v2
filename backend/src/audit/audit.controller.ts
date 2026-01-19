import { Controller, Post, Get, Put, Body, Param, HttpStatus, HttpCode, Logger, Query, BadRequestException, HttpException } from '@nestjs/common';
import { AuditService } from './audit.service';
import { CreateAuditMonthDto } from './dto/create-audit-month.dto';
import { AddStockReceivedDto } from './dto/add-stock-received.dto';
import { UpdateStockReceivedDto } from './dto/update-stock-received.dto';
import { AddPaymentDto } from './dto/add-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { AuditSummaryQueryDto } from './dto/audit-summary-query.dto';

@Controller('audit')
export class AuditController {
    private readonly logger = new Logger(AuditController.name);

    constructor(private readonly auditService: AuditService) { }

    @Post('month/create')
    @HttpCode(HttpStatus.CREATED)
    async createAuditMonth(@Body() createAuditMonthDto: CreateAuditMonthDto) {
        try {
            this.logger.log(`Request to create audit month: ${JSON.stringify(createAuditMonthDto)}`);
            const result = await this.auditService.createAuditMonth(createAuditMonthDto);
            return {
                success: true,
                message: 'Audit month created successfully',
                data: result
            };
        } catch (error) {
            this.logger.error(`Failed to create audit month: ${error.message}`);
            return {
                success: false,
                message: error.message || 'Failed to create audit month',
                data: null
            };
        }
    }

    @Get('month/:month/:year')
    @HttpCode(HttpStatus.OK)
    async getAuditMonth(
        @Param('month') month: string,
        @Param('year') year: string
    ) {
        try {
            const result = await this.auditService.getAuditMonth(
                parseInt(month),
                parseInt(year)
            );
            return {
                success: true,
                message: 'Audit month retrieved successfully',
                data: result
            };
        } catch (error) {
            this.logger.error(`Failed to get audit month ${month}/${year}: ${error.message}`);
            return {
                success: false,
                message: error.message || 'Failed to get audit month',
                data: null
            };
        }
    }

    @Get('month/current')
    @HttpCode(HttpStatus.OK)
    async getCurrentAuditMonth() {
        try {
            const result = await this.auditService.getCurrentAuditMonth();
            return {
                success: true,
                message: 'Current audit month retrieved successfully',
                data: result
            };
        } catch (error) {
            this.logger.error(`Failed to get current audit month: ${error.message}`);
            return {
                success: false,
                message: error.message || 'Failed to get current audit month',
                data: null
            };
        }
    }

    @Post('stock/add')
    @HttpCode(HttpStatus.OK)
    async addStockReceived(@Body() addStockDto: AddStockReceivedDto) {
        try {
            this.logger.log(`Request to add stock: ${JSON.stringify(addStockDto)}`);
            const result = await this.auditService.addStockReceived(addStockDto);
            return {
                success: true,
                message: 'Stock received entry saved successfully',
                data: result
            };
        } catch (error) {
            this.logger.error(`Failed to adding stock: ${error.message}`);
            return {
                success: false,
                message: error.message || 'Failed to save stock received entry',
                data: null
            };
        }
    }

    @Put('stock/update/:id')
    @HttpCode(HttpStatus.OK)
    async updateStockReceived(
        @Param('id') id: string,
        @Body() updateStockDto: UpdateStockReceivedDto
    ) {
        try {
            this.logger.log(`Request to update stock ID ${id}: ${JSON.stringify(updateStockDto)}`);
            const result = await this.auditService.updateStockReceived(
                parseInt(id),
                updateStockDto
            );
            return {
                success: true,
                message: 'Stock received entry updated successfully',
                data: result
            };
        } catch (error) {
            this.logger.error(`Failed to update stock ID ${id}: ${error.message}`);
            return {
                success: false,
                message: error.message || 'Failed to update stock received entry',
                data: null
            };
        }
    }

    @Get('stock/:month/:year')
    @HttpCode(HttpStatus.OK)
    async getStockReceived(
        @Param('month') month: string,
        @Param('year') year: string
    ) {
        const result = await this.auditService.getStockReceived(
            parseInt(month),
            parseInt(year)
        );
        return {
            success: true,
            message: 'Stock received report retrieved successfully',
            data: result
        };
    }

    @Post('payment/add')
    @HttpCode(HttpStatus.OK)
    async addPayment(@Body() addPaymentDto: AddPaymentDto) {
        this.logger.log(`Request to add payment: ${JSON.stringify(addPaymentDto)}`);
        const result = await this.auditService.addPayment(addPaymentDto);
        return {
            success: true,
            message: 'Payment entry saved successfully',
            data: result
        };
    }

    @Put('payment/update/:id')
    @HttpCode(HttpStatus.OK)
    async updatePayment(
        @Param('id') id: string,
        @Body() updatePaymentDto: UpdatePaymentDto
    ) {
        this.logger.log(`Request to update payment ID ${id}: ${JSON.stringify(updatePaymentDto)}`);
        const result = await this.auditService.updatePayment(
            parseInt(id),
            updatePaymentDto
        );
        return {
            success: true,
            message: 'Payment entry updated successfully',
            data: result
        };
    }

    @Get('payment/:month/:year')
    @HttpCode(HttpStatus.OK)
    async getPaymentDetails(
        @Param('month') month: string,
        @Param('year') year: string
    ) {
        const result = await this.auditService.getPaymentDetails(
            parseInt(month),
            parseInt(year)
        );
        return {
            success: true,
            message: 'Payment details retrieved successfully',
            data: result
        };
    }

    @Post('calculate/month/:month/:year')
    @HttpCode(HttpStatus.OK)
    async calculateMonthlyStats(
        @Param('month') month: string,
        @Param('year') year: string
    ) {
        this.logger.log(`Request to calculate monthly stats for ${month}/${year}`);
        const result = await this.auditService.triggerMonthlyCalculation(
            parseInt(month),
            parseInt(year)
        );
        return {
            success: true,
            message: 'Monthly stats calculated successfully',
            data: result
        };
    }

    @Get('summary/date/:date')
    @HttpCode(HttpStatus.OK)
    async getDailySummary(@Param('date') date: string) {
        const result = await this.auditService.getDailySummary(date);
        return {
            success: true,
            message: 'Daily summary retrieved successfully',
            data: result
        };
    }

    @Get('summary')
    @HttpCode(HttpStatus.OK)
    async getAuditSummary(
        @Query() query: AuditSummaryQueryDto
    ) {
        try {
            const { month, year, from, to } = query;

            // Manual parameter cross-validation (matching existing pattern)
            if ((from && !to) || (!from && to)) {
                throw new BadRequestException('Both from and to dates must be provided for a range report');
            }

            if ((month && !year) || (!month && year)) {
                throw new BadRequestException('Both month and year must be provided for a monthly summary');
            }

            if (!from && !month) {
                throw new BadRequestException('Missing parameters: provide either month/year or from/to range');
            }

            const result = await this.auditService.getAuditSummary(
                month ? parseInt(month) : undefined,
                year ? parseInt(year) : undefined,
                from,
                to
            );
            return {
                success: true,
                message: 'Audit data retrieved successfully',
                data: result
            };
        } catch (error) {
            this.logger.error(`Failed to get audit data: ${error.message}`);
            // If it's a known HttpException, throw it so the filter returns the correct status code (e.g. 400)
            if (error instanceof HttpException) {
                throw error;
            }
            return {
                success: false,
                message: error.message || 'Failed to get audit data',
                data: null
            };
        }
    }
}
