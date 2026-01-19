import { IsNumber, IsOptional, Min, Max } from 'class-validator';

export class CreateAuditMonthDto {
    @IsNumber()
    @Min(1)
    @Max(12)
    month: number;

    @IsNumber()
    @Min(2000)
    @Max(2100)
    year: number;

    @IsNumber()
    @IsOptional()
    openingBalance?: number;
}
