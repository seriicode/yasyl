import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import {
  CreateNoteDto,
  CreateTicketDto,
  UpdateTicketStatusDto,
  UpdateCustomerDto,
} from './dto';
import { TicketStatus } from '@prisma/client';

@Injectable()
export class CrmService {
  constructor(private readonly prisma: PrismaService) {}

  // ─────────────────────────────────────────────────────────────────────────
  // CUSTOMERS
  // ─────────────────────────────────────────────────────────────────────────

  async listCustomers(page = 1, limit = 20, search?: string) {
    const skip = (page - 1) * limit;

    const where = search
      ? {
          OR: [
            { companyName: { contains: search, mode: 'insensitive' as const } },
            {
              user: {
                email: { contains: search, mode: 'insensitive' as const },
              },
            },
            { city: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [customers, total] = await this.prisma.$transaction([
      this.prisma.customer.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          companyName: true,
          address: true,
          city: true,
          country: true,
          createdAt: true,
          user: { select: { id: true, email: true, phone: true } },
          _count: { select: { tickets: true } },
        },
      }),
      this.prisma.customer.count({ where }),
    ]);

    return {
      data: customers,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getCustomer(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      select: {
        id: true,
        companyName: true,
        address: true,
        city: true,
        country: true,
        postalCode: true,
        notes: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            email: true,
            phone: true,
            role: true,
            isActive: true,
          },
        },
        customerNotes: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: { id: true, content: true, createdBy: true, createdAt: true },
        },
        tickets: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          select: {
            id: true,
            subject: true,
            status: true,
            priority: true,
            createdAt: true,
          },
        },
        _count: { select: { tickets: true, customerNotes: true } },
      },
    });

    if (!customer) throw new NotFoundException(`Customer ${id} not found`);
    return customer;
  }

  async updateCustomer(id: string, dto: UpdateCustomerDto) {
    const customer = await this.prisma.customer.findUnique({ where: { id } });
    if (!customer) throw new NotFoundException(`Customer ${id} not found`);

    return this.prisma.customer.update({
      where: { id },
      data: dto,
      select: {
        id: true,
        companyName: true,
        address: true,
        city: true,
        country: true,
        postalCode: true,
        notes: true,
        updatedAt: true,
      },
    });
  }

  async getCustomerShipments(customerId: string, page = 1, limit = 20) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
      select: { userId: true },
    });
    if (!customer)
      throw new NotFoundException(`Customer ${customerId} not found`);

    const skip = (page - 1) * limit;

    const [shipments, total] = await this.prisma.$transaction([
      this.prisma.shipment.findMany({
        where: { senderId: customer.userId, isDeleted: false },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          trackingNumber: true,
          status: true,
          originAddress: true,
          destinationAddress: true,
          shippingCost: true,
          currency: true,
          createdAt: true,
        },
      }),
      this.prisma.shipment.count({
        where: { senderId: customer.userId, isDeleted: false },
      }),
    ]);

    return {
      data: shipments,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // NOTES
  // ─────────────────────────────────────────────────────────────────────────

  async addNote(customerId: string, dto: CreateNoteDto, createdBy: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer)
      throw new NotFoundException(`Customer ${customerId} not found`);

    return this.prisma.customerNote.create({
      data: {
        customerId,
        content: dto.content,
        createdBy,
      },
      select: { id: true, content: true, createdBy: true, createdAt: true },
    });
  }

  async getNotes(customerId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer)
      throw new NotFoundException(`Customer ${customerId} not found`);

    const notes = await this.prisma.customerNote.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, content: true, createdBy: true, createdAt: true },
    });

    return { data: notes, total: notes.length };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TICKETS
  // ─────────────────────────────────────────────────────────────────────────

  async createTicket(customerId: string, dto: CreateTicketDto) {
    const customer = await this.prisma.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer)
      throw new NotFoundException(`Customer ${customerId} not found`);

    return this.prisma.ticket.create({
      data: {
        customerId,
        subject: dto.subject,
        description: dto.description,
        priority: dto.priority ?? 'medium',
        status: TicketStatus.OPEN,
      },
      select: {
        id: true,
        subject: true,
        description: true,
        status: true,
        priority: true,
        createdAt: true,
      },
    });
  }

  async listTickets(page = 1, limit = 20, status?: string) {
    const skip = (page - 1) * limit;
    const where = status ? { status: status as TicketStatus } : {};

    const [tickets, total] = await this.prisma.$transaction([
      this.prisma.ticket.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          subject: true,
          status: true,
          priority: true,
          createdAt: true,
          customer: {
            select: {
              id: true,
              companyName: true,
              user: { select: { email: true } },
            },
          },
        },
      }),
      this.prisma.ticket.count({ where }),
    ]);

    return {
      data: tickets,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async updateTicketStatus(ticketId: string, dto: UpdateTicketStatusDto) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket) throw new NotFoundException(`Ticket ${ticketId} not found`);

    return this.prisma.ticket.update({
      where: { id: ticketId },
      data: { status: dto.status as TicketStatus },
      select: { id: true, subject: true, status: true, updatedAt: true },
    });
  }
}
