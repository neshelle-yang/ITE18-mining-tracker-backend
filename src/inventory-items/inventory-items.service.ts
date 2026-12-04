import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SiteLocation } from '../sites/entities/site-location.entity';
import { Supplier } from '../suppliers/entities/supplier.entity';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { CreateInventoryItemDto } from './dto/create-inventory-item.dto';
import { UpdateInventoryItemDto } from './dto/update-inventory-item.dto';
import { InventoryItem } from './entities/inventory-item.entity';

@Injectable()
export class InventoryItemsService {
  constructor(
    @InjectRepository(InventoryItem)
    private readonly inventoryRepository: Repository<InventoryItem>,
    @InjectRepository(Supplier)
    private readonly supplierRepository: Repository<Supplier>,
    @InjectRepository(SiteLocation)
    private readonly locationRepository: Repository<SiteLocation>,
  ) {}

  private async validateReferences(params: {
    supplierId?: number;
    warehouseId?: number;
  }) {
    if (params.supplierId !== undefined) {
      const supplier = await this.supplierRepository.findOne({
        where: { supplierId: params.supplierId },
      });
      if (!supplier) {
        throw new BadRequestException(`Supplier with ID ${params.supplierId} not found`);
      }
    }

    if (params.warehouseId !== undefined) {
      const warehouse = await this.locationRepository.findOne({
        where: { locationId: params.warehouseId },
      });
      if (!warehouse) {
        throw new BadRequestException(`Warehouse location with ID ${params.warehouseId} not found`);
      }
    }
  }

  private validateNonNegativeValues(values: {
    quantityInStock?: number;
    reorderLevel?: number;
    unitCost?: number;
  }) {
    if (values.quantityInStock !== undefined && values.quantityInStock < 0) {
      throw new BadRequestException('quantityInStock cannot be negative');
    }
    if (values.reorderLevel !== undefined && values.reorderLevel < 0) {
      throw new BadRequestException('reorderLevel cannot be negative');
    }
    if (values.unitCost !== undefined && values.unitCost < 0) {
      throw new BadRequestException('unitCost cannot be negative');
    }
  }

  async create(dto: CreateInventoryItemDto) {
    this.validateNonNegativeValues({
      quantityInStock: dto.quantityInStock ?? 0,
      reorderLevel: dto.reorderLevel ?? 0,
      unitCost: dto.unitCost,
    });

    await this.validateReferences({
      supplierId: dto.supplierId,
      warehouseId: dto.warehouseId,
    });

    const normalizedSku = dto.stockKeepingUnit.trim();
    const existingSku = await this.inventoryRepository.findOne({
      where: { stockKeepingUnit: normalizedSku },
    });
    if (existingSku) {
      throw new ConflictException(`SKU "${normalizedSku}" already exists`);
    }

    const item = this.inventoryRepository.create({
      itemName: dto.itemName.trim(),
      stockKeepingUnit: normalizedSku,
      category: dto.category.trim(),
      quantityInStock: dto.quantityInStock ?? 0,
      reorderLevel: dto.reorderLevel ?? 0,
      unitCost: dto.unitCost,
      supplierId: dto.supplierId,
      warehouseId: dto.warehouseId,
    });

    const saved = await this.inventoryRepository.save(item);
    return this.findOne(saved.itemId);
  }

  async findAll(filters?: {
    warehouseId?: number;
    supplierId?: number;
    category?: string;
    lowStock?: boolean;
  }) {
    const qb = this.inventoryRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.supplier', 'supplier')
      .leftJoinAndSelect('item.warehouse', 'warehouse')
      .orderBy('item.itemId', 'ASC');

    if (filters?.warehouseId) {
      qb.andWhere('item.warehouseId = :warehouseId', { warehouseId: filters.warehouseId });
    }
    if (filters?.supplierId) {
      qb.andWhere('item.supplierId = :supplierId', { supplierId: filters.supplierId });
    }
    if (filters?.category) {
      qb.andWhere('LOWER(item.category) = LOWER(:category)', {
        category: filters.category.trim(),
      });
    }
    if (filters?.lowStock) {
      qb.andWhere('item.quantityInStock <= item.reorderLevel');
    }

    return qb.getMany();
  }

  async findOne(id: number) {
    const item = await this.inventoryRepository.findOne({
      where: { itemId: id },
      relations: {
        supplier: true,
        warehouse: true,
      },
    });

    if (!item) {
      throw new NotFoundException(`Inventory item with ID ${id} not found`);
    }

    return item;
  }

  async update(id: number, dto: UpdateInventoryItemDto) {
    const existing = await this.findOne(id);

    this.validateNonNegativeValues({
      quantityInStock: dto.quantityInStock,
      reorderLevel: dto.reorderLevel,
      unitCost: dto.unitCost,
    });

    await this.validateReferences({
      supplierId: dto.supplierId,
      warehouseId: dto.warehouseId,
    });

    if (dto.stockKeepingUnit !== undefined) {
      const normalizedSku = dto.stockKeepingUnit.trim();
      const duplicate = await this.inventoryRepository.findOne({
        where: { stockKeepingUnit: normalizedSku },
      });
      if (duplicate && duplicate.itemId !== id) {
        throw new ConflictException(`SKU "${normalizedSku}" already exists`);
      }
      existing.stockKeepingUnit = normalizedSku;
    }

    if (dto.itemName !== undefined) existing.itemName = dto.itemName.trim();
    if (dto.category !== undefined) existing.category = dto.category.trim();
    if (dto.quantityInStock !== undefined) existing.quantityInStock = dto.quantityInStock;
    if (dto.reorderLevel !== undefined) existing.reorderLevel = dto.reorderLevel;
    if (dto.unitCost !== undefined) existing.unitCost = dto.unitCost;
    if (dto.supplierId !== undefined) existing.supplierId = dto.supplierId;
    if (dto.warehouseId !== undefined) existing.warehouseId = dto.warehouseId;

    await this.inventoryRepository.save(existing);
    return this.findOne(id);
  }

  async adjustStock(id: number, dto: AdjustStockDto) {
    if (!Number.isInteger(dto.delta) || dto.delta === 0) {
      throw new BadRequestException('delta must be a non-zero integer');
    }

    const existing = await this.findOne(id);
    const nextQty = existing.quantityInStock + dto.delta;

    if (nextQty < 0) {
      throw new BadRequestException(
        `Insufficient stock for item #${id}: current stock is ${existing.quantityInStock}, adjustment ${dto.delta} would result in ${nextQty}`,
      );
    }

    existing.quantityInStock = nextQty;
    await this.inventoryRepository.save(existing);
    return this.findOne(id);
  }

  async remove(id: number) {
    const existing = await this.findOne(id);
    try {
      await this.inventoryRepository.remove(existing);
      return { deleted: true, itemId: id };
    } catch {
      throw new ConflictException(
        `Cannot delete inventory item #${id} because it is referenced by existing records`,
      );
    }
  }
}
