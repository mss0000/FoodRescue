// Injectable wrapper around PrismaClient so it participates in Nest's DI + lifecycle hooks.
// Inject into any service: constructor(private prisma: PrismaService) {}
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  // TODO: add a shared transaction helper if repositories start duplicating
  // this.prisma.$transaction(async (tx) => {...}) boilerplate.
}
