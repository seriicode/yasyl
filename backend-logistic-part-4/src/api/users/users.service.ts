import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { UserRole, ShipmentStatus } from '@prisma/client';
import { Prisma } from '@prisma/client';
import { hashPassword } from '../../shared/utils/hash.util';
import { CreateAdminUserDto } from './dto/create-admin-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // ─────────────────────────────────────────────────────────────────────────
  // LIST ALL USERS — admin endpoint
  // ─────────────────────────────────────────────────────────────────────────
  async listUsers(page = 1, limit = 20, role?: string, search?: string) {
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {};
    if (role) {
      where.role = role as UserRole;
    }
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          role: true,
          isActive: true,
          createdAt: true,
          lastLoginAt: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // GET USER — by ID
  // ─────────────────────────────────────────────────────────────────────────
  async getUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // UPDATE USER ROLE
  // ─────────────────────────────────────────────────────────────────────────
  async updateUserRole(id: string, role: string) {
    const validRoles = Object.values(UserRole);
    if (!validRoles.includes(role as UserRole)) {
      throw new BadRequestException(`Invalid role: ${role}`);
    }
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} not found`);

    // Operational roles are permanently locked — cannot be changed once assigned
    const LOCKED_ROLES: UserRole[] = [
      UserRole.CUSTOMER,
      UserRole.DRIVER,
      UserRole.WAREHOUSE,
    ];
    if (LOCKED_ROLES.includes(user.role)) {
      throw new BadRequestException(
        `Role cannot be changed for ${user.role} users. This role is permanently locked.`,
      );
    }

    // Also prevent assigning a locked role via this endpoint
    if (LOCKED_ROLES.includes(role as UserRole)) {
      throw new BadRequestException(
        `Cannot assign role ${role} via this endpoint. Operational roles are set at registration.`,
      );
    }

    return this.prisma.user.update({
      where: { id },
      data: { role: role as UserRole },
      select: { id: true, email: true, role: true, isActive: true },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // UPDATE USER STATUS (activate / deactivate)
  // ─────────────────────────────────────────────────────────────────────────
  async updateUserStatus(id: string, isActive: boolean) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException(`User ${id} not found`);

    return this.prisma.user.update({
      where: { id },
      data: { isActive },
      select: { id: true, email: true, role: true, isActive: true },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LIST DRIVERS — all users with role DRIVER
  // ─────────────────────────────────────────────────────────────────────────

  async listDrivers(page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [drivers, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where: { role: UserRole.DRIVER, isActive: true },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
          createdAt: true,
          lastLoginAt: true,
          _count: {
            select: {
              driverShipments: {
                where: {
                  status: {
                    in: [
                      ShipmentStatus.IN_TRANSIT,
                      ShipmentStatus.READY_FOR_PICKUP,
                    ],
                  },
                  isDeleted: false,
                },
              },
            },
          },
        },
      }),
      this.prisma.user.count({
        where: { role: UserRole.DRIVER, isActive: true },
      }),
    ]);

    return {
      data: drivers,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // GET DRIVER — profile + assigned shipments
  // ─────────────────────────────────────────────────────────────────────────
  async getDriver(id: string) {
    const driver = await this.prisma.user.findFirst({
      where: { id, role: UserRole.DRIVER },
      select: {
        id: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        lastLoginAt: true,
        driverShipments: {
          where: { isDeleted: false },
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: {
            id: true,
            trackingNumber: true,
            status: true,
            originAddress: true,
            destinationAddress: true,
            createdAt: true,
            events: {
              where: {
                latitude: { not: null },
                longitude: { not: null },
              },
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: {
                latitude: true,
                longitude: true,
                createdAt: true,
              },
            },
          },
        },
      },
    });

    if (!driver) {
      throw new NotFoundException(`Driver ${id} not found`);
    }

    return driver;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ASSIGN DRIVER — set assignedDriverId on a shipment
  // ─────────────────────────────────────────────────────────────────────────
  async assignDriver(shipmentId: string, driverId: string) {
    // Verify driver exists
    const driver = await this.prisma.user.findFirst({
      where: { id: driverId, role: UserRole.DRIVER },
    });
    if (!driver) {
      throw new NotFoundException(`Driver ${driverId} not found`);
    }

    // Verify shipment exists and is in a valid state for assignment
    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, isDeleted: false },
    });
    if (!shipment) {
      throw new NotFoundException(`Shipment ${shipmentId} not found`);
    }

    const assignableStatuses: ShipmentStatus[] = [
      ShipmentStatus.PENDING,
      ShipmentStatus.PROCESSING,
      ShipmentStatus.READY_FOR_PICKUP,
      ShipmentStatus.IN_TRANSIT,
    ];
    if (!assignableStatuses.includes(shipment.status)) {
      throw new BadRequestException(
        `Cannot assign driver to shipment in status: ${shipment.status}`,
      );
    }

    const updated = await this.prisma.shipment.update({
      where: { id: shipmentId },
      data: { assignedDriverId: driverId },
      select: {
        id: true,
        trackingNumber: true,
        status: true,
        assignedDriverId: true,
        assignedDriver: {
          select: { id: true, email: true, phone: true },
        },
      },
    });

    return updated;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // UNASSIGN DRIVER — remove driver from shipment
  // ─────────────────────────────────────────────────────────────────────────
  async unassignDriver(shipmentId: string) {
    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, isDeleted: false },
    });
    if (!shipment) {
      throw new NotFoundException(`Shipment ${shipmentId} not found`);
    }

    const updated = await this.prisma.shipment.update({
      where: { id: shipmentId },
      data: { assignedDriverId: null },
      select: {
        id: true,
        trackingNumber: true,
        status: true,
        assignedDriverId: true,
      },
    });

    return updated;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // CREATE ADMIN USER — SUPER_ADMIN only
  // ─────────────────────────────────────────────────────────────────────────
  async createAdminUser(dto: CreateAdminUserDto) {
    // Check email uniqueness
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('User with this email already exists');
    }

    const passwordHash = await hashPassword(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        role: dto.role,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    // Auto-create wallet for admin users too
    await this.prisma.wallet.create({
      data: {
        userId: user.id,
        balance: 0,
        bonusBalance: 0,
        currency: 'USD',
      },
    });

    return user;
  }
}
