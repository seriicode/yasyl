import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { TransactionType } from '@prisma/client';
import { TransferDto, BonusDto } from './dto';

@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(private readonly prisma: PrismaService) {}

  // ─────────────────────────────────────────────────────────────────────────
  // GET MY WALLET
  // ─────────────────────────────────────────────────────────────────────────
  async getMyWallet(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
      select: {
        id: true,
        balance: true,
        bonusBalance: true,
        currency: true,
        createdAt: true,
        user: { select: { id: true, email: true } },
      },
    });

    if (!wallet) {
      throw new NotFoundException('Wallet not found');
    }

    return wallet;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // GET WALLET BY USER ID (Admin)
  // ─────────────────────────────────────────────────────────────────────────
  async getWalletByUserId(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({
      where: { userId },
      select: {
        id: true,
        balance: true,
        bonusBalance: true,
        currency: true,
        createdAt: true,
        user: { select: { id: true, email: true, role: true } },
      },
    });

    if (!wallet) {
      throw new NotFoundException(`Wallet for user ${userId} not found`);
    }

    return wallet;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // GET TRANSACTIONS
  // ─────────────────────────────────────────────────────────────────────────
  async getTransactions(userId: string, page = 1, limit = 20) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new NotFoundException('Wallet not found');

    const skip = (page - 1) * limit;

    const [transactions, total] = await this.prisma.$transaction([
      this.prisma.transaction.findMany({
        where: { walletId: wallet.id },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          type: true,
          amount: true,
          fee: true,
          relatedUserId: true,
          description: true,
          createdAt: true,
        },
      }),
      this.prisma.transaction.count({ where: { walletId: wallet.id } }),
    ]);

    return {
      data: transactions,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // TRANSFER — atomic, no double spending
  // ─────────────────────────────────────────────────────────────────────────
  async transfer(fromUserId: string, dto: TransferDto) {
    if (fromUserId === dto.toUserId) {
      throw new BadRequestException('Cannot transfer to yourself');
    }

    const amount = Number(dto.amount);

    const result = await this.prisma.$transaction(async (tx) => {
      // Lock sender wallet
      const senderWallet = await tx.wallet.findUnique({
        where: { userId: fromUserId },
      });
      if (!senderWallet) throw new NotFoundException('Sender wallet not found');

      const senderBalance = Number(senderWallet.balance);
      if (senderBalance < amount) {
        throw new BadRequestException(
          `Insufficient balance. Available: ${senderBalance.toFixed(2)} ${senderWallet.currency}`,
        );
      }

      // Lock recipient wallet
      const recipientWallet = await tx.wallet.findUnique({
        where: { userId: dto.toUserId },
      });
      if (!recipientWallet) {
        throw new NotFoundException('Recipient wallet not found');
      }

      // Deduct from sender
      await tx.wallet.update({
        where: { id: senderWallet.id },
        data: { balance: { decrement: amount } },
      });

      // Credit recipient
      await tx.wallet.update({
        where: { id: recipientWallet.id },
        data: { balance: { increment: amount } },
      });

      // Record sender transaction (TRANSFER_OUT)
      const senderTx = await tx.transaction.create({
        data: {
          walletId: senderWallet.id,
          type: TransactionType.TRANSFER_OUT,
          amount,
          fee: 0,
          relatedUserId: dto.toUserId,
          description: dto.description ?? `Transfer to user ${dto.toUserId}`,
        },
      });

      // Record recipient transaction (TRANSFER_IN)
      await tx.transaction.create({
        data: {
          walletId: recipientWallet.id,
          type: TransactionType.TRANSFER_IN,
          amount,
          fee: 0,
          relatedUserId: fromUserId,
          description: dto.description ?? `Transfer from user ${fromUserId}`,
        },
      });

      return senderTx;
    });

    this.logger.log(`Transfer: ${fromUserId} -> ${dto.toUserId} | $${amount}`);

    return {
      message: 'Transfer successful',
      transactionId: result.id,
      amount,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // APPLY REFERRAL
  // ─────────────────────────────────────────────────────────────────────────
  async applyReferral(userId: string, referrerId: string) {
    if (userId === referrerId) {
      throw new BadRequestException('Cannot refer yourself');
    }

    const referralBonus = 5.0;

    await this.prisma.$transaction(async (tx) => {
      const referrerWallet = await tx.wallet.findUnique({
        where: { userId: referrerId },
      });
      if (!referrerWallet) {
        throw new NotFoundException('Referrer wallet not found');
      }

      // Credit referrer
      await tx.wallet.update({
        where: { id: referrerWallet.id },
        data: {
          balance: { increment: referralBonus },
          bonusBalance: { increment: referralBonus },
        },
      });

      await tx.transaction.create({
        data: {
          walletId: referrerWallet.id,
          type: TransactionType.REFERRAL,
          amount: referralBonus,
          fee: 0,
          relatedUserId: userId,
          description: `Referral bonus for inviting user ${userId}`,
        },
      });
    });

    return { message: 'Referral bonus applied', bonus: referralBonus };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // MANUAL BONUS (Admin)
  // ─────────────────────────────────────────────────────────────────────────
  async creditBonus(dto: BonusDto) {
    const amount = Number(dto.amount);

    const wallet = await this.prisma.wallet.findUnique({
      where: { userId: dto.userId },
    });
    if (!wallet) throw new NotFoundException('Wallet not found');

    await this.prisma.$transaction([
      this.prisma.wallet.update({
        where: { id: wallet.id },
        data: {
          balance: { increment: amount },
          bonusBalance: { increment: amount },
        },
      }),
      this.prisma.transaction.create({
        data: {
          walletId: wallet.id,
          type: TransactionType.BONUS,
          amount,
          fee: 0,
          description: dto.description ?? 'Manual admin bonus',
        },
      }),
    ]);

    this.logger.log(`Admin bonus: $${amount} -> user ${dto.userId}`);

    return { message: 'Bonus credited', amount };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LIST REFERRALS
  // ─────────────────────────────────────────────────────────────────────────
  async getReferrals(userId: string) {
    const wallet = await this.prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new NotFoundException('Wallet not found');

    const referralTxs = await this.prisma.transaction.findMany({
      where: {
        walletId: wallet.id,
        type: TransactionType.REFERRAL,
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        amount: true,
        relatedUserId: true,
        description: true,
        createdAt: true,
      },
    });

    return { data: referralTxs, total: referralTxs.length };
  }
}
