import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Employee } from '../employees/entities/employee.entity';
import { Equipment } from '../equipment/entities/equipment.entity';
import { InventoryItem } from '../inventory-items/entities/inventory-item.entity';
import { Priority } from '../priorities/entities/priority.entity';
import { MaintenanceWorkOrder } from './entities/maintenance-work-order.entity';
import { WorkOrderPart } from './entities/work-order-part.entity';
import { WorkOrdersController } from './work-orders.controller';
import { WorkOrdersService } from './work-orders.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MaintenanceWorkOrder,
      WorkOrderPart,
      Equipment,
      Employee,
      Priority,
      InventoryItem,
    ]),
    AuthModule,
  ],
  controllers: [WorkOrdersController],
  providers: [WorkOrdersService],
  exports: [WorkOrdersService],
})
export class WorkOrdersModule {}
