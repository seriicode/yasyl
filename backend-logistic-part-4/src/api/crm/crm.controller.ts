import {
  Controller,
  Get,
  Put,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { CrmService } from './crm.service';
import {
  CreateNoteDto,
  CreateTicketDto,
  UpdateTicketStatusDto,
  UpdateCustomerDto,
} from './dto';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Permission } from '../../shared/enums/permissions.enum';

@ApiTags('CRM')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class CrmController {
  constructor(private readonly crmService: CrmService) {}

  // ── Customers ─────────────────────────────────────────────────────────────

  @Get('customers')
  @Permissions(Permission.CUSTOMERS_VIEW_ALL)
  @ApiOperation({ summary: 'List all customers (paginated, searchable)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  async listCustomers(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
  ) {
    return this.crmService.listCustomers(
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
      search,
    );
  }

  @Get('customers/:id')
  @Permissions(Permission.CUSTOMERS_VIEW_ALL)
  @ApiOperation({ summary: 'Get customer profile with notes and tickets' })
  @ApiParam({ name: 'id', description: 'Customer UUID' })
  async getCustomer(@Param('id', ParseUUIDPipe) id: string) {
    return this.crmService.getCustomer(id);
  }

  @Put('customers/:id')
  @Permissions(Permission.CUSTOMERS_EDIT)
  @ApiOperation({ summary: 'Update customer profile' })
  @ApiParam({ name: 'id', description: 'Customer UUID' })
  async updateCustomer(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCustomerDto,
  ) {
    return this.crmService.updateCustomer(id, dto);
  }

  @Get('customers/:id/shipments')
  @Permissions(Permission.CUSTOMERS_VIEW_ALL)
  @ApiOperation({ summary: "Get customer's shipment history" })
  @ApiParam({ name: 'id', description: 'Customer UUID' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getCustomerShipments(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.crmService.getCustomerShipments(
      id,
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
    );
  }

  // ── Notes ─────────────────────────────────────────────────────────────────

  @Post('customers/:id/notes')
  @HttpCode(HttpStatus.CREATED)
  @Permissions(Permission.CUSTOMERS_NOTES)
  @ApiOperation({ summary: 'Add a manager note to a customer' })
  @ApiParam({ name: 'id', description: 'Customer UUID' })
  @ApiResponse({ status: 201, description: 'Note created' })
  async addNote(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateNoteDto,
    @CurrentUser('sub') userId: string,
  ) {
    return this.crmService.addNote(id, dto, userId);
  }

  @Get('customers/:id/notes')
  @Permissions(Permission.CUSTOMERS_NOTES)
  @ApiOperation({ summary: 'List notes for a customer' })
  @ApiParam({ name: 'id', description: 'Customer UUID' })
  async getNotes(@Param('id', ParseUUIDPipe) id: string) {
    return this.crmService.getNotes(id);
  }

  // ── Tickets ───────────────────────────────────────────────────────────────

  @Post('customers/:id/tickets')
  @HttpCode(HttpStatus.CREATED)
  @Permissions(Permission.CUSTOMERS_TICKETS)
  @ApiOperation({ summary: 'Create a support ticket for a customer' })
  @ApiParam({ name: 'id', description: 'Customer UUID' })
  @ApiResponse({ status: 201, description: 'Ticket created' })
  async createTicket(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateTicketDto,
  ) {
    return this.crmService.createTicket(id, dto);
  }

  @Get('tickets')
  @Permissions(Permission.CUSTOMERS_TICKETS)
  @ApiOperation({
    summary: 'List all tickets (paginated, filterable by status)',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  })
  async listTickets(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
  ) {
    return this.crmService.listTickets(
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
      status,
    );
  }

  @Patch('tickets/:id/status')
  @HttpCode(HttpStatus.OK)
  @Permissions(Permission.CUSTOMERS_TICKETS)
  @ApiOperation({ summary: 'Update ticket status' })
  @ApiParam({ name: 'id', description: 'Ticket UUID' })
  async updateTicketStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTicketStatusDto,
  ) {
    return this.crmService.updateTicketStatus(id, dto);
  }
}
