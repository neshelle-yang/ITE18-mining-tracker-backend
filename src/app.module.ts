import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { Employee } from './employees/entities/employee.entity';
import { Role } from './roles/entities/role.entity';
import { EquipmentModule } from './equipment/equipment.module';
import { InventoryItemsModule } from './inventory-items/inventory-items.module';
import { WorkOrdersModule } from './work-orders/work-orders.module';
import { EmployeesModule } from './employees/employees.module';
import { SitesModule } from './sites/sites.module';
import { SuppliersModule } from './suppliers/suppliers.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST'),
        port: Number(config.get<string>('DB_PORT')),
        username: config.get<string>('DB_USERNAME'),
        password: config.get<string>('DB_PASSWORD'),
        database: config.get<string>('DB_DATABASE'),
        entities: [Employee, Role],
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),
    AuthModule,
    EquipmentModule,
    InventoryItemsModule,
    WorkOrdersModule,
    EmployeesModule,
    SitesModule,
    SuppliersModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}