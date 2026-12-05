import { IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateEquipmentDto {
  @IsInt()
  @Min(1)
  brandId: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  serialNumber: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  category: string;

  @IsInt()
  @Min(1)
  statusId: number;

  @IsOptional()
  @IsString()
  purchaseDate?: string | null;

  @IsInt()
  @Min(1)
  locationId: number;
}
