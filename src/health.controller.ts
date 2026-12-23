import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';

@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get()
  async check() {
    const database = this.connection.db;
    if (!database) {
      throw new ServiceUnavailableException('MongoDB indisponível.');
    }

    try {
      await database.command({ ping: 1 });
      return { status: 'ok' };
    } catch {
      throw new ServiceUnavailableException('MongoDB indisponível.');
    }
  }
}
