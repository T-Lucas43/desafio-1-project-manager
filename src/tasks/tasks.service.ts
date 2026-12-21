import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../users/user.schema';
import { CreateTaskDto } from './dto/create-task.dto';
import { Task } from './task.schema';

const taskUsers = [
  { path: 'creator', select: 'name photoUrl' },
  { path: 'participants', select: 'name photoUrl' },
];

@Injectable()
export class TasksService {
  constructor(
    @InjectModel(Task.name) private readonly tasks: Model<Task>,
    @InjectModel(User.name) private readonly users: Model<User>,
  ) {}

  async create(input: CreateTaskDto) {
    const { creatorId, participantIds = [], startDate, endDate, ...fields } = input;
    const start = this.parseDate(startDate);
    const end = this.parseDate(endDate);
    this.validateDateOrder(start, end);
    await this.requireUsers([creatorId, ...participantIds]);

    const task = await this.tasks.create({
      ...fields,
      creator: creatorId,
      participants: participantIds,
      startDate: start,
      endDate: end,
    });
    return task.populate(taskUsers);
  }

  findAll() {
    return this.tasks.find().sort({ createdAt: 1, _id: 1 }).populate(taskUsers).exec();
  }

  async findOne(id: string) {
    const task = await this.tasks.findById(id).populate(taskUsers).exec();
    if (!task) {
      throw new NotFoundException('Tarefa não encontrada.');
    }
    return task;
  }

  private async requireUsers(ids: string[]): Promise<void> {
    const uniqueIds = [...new Set(ids.map((id) => id.toLowerCase()))];
    const existingCount = await this.users.countDocuments({ _id: { $in: uniqueIds } }).exec();
    if (existingCount !== uniqueIds.length) {
      throw new NotFoundException('Criador ou participante não encontrado.');
    }
  }

  private parseDate(value?: string | null): Date | null {
    if (value == null) {
      return null;
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('Data inválida.');
    }
    return date;
  }

  private validateDateOrder(start: Date | null, end: Date | null): void {
    if (start && end && start > end) {
      throw new BadRequestException('A data de término deve ser igual ou posterior à data de início.');
    }
  }
}
