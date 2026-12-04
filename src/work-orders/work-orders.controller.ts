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
import { AddWorkOrderPartDto } from './dto/add-work-order-part.dto';
import { CreateWorkOrderDto } from './dto/create-work-order.dto';
import { UpdateWorkOrderPartDto } from './dto/update-work-order-part.dto';
import { UpdateWorkOrderDto } from './dto/update-work-order.dto';
import { WorkOrdersService } from './work-orders.service';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('work-orders')
export class WorkOrdersController {
  constructor(private readonly workOrdersService: WorkOrdersService) {}

  @Post()
  @Roles('Administrator', 'Site Supervisor', 'Heavy Equipment Mechanic')
  create(@Body() dto: CreateWorkOrderDto) {
    return this.workOrdersService.create(dto);
  }

  @Get()
  findAll(
    @Query('status') status?: string,
    @Query('equipmentId') equipmentId?: string,
    @Query('assignedEmployeeId') assignedEmployeeId?: string,
    @Query('priorityId') priorityId?: string,
  ) {
    return this.workOrdersService.findAll({
      status,
      equipmentId: equipmentId ? Number(equipmentId) : undefined,
      assignedEmployeeId: assignedEmployeeId ? Number(assignedEmployeeId) : undefined,
      priorityId: priorityId ? Number(priorityId) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.workOrdersService.findOne(id);
  }

  @Patch(':id')
  @Roles('Administrator', 'Site Supervisor', 'Heavy Equipment Mechanic')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWorkOrderDto,
  ) {
    return this.workOrdersService.update(id, dto);
  }

  @Delete(':id')
  @Roles('Administrator', 'Site Supervisor')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.workOrdersService.remove(id);
  }

  @Get(':id/parts')
  listParts(@Param('id', ParseIntPipe) id: number) {
    return this.workOrdersService.listParts(id);
  }

  @Post(':id/parts')
  @Roles('Administrator', 'Site Supervisor', 'Heavy Equipment Mechanic', 'Warehouse Clerk')
  addPart(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AddWorkOrderPartDto,
  ) {
    return this.workOrdersService.addPart(id, dto);
  }

  @Patch(':id/parts/:itemId')
  @Roles('Administrator', 'Site Supervisor', 'Heavy Equipment Mechanic', 'Warehouse Clerk')
  updatePart(
    @Param('id', ParseIntPipe) id: number,
    @Param('itemId', ParseIntPipe) itemId: number,
    @Body() dto: UpdateWorkOrderPartDto,
  ) {
    return this.workOrdersService.updatePart(id, itemId, dto);
  }

  @Delete(':id/parts/:itemId')
  @Roles('Administrator', 'Site Supervisor', 'Heavy Equipment Mechanic', 'Warehouse Clerk')
  removePart(
    @Param('id', ParseIntPipe) id: number,
    @Param('itemId', ParseIntPipe) itemId: number,
  ) {
    return this.workOrdersService.removePart(id, itemId);
  }
}
