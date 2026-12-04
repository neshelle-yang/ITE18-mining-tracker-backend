import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { SiteLocation } from '../sites/entities/site-location.entity';
import { Supplier } from '../suppliers/entities/supplier.entity';
import { InventoryItem } from './entities/inventory-item.entity';
import { InventoryItemsController } from './inventory-items.controller';
import { InventoryItemsService } from './inventory-items.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([InventoryItem, Supplier, SiteLocation]),
    AuthModule,
  ],
  controllers: [InventoryItemsController],
  providers: [InventoryItemsService],
  exports: [InventoryItemsService],
})
export class InventoryItemsModule {}
