import { IsNumber, IsString, IsNotEmpty, IsDateString, Min, Max } from 'class-validator';

export class AddStockReceivedDto {
    @IsNumber()
    @Min(1)
    @Max(12)
    month: number;

    @IsNumber()
    @Min(2000)
    @Max(2100)
    year: number;

    @IsString()
    @IsNotEmpty()
    productName: string;

    @IsDateString()
    @IsNotEmpty()
    date: string;

    @IsNumber()
    @Min(0)
    quantityReceived: number;

    @IsNumber()
    @Min(0)
    litres: number;
}
