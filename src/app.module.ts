import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HealthController } from './health.controller';

@Module({
  imports: [
    MongooseModule.forRoot(
      process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/project_manager',
      { serverSelectionTimeoutMS: 5000 },
    ),
  ],
  controllers: [HealthController],
})
export class AppModule {}
