import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Employee } from '../employees/entities/employee.entity';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './strategies/jwt.strategy';
import { Role } from '../roles/entities/role.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Employee)
    private readonly employeeRepository: Repository<Employee>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async validateEmployee(email: string, plainPassword: string): Promise<Employee> {
    const normalizedEmail = email.trim().toLowerCase();

    const employee = await this.employeeRepository
      .createQueryBuilder('employee')
      .leftJoinAndSelect('employee.role', 'role')
      .addSelect('employee.passwordHash')
      .where('LOWER(employee.email) = :email', { email: normalizedEmail })
      .getOne();

    if (!employee || !employee.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!employee.isActive) {
      throw new UnauthorizedException('Employee account is inactive');
    }

    const isPasswordValid = await bcrypt.compare(plainPassword, employee.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return employee;
  }

  private async issueTokens(employee: Employee) {
    const roleName = employee.role?.roleType ?? 'USER';
    const payload: JwtPayload = {
      sub: employee.employeeId,
      email: employee.email,
      role: roleName,
    };

    const accessSecret = this.configService.get<string>('JWT_ACCESS_SECRET');
    const accessExpiresIn = (this.configService.get<string>('JWT_ACCESS_EXPIRES_IN') || '900s') as any;
    const refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET') || accessSecret;
    const refreshExpiresIn = (this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d') as any;

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: accessSecret,
        expiresIn: accessExpiresIn,
      }),
      this.jwtService.signAsync(payload, {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
      user: {
        employeeId: employee.employeeId,
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        roleId: employee.roleId,
        role: roleName,
        isActive: employee.isActive,
      },
    };
  }

  async login(loginDto: LoginDto) {
    const employee = await this.validateEmployee(loginDto.email, loginDto.password);
    return this.issueTokens(employee);
  }

  async refresh(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    const refreshSecret =
      this.configService.get<string>('JWT_REFRESH_SECRET') ||
      this.configService.get<string>('JWT_ACCESS_SECRET');

    let decoded: JwtPayload;
    try {
      decoded = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: refreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const employee = await this.employeeRepository.findOne({
      where: { employeeId: decoded.sub },
      relations: { role: true },
    });

    if (!employee || !employee.isActive) {
      throw new UnauthorizedException('Employee account is inactive or not found');
    }

    return this.issueTokens(employee);
  }

  async getProfile(employeeId: number) {
    const employee = await this.employeeRepository.findOne({
      where: { employeeId },
      relations: { role: true },
    });

    if (!employee) {
      throw new UnauthorizedException('Employee not found');
    }

    return {
      employeeId: employee.employeeId,
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email,
      roleId: employee.roleId,
      role: employee.role?.roleType ?? 'USER',
      isActive: employee.isActive,
    };
  }
}
