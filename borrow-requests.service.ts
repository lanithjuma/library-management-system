import {
  BadRequestException, ConflictException, Injectable, NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BorrowStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

// Which status changes are allowed from each status.
const TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  PENDING: [BorrowStatus.APPROVED, BorrowStatus.REJECTED],
  APPROVED: [BorrowStatus.RETURNED],
  REJECTED: [],
  RETURNED: [],
};

// Never select User.password.
const INCLUDE = {
  book: { select: { id: true, title: true, author: true } },
  user: { select: { id: true, email: true, name: true } },
} satisfies Prisma.BorrowRequestInclude;

@Injectable()
export class BorrowRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private get loanDays(): number {
    return Number(this.config.get('LOAN_PERIOD_DAYS') ?? 14);
  }

  private get ratePerDay(): number {
    return Number(this.config.get('FINE_RATE_PER_DAY') ?? 0.5);
  }

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });
    if (!book) throw new NotFoundException(`Book ${dto.bookId} not found`);

    const active = await this.prisma.borrowRequest.findFirst({
      where: {
        userId,
        bookId: dto.bookId,
        status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED] },
      },
    });
    if (active) throw new ConflictException('You already have an active request for this book');

    return this.prisma.borrowRequest.create({
      data: { userId, bookId: dto.bookId },
      include: INCLUDE,
    });
  }

  findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : {},
      include: INCLUDE,
      orderBy: { requestedAt: 'desc' },
    });
  }

  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: INCLUDE,
      orderBy: { requestedAt: 'desc' },
    });
  }

  async update(id: number, dto: UpdateBorrowRequestDto) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
      include: { book: true },
    });
    if (!request) throw new NotFoundException(`Borrow request ${id} not found`);

    if (!TRANSITIONS[request.status].includes(dto.status)) {
      throw new BadRequestException(`Can't change a ${request.status} request to ${dto.status}`);
    }
    if (dto.returnedAt && dto.status !== BorrowStatus.RETURNED) {
      throw new BadRequestException('returnedAt can only be set when status is RETURNED');
    }

    const data: Prisma.BorrowRequestUpdateInput = { status: dto.status };

    if (dto.status === BorrowStatus.APPROVED) {
      const onLoan = await this.prisma.borrowRequest.count({
        where: { bookId: request.bookId, status: BorrowStatus.APPROVED },
      });
      if (onLoan >= request.book.totalCopies) {
        throw new ConflictException('All copies of this book are already on loan');
      }
      data.dueDate = new Date(Date.now() + this.loanDays * 24 * 60 * 60 * 1000);
    }

    if (dto.status === BorrowStatus.RETURNED) {
      const returnedAt = dto.returnedAt ? new Date(dto.returnedAt) : new Date();
      data.returnedAt = returnedAt;
      // Late returns get a fine; dueDate is always set for an APPROVED request.
      data.fineAmount = request.dueDate
        ? calculateFine(request.dueDate, returnedAt, this.ratePerDay)
        : 0;
    }

    return this.prisma.borrowRequest.update({ where: { id }, data, include: INCLUDE });
  }
}
