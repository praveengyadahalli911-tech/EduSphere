import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, In } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from '../../database/entities';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { QueryUsersDto } from './dto/query-users.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    const existing = await this.userRepository.findOne({
      where: [
        { email: dto.email, tenantId: dto.tenantId },
        { username: dto.username },
      ],
    });

    if (existing) {
      throw new ConflictException('User with this email or username already exists');
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(dto.password, salt);

    const user = this.userRepository.create({
      ...dto,
      password: hashedPassword,
    });

    const saved = await this.userRepository.save(user);
    const { password: _, refreshToken: __, ...result } = saved;
    return result as User;
  }

  async findAll(tenantId: string, query: QueryUsersDto) {
    const {
      page = 1,
      limit = 20,
      role,
      search,
      isActive,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = query;

    const qb = this.userRepository
      .createQueryBuilder('user')
      .where('user.tenantId = :tenantId', { tenantId })
      .select([
        'user.id',
        'user.username',
        'user.email',
        'user.firstName',
        'user.lastName',
        'user.role',
        'user.avatarUrl',
        'user.isActive',
        'user.isEmailVerified',
        'user.lastLoginAt',
        'user.createdAt',
      ]);

    if (role) {
      qb.andWhere('user.role = :role', { role });
    }

    if (search) {
      qb.andWhere(
        '(user.firstName ILIKE :search OR user.lastName ILIKE :search OR user.email ILIKE :search OR user.username ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (isActive !== undefined) {
      qb.andWhere('user.isActive = :isActive', { isActive });
    }

    qb.orderBy(`user.${sortBy}`, sortOrder as 'ASC' | 'DESC');
    qb.skip((page - 1) * limit).take(limit);

    const [users, total] = await qb.getManyAndCount();

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      select: [
        'id', 'username', 'email', 'firstName', 'lastName', 'role',
        'avatarUrl', 'bio', 'phone', 'profile', 'preferences',
        'isActive', 'isEmailVerified', 'lastLoginAt', 'loginCount',
        'tenantId', 'createdAt', 'updatedAt',
      ],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const user = await this.findById(id);

    if (dto.password) {
      const salt = await bcrypt.genSalt(12);
      dto.password = await bcrypt.hash(dto.password, salt);
    }

    Object.assign(user, dto);
    const saved = await this.userRepository.save(user);
    const { password: _, refreshToken: __, ...result } = saved;
    return result as User;
  }

  async remove(id: string): Promise<void> {
    const user = await this.findById(id);
    await this.userRepository.remove(user);
  }

  async deactivate(id: string): Promise<User> {
    return this.update(id, { isActive: false } as UpdateUserDto);
  }

  async activate(id: string): Promise<User> {
    return this.update(id, { isActive: true } as UpdateUserDto);
  }

  async bulkCreate(tenantId: string, users: CreateUserDto[]): Promise<{ created: number; errors: string[] }> {
    const errors: string[] = [];
    let created = 0;

    for (const userData of users) {
      try {
        userData.tenantId = tenantId;
        await this.create(userData);
        created++;
      } catch (error) {
        errors.push(`Failed to create user ${userData.email}: ${error.message}`);
      }
    }

    return { created, errors };
  }

  async getStats(tenantId: string) {
    const totalUsers = await this.userRepository.count({ where: { tenantId } });
    const activeUsers = await this.userRepository.count({ where: { tenantId, isActive: true } });
    const students = await this.userRepository.count({ where: { tenantId, role: UserRole.STUDENT } });
    const instructors = await this.userRepository.count({ where: { tenantId, role: UserRole.INSTRUCTOR } });
    const admins = await this.userRepository.count({ where: { tenantId, role: UserRole.ADMIN } });

    // Recent logins (last 7 days)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const recentLogins = await this.userRepository
      .createQueryBuilder('user')
      .where('user.tenantId = :tenantId', { tenantId })
      .andWhere('user.lastLoginAt > :date', { date: sevenDaysAgo })
      .getCount();

    return {
      totalUsers,
      activeUsers,
      inactiveUsers: totalUsers - activeUsers,
      byRole: { students, instructors, admins },
      recentLogins,
    };
  }
}
