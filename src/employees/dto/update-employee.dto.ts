import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateEmployeeDto } from './create-employee.dto';

export class UpdateEmployeeDto extends PartialType(CreateEmployeeDto) {
  // lets an Admin re-activate an employee that was deactivated with DELETE
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
