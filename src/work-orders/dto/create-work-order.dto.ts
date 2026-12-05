import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

const WO_STATUSES = ['Open', 'In Progress', 'On Hold', 'Completed', 'Cancelled'] as const;

export class CreateWorkOrderDto {
  @IsInt()
  @Min(1)
  equipmentId: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  assignedEmployeeId?: number | null;

  @IsString()
  @IsNotEmpty()
  issueDescription: string;

  @IsInt()
  @Min(1)
  priorityId: number;

  @IsOptional()
  @IsIn(WO_STATUSES)
  status?: (typeof WO_STATUSES)[number];
}
