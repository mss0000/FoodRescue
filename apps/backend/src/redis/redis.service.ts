// In-memory key-value cache and event emitter.
// Fully self-contained: no external Redis daemon required for development or production.
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly store = new Map<string, { value: string; expiresAt?: number }>();
  private readonly subscribers = new Map<string, Set<(message: string) => void>>();

  constructor() {
    this.logger.log('RedisService initialized (in-memory fast cache enabled)');
  }

  async get(key: string): Promise<string | null> {
    const item = this.store.get(key);
    if (!item) return null;
    if (item.expiresAt && Date.now() > item.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return item.value;
  }

  async set(key: string, value: string, mode?: string, duration?: number): Promise<'OK'> {
    let expiresAt: number | undefined;
    if (mode === 'EX' && duration) {
      expiresAt = Date.now() + duration * 1000;
    }
    this.store.set(key, { value, expiresAt });
    return 'OK';
  }

  async del(key: string): Promise<number> {
    return this.store.delete(key) ? 1 : 0;
  }

  async publish(channel: string, message: string): Promise<number> {
    const subs = this.subscribers.get(channel);
    if (subs) {
      subs.forEach((cb) => {
        try {
          cb(message);
        } catch (e) {
          this.logger.error(`Error in subscriber callback for channel ${channel}`, e);
        }
      });
      return subs.size;
    }
    return 0;
  }

  subscribe(channel: string, callback: (message: string) => void): void {
    if (!this.subscribers.has(channel)) {
      this.subscribers.set(channel, new Set());
    }
    this.subscribers.get(channel)!.add(callback);
  }

  async cacheJson(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
    await this.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.get(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async disconnect() {
    this.store.clear();
    this.subscribers.clear();
  }

  async onModuleDestroy() {
    await this.disconnect();
  }
}
