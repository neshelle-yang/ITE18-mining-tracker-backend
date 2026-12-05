import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateInventoryItemDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  itemName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  stockKeepingUnit: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  category: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  quantityInStock?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  reorderLevel?: number;

  @IsNumber()
  @Min(0)
  unitCost: number;

  @IsInt()
  @Min(1)
  supplierId: number;

  @IsInt()
  @Min(1)
  warehouseId: number;
}
