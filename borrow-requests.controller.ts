import {
  Body, Controller, Get, Param, ParseEnumPipe, ParseIntPipe, Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import { BorrowStatus, Role } from '@prisma/client';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/current-user.decorator';

@Controller('borrow-requests')
@UseGuards(JwtAuthGuard, RolesGuard) // every route needs a valid token
export class BorrowRequestsController {
  constructor(private readonly service: BorrowRequestsService) {}

  // Any logged-in user: request a book (e.g. from their reading list)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateBorrowRequestDto) {
    return this.service.create(user.id, dto);
  }

  @Get('mine')
  findMine(@CurrentUser() user: AuthUser) {
    return this.service.findMine(user.id);
  }

  // LIBRARIAN: list everything, optionally ?status=PENDING
  @Get()
  @Roles(Role.LIBRARIAN)
  findAll(@Query('status', new ParseEnumPipe(BorrowStatus, { optional: true })) status?: BorrowStatus) {
    return this.service.findAll(status);
  }

  // LIBRARIAN: approve / reject / mark returned (fine is computed on late returns)
  @Patch(':id')
  @Roles(Role.LIBRARIAN)
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBorrowRequestDto) {
    return this.service.update(id, dto);
  }
}
