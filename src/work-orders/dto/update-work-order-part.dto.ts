import { IsInt, Min } from 'class-validator';

export class UpdateWorkOrderPartDto {
  @IsInt()
  @Min(1)
  quantityUsed: number;
}
