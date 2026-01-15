import { Controller, Get, Query, HttpStatus, HttpCode } from '@nestjs/common';
import { DataVerificationService } from './data-verification.service';

@Controller('data-verification')
export class DataVerificationController {
  constructor(private readonly dailyDeliveriesService: DataVerificationService) { }

  @Get('overview')
  @HttpCode(HttpStatus.OK)
  async getDailyDeliveriesOverview(
    @Query('date') date?: string,
    @Query('workerId') workerId?: string,
    @Query('customerId') customerId?: string,
    @Query('areaId') areaId?: string,
  ) {
    try {
      const filters = {
        date: date ? new Date(date) : new Date(),
        customerId: customerId ? parseInt(customerId) : undefined,
        workerId: workerId ? parseInt(workerId) : undefined,
        areaId: areaId ? parseInt(areaId) : undefined,
      };

      const result = await this.dailyDeliveriesService.getDailyDeliveriesOverview(filters);

      return {
        success: true,
        message: 'Daily deliveries overview retrieved successfully',
        data: result
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to get daily deliveries overview',
        data: null
      };
    }
  }

  @Get('cash-summary')
  @HttpCode(HttpStatus.OK)
  async getDailySummary(@Query('date') date?: string, @Query('workerId') workerId?: string) {
    try {
      const targetDate = date ? new Date(date) : new Date();
      const worker = workerId ? parseInt(workerId) : 0;
      const result = await this.dailyDeliveriesService.getWorkerCashSummary(targetDate, worker);

      return {
        success: true,
        message: 'Worker cash summary retrieved successfully',
        data: result
      };
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Failed to get worker cash summary',
        data: null
      };
    }
  }
}
