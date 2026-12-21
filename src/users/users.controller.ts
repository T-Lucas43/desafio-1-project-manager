import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { MongoIdParamDto } from '../common/mongo-id-param.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Post()
  create(@Body() input: CreateUserDto) {
    return this.users.create(input);
  }

  @Get()
  findAll() {
    return this.users.findAll();
  }

  @Get(':id')
  findOne(@Param() { id }: MongoIdParamDto) {
    return this.users.findOne(id);
  }

  @Patch(':id')
  update(@Param() { id }: MongoIdParamDto, @Body() input: UpdateUserDto) {
    return this.users.update(id, input);
  }
}
