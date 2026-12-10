import { PartialType } from '@nestjs/swagger';
import { CreateSiteDto } from './create-site.dto';

// send "supervisorId": null to remove the supervisor from a site
export class UpdateSiteDto extends PartialType(CreateSiteDto) {}
