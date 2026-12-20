import {
  Controller,
  Get,
  Post,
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
import { WalletService } from './wallet.service';
import { TransferDto, BonusDto } from './dto';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Permission } from '../../shared/enums/permissions.enum';

@ApiTags('Wallet')
@ApiBearerAuth()
@Controller('wallet')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  // ── My wallet ─────────────────────────────────────────────────────────────

  @Get('me')
  @Permissions(Permission.WALLET_VIEW_OWN)
  @ApiOperation({ summary: 'Get my wallet balance and info' })
  async getMyWallet(@CurrentUser('sub') userId: string) {
    return this.walletService.getMyWallet(userId);
  }

  @Get('transactions')
  @Permissions(Permission.WALLET_VIEW_OWN)
  @ApiOperation({ summary: 'Get my transaction history (paginated)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getTransactions(
    @CurrentUser('sub') userId: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.walletService.getTransactions(
      userId,
      page ? Number(page) : 1,
      limit ? Number(limit) : 20,
    );
  }

  @Post('transfer')
  @HttpCode(HttpStatus.OK)
  @Permissions(Permission.WALLET_TRANSFER)
  @ApiOperation({ summary: 'Transfer funds to another user' })
  @ApiResponse({ status: 200, description: 'Transfer successful' })
  @ApiResponse({ status: 400, description: 'Insufficient balance' })
  async transfer(@CurrentUser('sub') userId: string, @Body() dto: TransferDto) {
    return this.walletService.transfer(userId, dto);
  }

  @Post('referral')
  @HttpCode(HttpStatus.OK)
  @Permissions(Permission.WALLET_VIEW_OWN)
  @ApiOperation({ summary: 'Apply referral code (referrer user ID)' })
  async applyReferral(
    @CurrentUser('sub') userId: string,
    @Body('referrerId', ParseUUIDPipe) referrerId: string,
  ) {
    return this.walletService.applyReferral(userId, referrerId);
  }

  @Get('referrals')
  @Permissions(Permission.WALLET_VIEW_OWN)
  @ApiOperation({ summary: 'List users I referred' })
  async getReferrals(@CurrentUser('sub') userId: string) {
    return this.walletService.getReferrals(userId);
  }

  // ── Admin endpoints ────────────────────────────────────────────────────────

  @Get(':userId')
  @Permissions(Permission.WALLET_VIEW_ALL)
  @ApiOperation({ summary: 'View any user wallet (Admin)' })
  @ApiParam({ name: 'userId', description: 'User UUID' })
  async getWalletByUserId(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.walletService.getWalletByUserId(userId);
  }

  @Post('bonus')
  @HttpCode(HttpStatus.OK)
  @Permissions(Permission.WALLET_BONUS)
  @ApiOperation({ summary: 'Credit manual bonus to a user (Admin)' })
  @ApiResponse({ status: 200, description: 'Bonus credited' })
  async creditBonus(@Body() dto: BonusDto) {
    return this.walletService.creditBonus(dto);
  }
}
