// src/queue/queue.controller.ts
import {
  Controller, Get, Post, Patch, Delete,
  Body, Param, Query, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { QueueService } from './queue.service';
import { AddToQueueDto, UpdateQueueStatusDto } from './dto/queue.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { JwtPayload } from '../common/types/jwt-payload.type';

@ApiTags('Queue')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('queue')
export class QueueController {
  constructor(private readonly queueService: QueueService) {}

  @ApiOperation({ summary: "Today's queue for the clinic" })
  @Get()
  getTodayQueue(@CurrentUser() user: JwtPayload) {
    return this.queueService.getTodayQueue(user.clinicId);
  }

  @ApiOperation({ summary: 'Queue stats (counts per status)' })
  @Get('stats')
  getStats(@CurrentUser() user: JwtPayload) {
    return this.queueService.getStats(user.clinicId);
  }

  @ApiOperation({ summary: 'Add patient to walk-in queue' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  addToQueue(
    @CurrentUser() user: JwtPayload,
    @Body() dto: AddToQueueDto,
  ) {
    return this.queueService.addToQueue(user.clinicId, dto);
  }

  @ApiOperation({ summary: 'Call next waiting patient (or specific entry)' })
  @Post('call-next')
  @HttpCode(HttpStatus.OK)
  callNext(
    @CurrentUser() user: JwtPayload,
    @Query('entryId') entryId?: string,
  ) {
    return this.queueService.callNext(user.clinicId, entryId);
  }

  @ApiOperation({ summary: 'Update queue entry status' })
  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateQueueStatusDto,
  ) {
    return this.queueService.updateStatus(user.clinicId, id, dto.status);
  }

  @ApiOperation({ summary: 'Remove a waiting entry from queue' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(
    @Param('id') id: string,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.queueService.remove(user.clinicId, id);
  }
}
