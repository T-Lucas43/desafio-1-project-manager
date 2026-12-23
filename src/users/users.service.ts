import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, mongo } from 'mongoose';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './user.schema';

@Injectable()
export class UsersService implements OnModuleInit {
  constructor(@InjectModel(User.name) private readonly users: Model<User>) {}

  async onModuleInit(): Promise<void> {
    await this.users.init();
  }

  async create(input: CreateUserDto) {
    try {
      return await this.users.create(input);
    } catch (error) {
      this.rethrowWriteError(error);
    }
  }

  findAll() {
    return this.users.find().sort({ createdAt: 1, _id: 1 }).exec();
  }

  async findOne(id: string) {
    const user = await this.users.findById(id).exec();
    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }
    return user;
  }

  async update(id: string, input: UpdateUserDto) {
    if (Object.values(input).every((value) => value === undefined)) {
      throw new BadRequestException('Informe pelo menos um campo para atualizar.');
    }

    try {
      const user = await this.users
        .findByIdAndUpdate(id, { $set: input }, { returnDocument: 'after', runValidators: true })
        .exec();
      if (!user) {
        throw new NotFoundException('Usuário não encontrado.');
      }
      return user;
    } catch (error) {
      this.rethrowWriteError(error);
    }
  }

  private rethrowWriteError(error: unknown): never {
    if (error instanceof mongo.MongoServerError && error.code === 11000) {
      throw new ConflictException('Já existe um usuário com esse e-mail.');
    }
    throw error;
  }
}
