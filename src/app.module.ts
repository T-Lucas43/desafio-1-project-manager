import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HealthController } from './health.controller';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    MongooseModule.forRoot(
      process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/project_manager',
      { serverSelectionTimeoutMS: 5000 },
    ),
    UsersModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
