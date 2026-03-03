import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant, User, Course } from '../../database/entities';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Tenant)
    private tenantsRepo: Repository<Tenant>,
    @InjectRepository(User)
    private usersRepo: Repository<User>,
    @InjectRepository(Course)
    private coursesRepo: Repository<Course>,
  ) {}

  async create(data: Partial<Tenant>): Promise<Tenant> {
    const existing = await this.tenantsRepo.findOne({
      where: { subdomain: data.subdomain },
    });
    if (existing) {
      throw new ConflictException('Tenant with this subdomain already exists');
    }

    const tenant = this.tenantsRepo.create(data);
    return this.tenantsRepo.save(tenant);
  }

  async findAll(query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    plan?: string;
  }): Promise<{ data: Tenant[]; total: number; page: number; limit: number }> {
    const page = query.page || 1;
    const limit = query.limit || 20;

    const qb = this.tenantsRepo.createQueryBuilder('tenant');

    if (query.search) {
      qb.andWhere(
        '(tenant.name ILIKE :search OR tenant.subdomain ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    if (query.status) {
      qb.andWhere('tenant.status = :status', { status: query.status });
    }

    if (query.plan) {
      qb.andWhere('tenant.subscriptionPlan = :plan', { plan: query.plan });
    }

    qb.orderBy('tenant.createdAt', 'DESC');
    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();
    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Tenant> {
    const tenant = await this.tenantsRepo.findOne({ where: { id } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async findBySubdomain(subdomain: string): Promise<Tenant> {
    const tenant = await this.tenantsRepo.findOne({ where: { subdomain } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async update(id: string, data: Partial<Tenant>): Promise<Tenant> {
    const tenant = await this.findOne(id);

    if (data.subdomain && data.subdomain !== tenant.subdomain) {
      const existing = await this.tenantsRepo.findOne({
        where: { subdomain: data.subdomain },
      });
      if (existing) throw new ConflictException('Subdomain already taken');
    }

    Object.assign(tenant, data);
    return this.tenantsRepo.save(tenant);
  }

  async updateBranding(
    id: string,
    brandingConfig: Record<string, any>,
  ): Promise<Tenant> {
    const tenant = await this.findOne(id);
    tenant.brandingConfig = { ...tenant.brandingConfig, ...brandingConfig };
    return this.tenantsRepo.save(tenant);
  }

  async updateFeatureFlags(
    id: string,
    featureFlags: Record<string, boolean>,
  ): Promise<Tenant> {
    const tenant = await this.findOne(id);
    tenant.featureFlags = { ...tenant.featureFlags, ...featureFlags };
    return this.tenantsRepo.save(tenant);
  }

  async updateSubscription(
    id: string,
    plan: string,
    limits: { maxUsers?: number; maxCourses?: number; maxStorageBytes?: number },
  ): Promise<Tenant> {
    const tenant = await this.findOne(id);
    tenant.subscriptionPlan = plan;
    if (limits.maxUsers !== undefined) tenant.maxUsers = limits.maxUsers;
    if (limits.maxCourses !== undefined) tenant.maxCourses = limits.maxCourses;
    if (limits.maxStorageBytes !== undefined) tenant.maxStorageBytes = limits.maxStorageBytes;
    return this.tenantsRepo.save(tenant);
  }

  async getTenantStats(id: string): Promise<{
    totalUsers: number;
    totalCourses: number;
    activeCourses: number;
    limits: { maxUsers: number; maxCourses: number; maxStorageBytes: number };
  }> {
    const tenant = await this.findOne(id);

    const totalUsers = await this.usersRepo.count({
      where: { tenantId: id },
    });

    const totalCourses = await this.coursesRepo.count({
      where: { tenantId: id },
    });

    const activeCourses = await this.coursesRepo.count({
      where: { tenantId: id, status: 'published' as any },
    });

    return {
      totalUsers,
      totalCourses,
      activeCourses,
      limits: {
        maxUsers: tenant.maxUsers,
        maxCourses: tenant.maxCourses,
        maxStorageBytes: tenant.maxStorageBytes,
      },
    };
  }

  async deactivate(id: string): Promise<Tenant> {
    const tenant = await this.findOne(id);
    tenant.status = 'suspended';
    return this.tenantsRepo.save(tenant);
  }

  async activate(id: string): Promise<Tenant> {
    const tenant = await this.findOne(id);
    tenant.status = 'active';
    return this.tenantsRepo.save(tenant);
  }

  async remove(id: string): Promise<void> {
    const tenant = await this.findOne(id);
    await this.tenantsRepo.softRemove(tenant);
  }
}
