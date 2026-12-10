import {
  IsEmail, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min, MinLength,
} from 'class-validator';

export class CreateEmployeeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  firstName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  lastName: string;

  @IsInt()
  @Min(1)
  roleId: number;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  contactNumber?: string;

  @IsEmail()
  @MaxLength(120)
  email: string;

  // Optional: staff without a system account (e.g. machine operators) have no password
  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(72) // bcrypt only uses the first 72 bytes
  password?: string;
}
