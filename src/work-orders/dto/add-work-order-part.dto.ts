import { IsInt, Min } from 'class-validator';

export class AddWorkOrderPartDto {
  @IsInt()
  @Min(1)
  itemId: number;

  @IsInt()
  @Min(1)
  quantityUsed: number;
}
