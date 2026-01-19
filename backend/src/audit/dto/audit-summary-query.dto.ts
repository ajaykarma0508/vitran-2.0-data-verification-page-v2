import { IsOptional, IsString, IsDateString, IsNumberString } from 'class-validator';

export class AuditSummaryQueryDto {
    @IsOptional()
    @IsNumberString()
    month?: string;

    @IsOptional()
    @IsNumberString()
    year?: string;

    @IsOptional()
    @IsDateString()
    from?: string;

    @IsOptional()
    @IsDateString()
    to?: string;
}
