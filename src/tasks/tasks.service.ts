import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Error as MongooseError, Model } from 'mongoose';
import { User } from '../users/user.schema';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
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
    const task = await this.requireTask(id);
    return task.populate(taskUsers);
  }

  async update(id: string, input: UpdateTaskDto) {
    if (Object.values(input).every((value) => value === undefined)) {
      throw new BadRequestException('Informe pelo menos um campo para atualizar.');
    }

    const task = await this.requireTask(id);
    const { participantIds, startDate, endDate, ...fields } = input;
    if (startDate !== undefined) {
      task.startDate = this.parseDate(startDate);
    }
    if (endDate !== undefined) {
      task.endDate = this.parseDate(endDate);
    }
    this.validateDateOrder(task.startDate, task.endDate);

    if (participantIds !== undefined) {
      await this.requireUsers(participantIds);
      task.set('participants', participantIds);
    }
    task.set(fields);

    try {
      await task.save();
    } catch (error) {
      if (error instanceof MongooseError.VersionError) {
        throw new ConflictException('A tarefa foi alterada. Consulte a versão atual antes de tentar novamente.');
      }
      if (error instanceof MongooseError.DocumentNotFoundError) {
        throw new NotFoundException('Tarefa não encontrada.');
      }
      throw error;
    }
    return task.populate(taskUsers);
  }

  async remove(id: string): Promise<void> {
    const result = await this.tasks.deleteOne({ _id: id }).exec();
    if (result.deletedCount === 0) {
      throw new NotFoundException('Tarefa não encontrada.');
    }
  }

  private async requireTask(id: string) {
    const task = await this.tasks.findById(id).exec();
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
