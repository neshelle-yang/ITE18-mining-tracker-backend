import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Employee } from '../employees/entities/employee.entity';
import { Equipment } from '../equipment/entities/equipment.entity';
import { InventoryItem } from '../inventory-items/entities/inventory-item.entity';
import { SiteLocation } from './entities/site-location.entity';
import { SitesController } from './sites.controller';
import { SitesService } from './sites.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([SiteLocation, Employee, Equipment, InventoryItem]),
    AuthModule,
  ],
  controllers: [SitesController],
  providers: [SitesService],
  exports: [SitesService],
})
export class SitesModule {}
