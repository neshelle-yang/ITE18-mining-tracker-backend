import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { CreateInventoryItemDto } from './dto/create-inventory-item.dto';
import { UpdateInventoryItemDto } from './dto/update-inventory-item.dto';
import { InventoryItemsService } from './inventory-items.service';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('inventory-items')
export class InventoryItemsController {
  constructor(private readonly inventoryItemsService: InventoryItemsService) {}

  @Post()
  @Roles('Administrator', 'Site Supervisor', 'Warehouse Clerk')
  create(@Body() dto: CreateInventoryItemDto) {
    return this.inventoryItemsService.create(dto);
  }

  @Get()
  findAll(
    @Query('warehouseId') warehouseId?: string,
    @Query('supplierId') supplierId?: string,
    @Query('category') category?: string,
    @Query('lowStock') lowStock?: string,
  ) {
    return this.inventoryItemsService.findAll({
      warehouseId: warehouseId ? Number(warehouseId) : undefined,
      supplierId: supplierId ? Number(supplierId) : undefined,
      category,
      lowStock: lowStock === 'true',
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.inventoryItemsService.findOne(id);
  }

  @Patch(':id')
  @Roles('Administrator', 'Site Supervisor', 'Warehouse Clerk')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInventoryItemDto,
  ) {
    return this.inventoryItemsService.update(id, dto);
  }

  @Patch(':id/adjust-stock')
  @Roles('Administrator', 'Site Supervisor', 'Warehouse Clerk', 'Heavy Equipment Mechanic')
  adjustStock(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AdjustStockDto,
  ) {
    return this.inventoryItemsService.adjustStock(id, dto);
  }

  @Delete(':id')
  @Roles('Administrator')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.inventoryItemsService.remove(id);
  }
}
