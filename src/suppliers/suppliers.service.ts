import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { InventoryItem } from '../inventory-items/entities/inventory-item.entity';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { Supplier } from './entities/supplier.entity';

type SupplierChanges = Partial<Pick<Supplier, 'supplierName' | 'phone' | 'email' | 'address'>>;

@Injectable()
export class SuppliersService {
  constructor(
    @InjectRepository(Supplier)
    private readonly supplierRepository: Repository<Supplier>,
    @InjectRepository(InventoryItem)
    private readonly itemRepository: Repository<InventoryItem>,
  ) {}

  findAll(search?: string) {
    const qb = this.supplierRepository
      .createQueryBuilder('supplier')
      .orderBy('supplier.supplierId', 'ASC');
    if (search) {
      qb.andWhere('supplier.supplierName ILIKE :s', { s: `%${search.trim()}%` });
    }
    return qb.getMany();
  }

  async findOne(id: number) {
    const supplier = await this.supplierRepository.findOne({ where: { supplierId: id } });
    if (!supplier) throw new NotFoundException(`Supplier ${id} not found`);
    return supplier;
  }

  async create(dto: CreateSupplierDto) {
    const supplierName = dto.supplierName.trim();

    if (await this.supplierRepository.findOne({ where: { supplierName } })) {
      throw new ConflictException(`A supplier named "${supplierName}" already exists`);
    }
    return this.supplierRepository.save(
      this.supplierRepository.create({
        supplierName,
        phone: dto.phone ?? null,
        email: dto.email ?? null,
        address: dto.address ?? null,
      }),
    );
  }

  async update(id: number, dto: UpdateSupplierDto) {
    await this.findOne(id);

    const changes: SupplierChanges = {};

    if (dto.phone !== undefined) changes.phone = dto.phone;
    if (dto.email !== undefined) changes.email = dto.email;
    if (dto.address !== undefined) changes.address = dto.address;

    if (dto.supplierName !== undefined) {
      const supplierName = dto.supplierName.trim();
      const taken = await this.supplierRepository.findOne({
        where: { supplierName, supplierId: Not(id) },
      });
      if (taken) throw new ConflictException(`A supplier named "${supplierName}" already exists`);
      changes.supplierName = supplierName;
    }

    if (Object.keys(changes).length > 0) {
      await this.supplierRepository.update(id, changes);
    }
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);

    const itemCount = await this.itemRepository.count({ where: { supplierId: id } });
    if (itemCount > 0) {
      throw new ConflictException(
        `Supplier ${id} is still the supplier of ${itemCount} inventory item(s)`,
      );
    }
    await this.supplierRepository.delete(id);
  }

  async findInventoryItems(id: number) {
    await this.findOne(id);
    return this.itemRepository.find({
      where: { supplierId: id },
      relations: { warehouse: true },
      order: { itemId: 'ASC' },
    });
  }
}
