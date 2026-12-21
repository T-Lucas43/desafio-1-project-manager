import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes, Types } from 'mongoose';
import { User } from '../users/user.schema';
import { TaskPriority, TaskStatus } from './task.enums';

@Schema({
  timestamps: true,
  optimisticConcurrency: true,
  toJSON: {
    versionKey: false,
    transform(_document, record) {
      const { _id, ...task } = record;
      return { id: String(_id), ...task };
    },
  },
})
export class Task {
  @Prop({ required: true, trim: true, maxlength: 160 })
  title!: string;

  @Prop({ required: true, trim: true, maxlength: 4000 })
  description!: string;

  @Prop({ required: true, enum: TaskStatus, default: TaskStatus.ToDo })
  status!: TaskStatus;

  @Prop({ required: true, enum: TaskPriority, default: TaskPriority.Medium })
  priority!: TaskPriority;

  @Prop({ required: true, min: 0, max: 100, default: 0 })
  progress!: number;

  @Prop({ type: SchemaTypes.ObjectId, ref: User.name, required: true, immutable: true })
  creator!: Types.ObjectId;

  @Prop({ type: [{ type: SchemaTypes.ObjectId, ref: User.name }], default: [] })
  participants!: Types.ObjectId[];

  @Prop({ type: Date, default: null })
  startDate!: Date | null;

  @Prop({ type: Date, default: null })
  endDate!: Date | null;
}

export const TaskSchema = SchemaFactory.createForClass(Task);
