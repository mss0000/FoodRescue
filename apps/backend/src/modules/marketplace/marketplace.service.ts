// FR14 — publish surplus. FR15 — public claims (free) and orders (paid).
// BR11: public can only see explicitly published food. BR13: reservations/orders must
// never exceed listing.quantity — enforced via transaction below.
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { CreateListingDto } from './dto/create-listing.dto';
import { CreateClaimDto } from './dto/create-claim.dto';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class MarketplaceService {
  constructor(private prisma: PrismaService) {}

  async publish(ngoId: string, dto: CreateListingDto) {
    if (dto.mode === 'LOW_COST' && !dto.pricePerUnit) {
      throw new BadRequestException('pricePerUnit is required for LOW_COST listings'); // BR12
    }

    const listing = await this.prisma.publicListing.create({
      data: {
        inventoryItemId: dto.inventoryItemId,
        ngoId,
        mode: dto.mode,
        pricePerUnit: dto.pricePerUnit,
        quantity: dto.quantity,
        availableUntil: new Date(dto.availableUntil),
        maxPerUser: dto.maxPerUser,
      },
    });

    // TODO: write a LISTED_PUBLIC InventoryTransaction (FR13/BR15)
    // TODO: FR18 — notify interested public users (PUBLIC_LISTING_CREATED)
    return listing;
  }

  browse() {
    // FR19 — TODO: filters (location radius, foodType, availableNow) once geo helpers exist
    return this.prisma.publicListing.findMany({ where: { availableUntil: { gt: new Date() } } });
  }

  async claim(publicUserId: string, dto: CreateClaimDto) {
    return this.prisma.$transaction(async (tx) => {
      const listing = await tx.publicListing.findUnique({ where: { id: dto.listingId } });
      if (!listing) throw new NotFoundException('Listing not found');
      if (listing.mode !== 'FREE') throw new BadRequestException('This listing is not free');

      await this.assertQuantityAvailable(tx, listing, dto.quantity);

      const claim = await tx.publicClaim.create({ data: { listingId: dto.listingId, publicUserId, quantity: dto.quantity } });
      // TODO: write PUBLIC_CLAIMED InventoryTransaction, FR18 notification
      return claim;
    });
  }

  async order(publicUserId: string, dto: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      const listing = await tx.publicListing.findUnique({ where: { id: dto.listingId } });
      if (!listing) throw new NotFoundException('Listing not found');
      if (listing.mode !== 'LOW_COST') throw new BadRequestException('This listing is not for sale');

      await this.assertQuantityAvailable(tx, listing, dto.quantity);

      const totalPrice = Math.round((listing.pricePerUnit ?? 0) * dto.quantity * 100) / 100;
      const order = await tx.publicOrder.create({
        data: { listingId: dto.listingId, publicUserId, quantity: dto.quantity, totalPrice, status: 'PENDING_PAYMENT' },
      });
      // TODO: integrate payment gateway, flip to CONFIRMED on success
      // TODO: write PUBLIC_ORDERED InventoryTransaction, FR18 notification
      return order;
    });
  }

  private async assertQuantityAvailable(tx: any, listing: { id: string; quantity: number }, requested: number) {
    // BR13 — subtract already-claimed/ordered quantity before comparing (SRS FR15 example:
    // Available 20 -> 5 -> 8 -> 7 -> 0).
    const claimed = await tx.publicClaim.aggregate({ where: { listingId: listing.id }, _sum: { quantity: true } });
    const ordered = await tx.publicOrder.aggregate({ where: { listingId: listing.id }, _sum: { quantity: true } });
    const taken = (claimed._sum.quantity ?? 0) + (ordered._sum.quantity ?? 0);
    if (taken + requested > listing.quantity) throw new BadRequestException('Not enough quantity remaining');
  }
}
