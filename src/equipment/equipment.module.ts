import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { EquipmentBrand } from '../equipment-brands/entities/equipment-brand.entity';
import { EquipmentStatus } from '../equipment-statuses/entities/equipment-status.entity';
import { SiteLocation } from '../sites/entities/site-location.entity';
import { Equipment } from './entities/equipment.entity';
import { EquipmentController } from './equipment.controller';
import { EquipmentService } from './equipment.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Equipment, EquipmentBrand, EquipmentStatus, SiteLocation]),
    AuthModule,
  ],
  controllers: [EquipmentController],
  providers: [EquipmentService],
  exports: [EquipmentService],
})
export class EquipmentModule {}
