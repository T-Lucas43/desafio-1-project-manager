import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({
  timestamps: true,
  toJSON: {
    versionKey: false,
    transform(_document, record) {
      const { _id, ...user } = record;
      return { id: String(_id), ...user };
    },
  },
})
export class User {
  @Prop({ required: true, trim: true, maxlength: 120 })
  name!: string;

  @Prop({ required: true, trim: true, lowercase: true, unique: true, maxlength: 254 })
  email!: string;

  @Prop({ type: String, default: null, maxlength: 2048 })
  photoUrl!: string | null;
}

export const UserSchema = SchemaFactory.createForClass(User);
