import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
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
  ApiBody,
} from '@nestjs/swagger';

import { UsersService } from './users.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { Permission } from '../../shared/enums/permissions.enum';
import { CreateAdminUserDto } from './dto/create-admin-user.dto';

@ApiTags('Users / Drivers')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // ── Create Admin User (SUPER_ADMIN only) ─────────────────────────────────

  @Post('admin-users')
  @HttpCode(HttpStatus.CREATED)
  @Permissions(Permission.AUTH_MANAGE_USERS)
  @ApiOperation({
    summary: 'Create a new ADMIN or MANAGER user (SUPER_ADMIN only)',
  })
  @ApiResponse({ status: 201, description: 'Admin user created successfully' })
  @ApiResponse({ status: 409, description: 'Email already exists' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden — SUPER_ADMIN role required',
  })
  async createAdminUser(@Body() dto: CreateAdminUserDto) {
    return this.usersService.createAdminUser(dto);
  }

  // ── All Users (Admin) ────────────────────────────────────────────────────

  @Get()
  @Permissions(Permission.AUTH_VIEW_USERS)
  @ApiOperation({ summary: 'List all users (admin)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'role', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  async listUsers(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('role') role?: string,
    @Query('search') search?: string,
  ) {
    return this.usersService.listUsers(
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
      role,
      search,
    );
  }

  // ── Drivers ──────────────────────────────────────────────────────────────

  @Get('drivers')
  @Permissions(Permission.AUTH_VIEW_USERS)
  @ApiOperation({ summary: 'List all active drivers' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async listDrivers(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.usersService.listDrivers(
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
    );
  }

  @Get('drivers/:id')
  @Permissions(Permission.AUTH_VIEW_USERS)
  @ApiOperation({ summary: 'Get driver profile with assigned shipments' })
  @ApiParam({ name: 'id', description: 'Driver UUID' })
  async getDriver(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.getDriver(id);
  }

  @Post('drivers/:driverId/assign/:shipmentId')
  @HttpCode(HttpStatus.OK)
  @Permissions(Permission.SHIPMENTS_ASSIGN_DRIVER)
  @ApiOperation({ summary: 'Assign a driver to a shipment' })
  @ApiParam({ name: 'driverId', description: 'Driver UUID' })
  @ApiParam({ name: 'shipmentId', description: 'Shipment UUID' })
  @ApiResponse({ status: 200, description: 'Driver assigned successfully' })
  async assignDriver(
    @Param('driverId', ParseUUIDPipe) driverId: string,
    @Param('shipmentId', ParseUUIDPipe) shipmentId: string,
  ) {
    return this.usersService.assignDriver(shipmentId, driverId);
  }

  @Delete('drivers/:driverId/assign/:shipmentId')
  @HttpCode(HttpStatus.OK)
  @Permissions(Permission.SHIPMENTS_ASSIGN_DRIVER)
  @ApiOperation({ summary: 'Unassign driver from a shipment' })
  @ApiParam({ name: 'driverId', description: 'Driver UUID' })
  @ApiParam({ name: 'shipmentId', description: 'Shipment UUID' })
  async unassignDriver(@Param('shipmentId', ParseUUIDPipe) shipmentId: string) {
    return this.usersService.unassignDriver(shipmentId);
  }

  // ── User management (Admin) — placed after specific routes to avoid :id conflict ──

  @Get(':id')
  @Permissions(Permission.AUTH_VIEW_USERS)
  @ApiOperation({ summary: 'Get user by ID (admin)' })
  @ApiParam({ name: 'id', description: 'User UUID' })
  async getUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.getUser(id);
  }

  @Patch(':id/role')
  @HttpCode(HttpStatus.OK)
  @Permissions(Permission.AUTH_MANAGE_USERS)
  @ApiOperation({ summary: 'Update user role (admin)' })
  @ApiParam({ name: 'id', description: 'User UUID' })
  @ApiBody({ schema: { properties: { role: { type: 'string' } } } })
  async updateUserRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('role') role: string,
  ) {
    return this.usersService.updateUserRole(id, role);
  }

  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @Permissions(Permission.AUTH_MANAGE_USERS)
  @ApiOperation({ summary: 'Activate or deactivate a user (admin)' })
  @ApiParam({ name: 'id', description: 'User UUID' })
  @ApiBody({ schema: { properties: { isActive: { type: 'boolean' } } } })
  async updateUserStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('isActive') isActive: boolean,
  ) {
    return this.usersService.updateUserStatus(id, isActive);
  }
}
