// src/users/users.controller.ts
import {
  Controller, Get, Post, Patch, Delete, Param, Body, HttpCode, HttpStatus,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles, RequireSameClinic } from '../auth/roles.guard';
import { UserRole } from '@prisma/client';
import type { JwtPayload } from '../common/types/jwt-payload.type';

@Controller('users')
@RequireSameClinic()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /** POST /users — add staff member to clinic */
  @Post()
  @Roles(UserRole.CLINIC_ADMIN)
  @HttpCode(HttpStatus.CREATED)
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateUserDto) {
    return this.usersService.create(user.clinicId, dto);
  }

  /** GET /users — list all staff in clinic */
  @Get()
  @Roles(UserRole.CLINIC_ADMIN)
  findAll(@CurrentUser() user: JwtPayload) {
    return this.usersService.findAll(user.clinicId);
  }

  /** GET /users/:id */
  @Get(':id')
  @Roles(UserRole.CLINIC_ADMIN, UserRole.DOCTOR)
  findById(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.usersService.findById(id, user.clinicId);
  }

  /** PATCH /users/:id */
  @Patch(':id')
  @Roles(UserRole.CLINIC_ADMIN)
  update(@Param('id') id: string, @CurrentUser() user: JwtPayload, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, user.clinicId, dto);
  }

  /** DELETE /users/:id — deactivate (not hard delete) */
  @Delete(':id')
  @Roles(UserRole.CLINIC_ADMIN)
  @HttpCode(HttpStatus.OK)
  deactivate(@Param('id') id: string, @CurrentUser() user: JwtPayload) {
    return this.usersService.deactivate(id, user.clinicId);
  }
}
