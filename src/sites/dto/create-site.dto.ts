import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export const SITE_TYPES = ['Mining Pit', 'Surface Depot', 'Workshop', 'Warehouse'];

export class CreateSiteDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  locationName: string;

  @IsIn(SITE_TYPES)
  type: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  supervisorId?: number | null;
}
