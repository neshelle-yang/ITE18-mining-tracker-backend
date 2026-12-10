import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Not, Repository } from 'typeorm';
import { Role } from '../roles/entities/role.entity';
import { CreateEmployeeDto } from './dto/create-employee.dto';
import { QueryEmployeesDto } from './dto/query-employees.dto';
import { UpdateEmployeeDto } from './dto/update-employee.dto';
import { Employee } from './entities/employee.entity';

const SALT_ROUNDS = 10;

type EmployeeChanges = Partial<
  Pick<
    Employee,
    'firstName' | 'lastName' | 'roleId' | 'contactNumber' | 'email' | 'passwordHash' | 'isActive'
  >
>;

@Injectable()
export class EmployeesService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
  ) {}

  async findAll(query: QueryEmployeesDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 10;

    const qb = this.employeeRepository
      .createQueryBuilder('employee')
      .leftJoinAndSelect('employee.role', 'role')
      .orderBy('employee.employeeId', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    if (query.roleId) {
      qb.andWhere('employee.roleId = :roleId', { roleId: query.roleId });
    }
    if (query.search) {
      qb.andWhere(
        `(employee.firstName ILIKE :s OR employee.lastName ILIKE :s
          OR CONCAT(employee.firstName, ' ', employee.lastName) ILIKE :s)`,
        { s: `%${query.search.trim()}%` },
      );
    }

    // passwordHash has select:false on the entity, so it is never returned
    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: number) {
    const employee = await this.employeeRepository.findOne({
      where: { employeeId: id },
      relations: { role: true },
    });
    if (!employee) {
      throw new NotFoundException(`Employee ${id} not found`);
    }
    return employee;
  }

  async create(dto: CreateEmployeeDto) {
    const email = dto.email.trim().toLowerCase();

    if (await this.employeeRepository.findOne({ where: { email } })) {
      throw new ConflictException(`Email ${email} is already in use`);
    }
    await this.assertRoleExists(dto.roleId);

    const passwordHash = dto.password ? await bcrypt.hash(dto.password, SALT_ROUNDS) : null;

    const saved = await this.employeeRepository.save(
      this.employeeRepository.create({
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        roleId: dto.roleId,
        contactNumber: dto.contactNumber ?? null,
        email,
        passwordHash,
        isActive: true,
      }),
    );

    return this.findOne(saved.employeeId); // reload without the hash, with the role
  }

  async update(id: number, dto: UpdateEmployeeDto) {
    await this.findOne(id); // 404 if missing

    const changes: EmployeeChanges = {};

    if (dto.firstName !== undefined) changes.firstName = dto.firstName.trim();
    if (dto.lastName !== undefined) changes.lastName = dto.lastName.trim();
    if (dto.contactNumber !== undefined) changes.contactNumber = dto.contactNumber;
    if (dto.isActive !== undefined) changes.isActive = dto.isActive;

    if (dto.email !== undefined) {
      const email = dto.email.trim().toLowerCase();
      const taken = await this.employeeRepository.findOne({
        where: { email, employeeId: Not(id) },
      });
      if (taken) throw new ConflictException(`Email ${email} is already in use`);
      changes.email = email;
    }
    if (dto.roleId !== undefined) {
      await this.assertRoleExists(dto.roleId);
      changes.roleId = dto.roleId;
    }
    if (dto.password !== undefined) {
      changes.passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
    }

    if (Object.keys(changes).length > 0) {
      await this.employeeRepository.update(id, changes);
    }
    return this.findOne(id);
  }

  // Deactivate instead of delete, so work orders and site history are kept
  async remove(id: number): Promise<void> {
    await this.findOne(id);
    await this.employeeRepository.update(id, { isActive: false });
  }

  private async assertRoleExists(roleId: number) {
    const role = await this.roleRepository.findOne({ where: { roleId } });
    if (!role) {
      throw new BadRequestException(`Role ${roleId} does not exist`);
    }
  }
}
