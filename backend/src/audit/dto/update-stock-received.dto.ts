import { IsNumber, Min } from 'class-validator';

export class UpdateStockReceivedDto {
    @IsNumber()
    @Min(0)
    quantityReceived: number;

    @IsNumber()
    @Min(0)
    litres: number;
}
