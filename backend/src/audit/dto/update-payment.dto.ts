import { IsNumber, IsOptional } from 'class-validator';

export class UpdatePaymentDto {
    @IsNumber()
    @IsOptional()
    previousBalance?: number;

    @IsNumber()
    @IsOptional()
    todayBill?: number;

    @IsNumber()
    @IsOptional()
    totalBalance?: number;

    @IsNumber()
    @IsOptional()
    onlinePayment?: number;

    @IsNumber()
    @IsOptional()
    cashPayment?: number;

    @IsNumber()
    @IsOptional()
    commission?: number;

    @IsNumber()
    @IsOptional()
    finalBalance?: number;
}
