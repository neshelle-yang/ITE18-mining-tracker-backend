import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EquipmentBrand } from '../equipment-brands/entities/equipment-brand.entity';
import { EquipmentStatus } from '../equipment-statuses/entities/equipment-status.entity';
import { SiteLocation } from '../sites/entities/site-location.entity';
import { CreateEquipmentDto } from './dto/create-equipment.dto';
import { UpdateEquipmentDto } from './dto/update-equipment.dto';
import { Equipment } from './entities/equipment.entity';

@Injectable()
export class EquipmentService {
  constructor(
    @InjectRepository(Equipment)
    private readonly equipmentRepository: Repository<Equipment>,
    @InjectRepository(EquipmentBrand)
    private readonly brandRepository: Repository<EquipmentBrand>,
    @InjectRepository(EquipmentStatus)
    private readonly statusRepository: Repository<EquipmentStatus>,
    @InjectRepository(SiteLocation)
    private readonly locationRepository: Repository<SiteLocation>,
  ) {}

  private async validateReferences(params: {
    brandId?: number;
    statusId?: number;
    locationId?: number;
  }) {
    if (params.brandId !== undefined) {
      const brand = await this.brandRepository.findOne({
        where: { brandId: params.brandId },
      });
      if (!brand) {
        throw new BadRequestException(`Equipment brand with ID ${params.brandId} not found`);
      }
    }

    if (params.statusId !== undefined) {
      const status = await this.statusRepository.findOne({
        where: { statusId: params.statusId },
      });
      if (!status) {
        throw new BadRequestException(`Equipment status with ID ${params.statusId} not found`);
      }
    }

    if (params.locationId !== undefined) {
      const location = await this.locationRepository.findOne({
        where: { locationId: params.locationId },
      });
      if (!location) {
        throw new BadRequestException(`Site location with ID ${params.locationId} not found`);
      }
    }
  }

  async create(dto: CreateEquipmentDto) {
    await this.validateReferences({
      brandId: dto.brandId,
      statusId: dto.statusId,
      locationId: dto.locationId,
    });

    const existingSerial = await this.equipmentRepository.findOne({
      where: { serialNumber: dto.serialNumber.trim() },
    });
    if (existingSerial) {
      throw new ConflictException(`Serial number "${dto.serialNumber}" already exists`);
    }

    const entity = this.equipmentRepository.create({
      brandId: dto.brandId,
      serialNumber: dto.serialNumber.trim(),
      category: dto.category.trim(),
      statusId: dto.statusId,
      purchaseDate: dto.purchaseDate ?? null,
      locationId: dto.locationId,
    });

    const saved = await this.equipmentRepository.save(entity);
    return this.findOne(saved.equipmentId);
  }

  async findAll(filters?: {
    statusId?: number;
    locationId?: number;
    brandId?: number;
    category?: string;
  }) {
    const qb = this.equipmentRepository
      .createQueryBuilder('equipment')
      .leftJoinAndSelect('equipment.brand', 'brand')
      .leftJoinAndSelect('equipment.status', 'status')
      .leftJoinAndSelect('equipment.location', 'location')
      .orderBy('equipment.equipmentId', 'ASC');

    if (filters?.statusId) {
      qb.andWhere('equipment.statusId = :statusId', { statusId: filters.statusId });
    }
    if (filters?.locationId) {
      qb.andWhere('equipment.locationId = :locationId', { locationId: filters.locationId });
    }
    if (filters?.brandId) {
      qb.andWhere('equipment.brandId = :brandId', { brandId: filters.brandId });
    }
    if (filters?.category) {
      qb.andWhere('LOWER(equipment.category) = LOWER(:category)', {
        category: filters.category.trim(),
      });
    }

    return qb.getMany();
  }

  async findOne(id: number) {
    const item = await this.equipmentRepository.findOne({
      where: { equipmentId: id },
      relations: {
        brand: true,
        status: true,
        location: true,
      },
    });

    if (!item) {
      throw new NotFoundException(`Equipment with ID ${id} not found`);
    }

    return item;
  }

  async update(id: number, dto: UpdateEquipmentDto) {
    const existing = await this.findOne(id);

    await this.validateReferences({
      brandId: dto.brandId,
      statusId: dto.statusId,
      locationId: dto.locationId,
    });

    if (dto.serialNumber !== undefined) {
      const trimmedSerial = dto.serialNumber.trim();
      const duplicate = await this.equipmentRepository.findOne({
        where: { serialNumber: trimmedSerial },
      });
      if (duplicate && duplicate.equipmentId !== id) {
        throw new ConflictException(`Serial number "${trimmedSerial}" already exists`);
      }
      existing.serialNumber = trimmedSerial;
    }

    if (dto.brandId !== undefined) existing.brandId = dto.brandId;
    if (dto.category !== undefined) existing.category = dto.category.trim();
    if (dto.statusId !== undefined) existing.statusId = dto.statusId;
    if (dto.purchaseDate !== undefined) existing.purchaseDate = dto.purchaseDate;
    if (dto.locationId !== undefined) existing.locationId = dto.locationId;

    await this.equipmentRepository.save(existing);
    return this.findOne(id);
  }

  async remove(id: number) {
    const existing = await this.findOne(id);
    try {
      await this.equipmentRepository.remove(existing);
      return { deleted: true, equipmentId: id };
    } catch {
      throw new ConflictException(
        `Cannot delete equipment #${id} because it is referenced by existing records`,
      );
    }
  }
}
