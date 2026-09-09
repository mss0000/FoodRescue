// Thin wrapper around ioredis. Used for: caching hot public-marketplace reads, JWT
// blacklists on logout, and pub/sub backing for the tracking + notification gateways.
import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService extends Redis implements OnModuleDestroy {
  constructor() {
    super(process.env.REDIS_URL || 'redis://localhost:6379');
  }

  async onModuleDestroy() {
    this.disconnect();
  }

  // TODO: helpers, e.g.
  // async cacheJson(key: string, value: unknown, ttlSeconds = 60) {
  //   await this.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  // }
}
