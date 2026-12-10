import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { Employee } from '../employees/entities/employee.entity';
import { Equipment } from '../equipment/entities/equipment.entity';
import { InventoryItem } from '../inventory-items/entities/inventory-item.entity';
import { CreateSiteDto } from './dto/create-site.dto';
import { UpdateSiteDto } from './dto/update-site.dto';
import { SiteLocation } from './entities/site-location.entity';

type SiteChanges = Partial<Pick<SiteLocation, 'locationName' | 'type' | 'supervisorId'>>;

@Injectable()
export class SitesService {
  constructor(
    @InjectRepository(SiteLocation)
    private readonly siteRepository: Repository<SiteLocation>,
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(Equipment)
    private readonly equipmentRepository: Repository<Equipment>,
    @InjectRepository(InventoryItem)
    private readonly itemRepository: Repository<InventoryItem>,
  ) {}

  // Only the supervisor's id and name are exposed (no email / phone)
  private baseQuery() {
    return this.siteRepository
      .createQueryBuilder('site')
      .leftJoin('site.supervisor', 'supervisor')
      .addSelect(['supervisor.employeeId', 'supervisor.firstName', 'supervisor.lastName']);
  }

  findAll(type?: string) {
    const qb = this.baseQuery().orderBy('site.locationId', 'ASC');
    if (type) qb.andWhere('site.type = :type', { type });
    return qb.getMany();
  }

  async findOne(id: number) {
    const site = await this.baseQuery().where('site.locationId = :id', { id }).getOne();
    if (!site) throw new NotFoundException(`Site ${id} not found`);
    return site;
  }

  async create(dto: CreateSiteDto) {
    const locationName = dto.locationName.trim();

    if (await this.siteRepository.findOne({ where: { locationName } })) {
      throw new ConflictException(`A site named "${locationName}" already exists`);
    }
    if (dto.supervisorId != null) await this.assertSupervisor(dto.supervisorId);

    const saved = await this.siteRepository.save(
      this.siteRepository.create({
        locationName,
        type: dto.type,
        supervisorId: dto.supervisorId ?? null,
      }),
    );
    return this.findOne(saved.locationId);
  }

  async update(id: number, dto: UpdateSiteDto) {
    await this.findOne(id);

    const changes: SiteChanges = {};

    if (dto.type !== undefined) changes.type = dto.type;

    if (dto.locationName !== undefined) {
      const locationName = dto.locationName.trim();
      const taken = await this.siteRepository.findOne({
        where: { locationName, locationId: Not(id) },
      });
      if (taken) throw new ConflictException(`A site named "${locationName}" already exists`);
      changes.locationName = locationName;
    }
    if (dto.supervisorId !== undefined) {
      if (dto.supervisorId !== null) await this.assertSupervisor(dto.supervisorId);
      changes.supervisorId = dto.supervisorId;
    }

    if (Object.keys(changes).length > 0) {
      await this.siteRepository.update(id, changes);
    }
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.findOne(id);

    const equipmentCount = await this.equipmentRepository.count({ where: { locationId: id } });
    const itemCount = await this.itemRepository.count({ where: { warehouseId: id } });

    if (equipmentCount > 0 || itemCount > 0) {
      throw new ConflictException(
        `Site ${id} still has ${equipmentCount} equipment and ${itemCount} inventory item(s). Move them first.`,
      );
    }
    await this.siteRepository.delete(id);
  }

  async findEquipment(id: number) {
    await this.findOne(id);
    return this.equipmentRepository.find({
      where: { locationId: id },
      relations: { brand: true, status: true },
      order: { equipmentId: 'ASC' },
    });
  }

  async findInventoryItems(id: number) {
    await this.findOne(id);
    return this.itemRepository.find({
      where: { warehouseId: id },
      order: { itemId: 'ASC' },
    });
  }

  private async assertSupervisor(employeeId: number) {
    const employee = await this.employeeRepository.findOne({ where: { employeeId } });
    if (!employee || !employee.isActive) {
      throw new BadRequestException(`Supervisor ${employeeId} does not exist or is inactive`);
    }
  }
}
