import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Employee } from '../employees/entities/employee.entity';
import { Equipment } from '../equipment/entities/equipment.entity';
import { InventoryItem } from '../inventory-items/entities/inventory-item.entity';
import { Priority } from '../priorities/entities/priority.entity';
import { AddWorkOrderPartDto } from './dto/add-work-order-part.dto';
import { CreateWorkOrderDto } from './dto/create-work-order.dto';
import { UpdateWorkOrderPartDto } from './dto/update-work-order-part.dto';
import { UpdateWorkOrderDto } from './dto/update-work-order.dto';
import { MaintenanceWorkOrder } from './entities/maintenance-work-order.entity';
import { WorkOrderPart } from './entities/work-order-part.entity';

const ALLOWED_STATUSES = new Set([
  'Open',
  'In Progress',
  'On Hold',
  'Completed',
  'Cancelled',
]);

@Injectable()
export class WorkOrdersService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(MaintenanceWorkOrder)
    private readonly workOrderRepository: Repository<MaintenanceWorkOrder>,
    @InjectRepository(WorkOrderPart)
    private readonly workOrderPartRepository: Repository<WorkOrderPart>,
    @InjectRepository(Equipment)
    private readonly equipmentRepository: Repository<Equipment>,
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(Priority)
    private readonly priorityRepository: Repository<Priority>,
    @InjectRepository(InventoryItem)
    private readonly inventoryRepository: Repository<InventoryItem>,
  ) {}

  private validateStatus(status?: string) {
    if (status !== undefined && !ALLOWED_STATUSES.has(status)) {
      throw new BadRequestException(
        `Invalid work order status "${status}". Allowed values: ${Array.from(ALLOWED_STATUSES).join(', ')}`,
      );
    }
  }

  private async validateReferences(params: {
    equipmentId?: number;
    assignedEmployeeId?: number | null;
    priorityId?: number;
  }) {
    if (params.equipmentId !== undefined) {
      const equipment = await this.equipmentRepository.findOne({
        where: { equipmentId: params.equipmentId },
      });
      if (!equipment) {
        throw new BadRequestException(`Equipment with ID ${params.equipmentId} not found`);
      }
    }

    if (params.assignedEmployeeId !== undefined && params.assignedEmployeeId !== null) {
      const employee = await this.employeeRepository.findOne({
        where: { employeeId: params.assignedEmployeeId },
      });
      if (!employee) {
        throw new BadRequestException(
          `Assigned employee with ID ${params.assignedEmployeeId} not found`,
        );
      }
    }

    if (params.priorityId !== undefined) {
      const priority = await this.priorityRepository.findOne({
        where: { priorityId: params.priorityId },
      });
      if (!priority) {
        throw new BadRequestException(`Priority with ID ${params.priorityId} not found`);
      }
    }
  }

  async create(dto: CreateWorkOrderDto) {
    const status = dto.status ?? 'Open';
    this.validateStatus(status);

    await this.validateReferences({
      equipmentId: dto.equipmentId,
      assignedEmployeeId: dto.assignedEmployeeId ?? null,
      priorityId: dto.priorityId,
    });

    const entity = this.workOrderRepository.create({
      equipmentId: dto.equipmentId,
      assignedEmployeeId: dto.assignedEmployeeId ?? null,
      issueDescription: dto.issueDescription.trim(),
      priorityId: dto.priorityId,
      status,
      resolvedAt: status === 'Completed' ? new Date() : null,
    });

    const saved = await this.workOrderRepository.save(entity);
    return this.findOne(saved.workOrderId);
  }

  async findAll(filters?: {
    status?: string;
    equipmentId?: number;
    assignedEmployeeId?: number;
    priorityId?: number;
  }) {
    if (filters?.status) {
      this.validateStatus(filters.status);
    }

    const qb = this.workOrderRepository
      .createQueryBuilder('wo')
      .leftJoinAndSelect('wo.equipment', 'equipment')
      .leftJoinAndSelect('equipment.brand', 'brand')
      .leftJoinAndSelect('equipment.status', 'equipmentStatus')
      .leftJoinAndSelect('equipment.location', 'location')
      .leftJoinAndSelect('wo.assignedEmployee', 'assignedEmployee')
      .leftJoinAndSelect('wo.priority', 'priority')
      .leftJoinAndSelect('wo.parts', 'parts')
      .leftJoinAndSelect('parts.item', 'item')
      .orderBy('wo.workOrderId', 'ASC');

    if (filters?.status) {
      qb.andWhere('wo.status = :status', { status: filters.status });
    }
    if (filters?.equipmentId) {
      qb.andWhere('wo.equipmentId = :equipmentId', { equipmentId: filters.equipmentId });
    }
    if (filters?.assignedEmployeeId) {
      qb.andWhere('wo.assignedEmployeeId = :assignedEmployeeId', {
        assignedEmployeeId: filters.assignedEmployeeId,
      });
    }
    if (filters?.priorityId) {
      qb.andWhere('wo.priorityId = :priorityId', { priorityId: filters.priorityId });
    }

    return qb.getMany();
  }

  async findOne(id: number) {
    const workOrder = await this.workOrderRepository.findOne({
      where: { workOrderId: id },
      relations: {
        equipment: {
          brand: true,
          status: true,
          location: true,
        },
        assignedEmployee: true,
        priority: true,
        parts: {
          item: true,
        },
      },
    });

    if (!workOrder) {
      throw new NotFoundException(`Work order with ID ${id} not found`);
    }

    return workOrder;
  }

  async update(id: number, dto: UpdateWorkOrderDto) {
    const existing = await this.findOne(id);

    if (dto.status !== undefined) {
      this.validateStatus(dto.status);
    }

    await this.validateReferences({
      equipmentId: dto.equipmentId,
      assignedEmployeeId: dto.assignedEmployeeId,
      priorityId: dto.priorityId,
    });

    if (dto.equipmentId !== undefined) existing.equipmentId = dto.equipmentId;
    if (dto.assignedEmployeeId !== undefined) existing.assignedEmployeeId = dto.assignedEmployeeId;
    if (dto.issueDescription !== undefined) {
      existing.issueDescription = dto.issueDescription.trim();
    }
    if (dto.priorityId !== undefined) existing.priorityId = dto.priorityId;

    const nextStatus = dto.status ?? existing.status;
    existing.status = nextStatus;

    if (dto.resolvedAt !== undefined) {
      const parsedResolved = dto.resolvedAt === null ? null : new Date(dto.resolvedAt);
      if (parsedResolved && Number.isNaN(parsedResolved.getTime())) {
        throw new BadRequestException('Invalid resolvedAt date');
      }
      if (parsedResolved && parsedResolved < new Date(existing.createdAt)) {
        throw new BadRequestException('resolvedAt cannot be earlier than createdAt');
      }
      existing.resolvedAt = parsedResolved;
    } else if (dto.status === 'Completed' && !existing.resolvedAt) {
      const now = new Date();
      existing.resolvedAt =
        now >= new Date(existing.createdAt) ? now : new Date(existing.createdAt);
    } else if (
      dto.status !== undefined &&
      dto.status !== 'Completed' &&
      existing.resolvedAt !== null
    ) {
      existing.resolvedAt = null;
    }

    await this.workOrderRepository.save(existing);
    return this.findOne(id);
  }

  async remove(id: number) {
    return this.dataSource.transaction(async (manager) => {
      const woRepo = manager.getRepository(MaintenanceWorkOrder);
      const partRepo = manager.getRepository(WorkOrderPart);
      const invRepo = manager.getRepository(InventoryItem);

      const existing = await woRepo.findOne({
        where: { workOrderId: id },
        relations: { parts: true },
      });

      if (!existing) {
        throw new NotFoundException(`Work order with ID ${id} not found`);
      }

      // Restore inventory stock for any parts logged on this work order before deleting
      for (const part of existing.parts ?? []) {
        const item = await invRepo.findOne({ where: { itemId: part.itemId } });
        if (item) {
          item.quantityInStock += part.quantityUsed;
          await invRepo.save(item);
        }
        await partRepo.remove(part);
      }

      try {
        await woRepo.remove(existing);
        return { deleted: true, workOrderId: id };
      } catch {
        throw new ConflictException(
          `Cannot delete work order #${id} because it is referenced by existing records`,
        );
      }
    });
  }

  async listParts(workOrderId: number) {
    await this.findOne(workOrderId);
    return this.workOrderPartRepository.find({
      where: { workOrderId },
      relations: { item: true },
    });
  }

  async addPart(workOrderId: number, dto: AddWorkOrderPartDto) {
    if (!Number.isInteger(dto.quantityUsed) || dto.quantityUsed <= 0) {
      throw new BadRequestException('quantityUsed must be a positive integer');
    }

    return this.dataSource.transaction(async (manager) => {
      const woRepo = manager.getRepository(MaintenanceWorkOrder);
      const partRepo = manager.getRepository(WorkOrderPart);
      const invRepo = manager.getRepository(InventoryItem);

      const workOrder = await woRepo.findOne({ where: { workOrderId } });
      if (!workOrder) {
        throw new NotFoundException(`Work order with ID ${workOrderId} not found`);
      }

      const item = await invRepo.findOne({ where: { itemId: dto.itemId } });
      if (!item) {
        throw new BadRequestException(`Inventory item with ID ${dto.itemId} not found`);
      }

      if (item.quantityInStock < dto.quantityUsed) {
        throw new BadRequestException(
          `Insufficient stock for item #${dto.itemId} ("${item.itemName}"): available ${item.quantityInStock}, requested ${dto.quantityUsed}`,
        );
      }

      item.quantityInStock -= dto.quantityUsed;
      await invRepo.save(item);

      const existingPart = await partRepo.findOne({
        where: { workOrderId, itemId: dto.itemId },
      });

      if (existingPart) {
        existingPart.quantityUsed += dto.quantityUsed;
        await partRepo.save(existingPart);
      } else {
        const newPart = partRepo.create({
          workOrderId,
          itemId: dto.itemId,
          quantityUsed: dto.quantityUsed,
        });
        await partRepo.save(newPart);
      }

      return partRepo.findOne({
        where: { workOrderId, itemId: dto.itemId },
        relations: { item: true },
      });
    });
  }

  async updatePart(workOrderId: number, itemId: number, dto: UpdateWorkOrderPartDto) {
    if (!Number.isInteger(dto.quantityUsed) || dto.quantityUsed <= 0) {
      throw new BadRequestException('quantityUsed must be a positive integer');
    }

    return this.dataSource.transaction(async (manager) => {
      const partRepo = manager.getRepository(WorkOrderPart);
      const invRepo = manager.getRepository(InventoryItem);

      const part = await partRepo.findOne({
        where: { workOrderId, itemId },
        relations: { item: true },
      });
      if (!part) {
        throw new NotFoundException(
          `Part for inventory item #${itemId} not found on work order #${workOrderId}`,
        );
      }

      const item = await invRepo.findOne({ where: { itemId } });
      if (!item) {
        throw new NotFoundException(`Inventory item #${itemId} not found`);
      }

      const diff = dto.quantityUsed - part.quantityUsed;
      if (diff > 0 && item.quantityInStock < diff) {
        throw new BadRequestException(
          `Insufficient stock for item #${itemId}: available ${item.quantityInStock}, additional needed ${diff}`,
        );
      }

      item.quantityInStock -= diff;
      await invRepo.save(item);

      part.quantityUsed = dto.quantityUsed;
      await partRepo.save(part);

      return partRepo.findOne({
        where: { workOrderId, itemId },
        relations: { item: true },
      });
    });
  }

  async removePart(workOrderId: number, itemId: number) {
    return this.dataSource.transaction(async (manager) => {
      const partRepo = manager.getRepository(WorkOrderPart);
      const invRepo = manager.getRepository(InventoryItem);

      const part = await partRepo.findOne({ where: { workOrderId, itemId } });
      if (!part) {
        throw new NotFoundException(
          `Part for inventory item #${itemId} not found on work order #${workOrderId}`,
        );
      }

      const item = await invRepo.findOne({ where: { itemId } });
      if (item) {
        item.quantityInStock += part.quantityUsed;
        await invRepo.save(item);
      }

      await partRepo.remove(part);
      return { deleted: true, workOrderId, itemId, restoredQuantity: part.quantityUsed };
    });
  }
}
