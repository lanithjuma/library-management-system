import {
  BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../auth/current-user.decorator';
import { CreateBookingDto } from './dto/create-booking.dto';

const INCLUDE = {
  space: true,
  user: { select: { id: true, email: true, name: true } }, // never select password
} satisfies Prisma.BookingInclude;

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBookingDto) {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);

    if (end <= start) throw new BadRequestException('endTime must be after startTime');
    if (start < new Date()) throw new BadRequestException('Bookings can’t start in the past');

    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) throw new NotFoundException(`Space ${dto.spaceId} not found`);

    try {
      // Serializable: if two requests race for the same slot, one of them fails
      // (P2034) instead of both passing the check below.
      return await this.prisma.$transaction(
        async (tx) => {
          // Two time ranges overlap when each starts before the other ends.
          const clash = await tx.booking.findFirst({
            where: {
              spaceId: dto.spaceId,
              status: BookingStatus.CONFIRMED,
              startTime: { lt: end },
              endTime: { gt: start },
            },
          });
          if (clash) {
            throw new ConflictException(`${space.name} is already booked for part of that time`);
          }

          return tx.booking.create({
            data: { userId, spaceId: dto.spaceId, startTime: start, endTime: end },
            include: INCLUDE,
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2034') {
        throw new ConflictException('That slot was just taken. Please try again.');
      }
      throw e;
    }
  }

  findAll() {
    return this.prisma.booking.findMany({ include: INCLUDE, orderBy: { startTime: 'desc' } });
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: INCLUDE,
      orderBy: { startTime: 'desc' },
    });
  }

  async cancel(id: number, user: AuthUser) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new NotFoundException(`Booking ${id} not found`);
    if (booking.userId !== user.id && user.role !== Role.LIBRARIAN) {
      throw new ForbiddenException('You can only cancel your own bookings');
    }
    if (booking.status === BookingStatus.CANCELLED) {
      return this.prisma.booking.findUnique({ where: { id }, include: INCLUDE });
    }
    return this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED },
      include: INCLUDE,
    });
  }
}
