// FR9 — NGO manages registered organisations. FR11 — organisations submit food requests.
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { RegisterOrganisationDto } from './dto/register-organisation.dto';
import { CreateRequirementDto } from './dto/create-requirement.dto';

@Injectable()
export class OrganisationsService {
  constructor(private prisma: PrismaService) {}

  register(ngoId: string, dto: RegisterOrganisationDto) {
    return this.prisma.registeredOrganisation.create({ data: { ngoId, ...dto, status: 'PENDING_VERIFICATION' } });
  }

  async approve(id: string) {
    await this.ensureExists(id);
    return this.prisma.registeredOrganisation.update({ where: { id }, data: { status: 'APPROVED' } });
  }

  async reject(id: string) {
    await this.ensureExists(id);
    return this.prisma.registeredOrganisation.update({ where: { id }, data: { status: 'REJECTED' } });
  }

  async suspend(id: string) {
    await this.ensureExists(id);
    return this.prisma.registeredOrganisation.update({ where: { id }, data: { status: 'SUSPENDED' } });
  }

  list() {
    // TODO: filters (status, orgType, location) + pagination
    return this.prisma.registeredOrganisation.findMany();
  }

  async isApproved(id: string) {
    const org = await this.ensureExists(id);
    return org.status === 'APPROVED'; // BR4 helper — call from allocations.service.ts
  }

  async addRequirement(organisationId: string, dto: CreateRequirementDto) {
    await this.ensureExists(organisationId);
    return this.prisma.organisationRequirement.create({
      data: {
        organisationId,
        foodType: dto.foodType,
        quantity: dto.quantity,
        requiredBy: dto.requiredBy ? new Date(dto.requiredBy) : undefined,
        priority: dto.priority ?? 0,
        specialNotes: dto.specialNotes,
      },
    });
  }

  private async ensureExists(id: string) {
    const org = await this.prisma.registeredOrganisation.findUnique({ where: { id } });
    if (!org) throw new NotFoundException('Organisation not found');
    return org;
  }
}
