import { IsNumber, IsNotEmpty, IsDateString, Min, Max, IsOptional } from 'class-validator';

export class AddPaymentDto {
    @IsNumber()
    @Min(1)
    @Max(12)
    month: number;

    @IsNumber()
    @Min(2000)
    @Max(2100)
    year: number;

    @IsDateString()
    @IsNotEmpty()
    date: string;

    @IsNumber()
    @IsOptional()
    previousBalance?: number;

    @IsNumber()
    todayBill: number;

    @IsNumber()
    @IsOptional()
    totalBalance?: number;

    @IsNumber()
    onlinePayment: number;

    @IsNumber()
    cashPayment: number;

    @IsNumber()
    commission: number;

    @IsNumber()
    @IsOptional()
    finalBalance?: number;
}
