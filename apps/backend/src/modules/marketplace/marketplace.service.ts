import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../../common/enums';

@Injectable()
export class MarketplaceService {
  constructor(
    private prisma: PrismaService,
    // Optional so the service stays constructible in unit tests that only mock
    // Prisma; publishing must still succeed if notifications are unavailable.
    @Optional() private notifications?: NotificationsService,
  ) {}

  async publishForCurrentNgo(
    data: Parameters<MarketplaceService['publish']>[1],
    publisherUserId?: string,
  ) {
    const ngo = await this.prisma.centralNGO.findFirst({ select: { id: true } });
    if (!ngo) throw new NotFoundException('Central NGO not found');

    return this.publish(ngo.id, data, publisherUserId);
  }

  async publish(ngoId: string, data: {
    inventoryItemId: string;
    title: string;
    description?: string;
    category?: string;
    mode: 'FREE' | 'LOW_COST';
    pricePerUnit?: number;
    quantity: number;
    unit?: string;
    availableUntil: string;
    pickupAddress?: string;
    pickupInstructions?: string;
    maxPerUser?: number;
  }, publisherUserId?: string) {
    if (data.mode === 'LOW_COST' && (!data.pricePerUnit || data.pricePerUnit <= 0)) {
      throw new BadRequestException('pricePerUnit is required and must be > 0 for LOW_COST listings');
    }

    // Defence in depth (DTO also enforces this): publishing a negative quantity
    // would INCREMENT inventory via a `decrement` of a negative value.
    if (!(Number(data.quantity) > 0)) {
      throw new BadRequestException('quantity must be greater than zero');
    }

    const published: any = await this.prisma.$transaction(async (tx) => {
      const item = await tx.inventoryItem.findUnique({
        where: { id: data.inventoryItemId },
        include: { donation: true },
      });

      if (!item) throw new NotFoundException('Inventory item not found');
      if (item.remainingQuantity < data.quantity) {
        throw new BadRequestException(`Cannot publish ${data.quantity} — only ${item.remainingQuantity} ${item.unit} remaining in inventory.`);
      }

      // Check if listing already exists for this item
      const existingListing = await tx.publicListing.findUnique({
        where: { inventoryItemId: data.inventoryItemId },
      });

      if (existingListing) {
        throw new BadRequestException('A public listing already exists for this inventory item');
      }

      // Decrement inventory remaining & available
      await tx.inventoryItem.update({
        where: { id: item.id },
        data: {
          remainingQuantity: { decrement: Number(data.quantity) },
          availableQuantity: { decrement: Number(data.quantity) },
          status: item.remainingQuantity - data.quantity <= 0 ? 'FULLY_ALLOCATED' : 'PARTIALLY_ALLOCATED',
        },
      });

      // Write immutable LISTED_PUBLIC transaction
      await tx.inventoryTransaction.create({
        data: {
          inventoryItemId: item.id,
          type: 'LISTED_PUBLIC',
          quantity: Number(data.quantity),
          unit: item.unit,
          note: `Published to Public Surplus Marketplace as ${data.mode}. Title: "${data.title}"`,
        },
      });

      const listing = await tx.publicListing.create({
        data: {
          inventoryItemId: data.inventoryItemId,
          ngoId,
          title: data.title,
          description: data.description || item.donation.description,
          category: data.category || item.donation.category,
          mode: data.mode,
          pricePerUnit: data.mode === 'LOW_COST' ? Number(data.pricePerUnit) : 0,
          quantityAvailable: Number(data.quantity),
          totalQuantity: Number(data.quantity),
          unit: data.unit || item.unit,
          availableUntil: new Date(data.availableUntil),
          pickupAddress: data.pickupAddress || item.donation.pickupAddress,
          pickupInstructions: data.pickupInstructions || 'Bring your own clean food container and present your claim code.',
          maxPerUser: data.maxPerUser || 3,
          status: 'ACTIVE',
        },
      });

      return listing;
    });

    // Broadcast only after the transaction has COMMITTED. Doing this inside the
    // transaction would risk notifying every user about a listing that then
    // rolled back, leaving phantom "food available" alerts behind.
    await this.broadcastNewListing(published, publisherUserId);

    return published;
  }

  /**
   * A new public listing is relevant to EVERY signed-in actor: public citizens can
   * claim it, NGOs track surplus released from inventory, and donors can see where
   * their food ended up. So the alert is broadcast to all active accounts.
   *
   * The publisher is excluded - they authored the event and already see the result
   * on screen. Suspended accounts are skipped so alerts never reach banned users.
   *
   * Delivery is best-effort: a notification failure must never roll back or block
   * an otherwise valid publish.
   */
  private async broadcastNewListing(listing: any, publisherUserId?: string) {
    if (!this.notifications) return;

    try {
      const users = await this.prisma.user.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true },
      });

      const priceNote =
        listing.mode === 'FREE'
          ? 'Free to claim'
          : `Low cost at ${listing.pricePerUnit} per ${listing.unit}`;

      await this.notifications.notifyMany(
        users.map((u: any) => u.id).filter((id: string) => id !== publisherUserId),
        NotificationType.PUBLIC_LISTING_AVAILABLE,
        `"${listing.title}" - ${listing.quantityAvailable} ${listing.unit} available (${priceNote}). Pickup at ${listing.pickupAddress ?? 'the hub'}.`,
        'New Surplus Food Available',
        `/marketplace/${listing.id}`,
      );
    } catch {
      // Swallow: notifications are advisory and must never fail a publish.
    }
  }

  async browse(query?: { mode?: string; category?: string; search?: string }) {
    const where: any = {
      status: 'ACTIVE',
      quantityAvailable: { gt: 0 },
      availableUntil: { gt: new Date() },
    };

    if (query?.mode) where.mode = query.mode;
    if (query?.category) where.category = query.category;
    if (query?.search) {
      where.OR = [
        { title: { contains: query.search } },
        { description: { contains: query.search } },
      ];
    }

    return this.prisma.publicListing.findMany({
      where,
      include: {
        inventoryItem: { include: { donation: { include: { images: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getById(id: string) {
    const listing = await this.prisma.publicListing.findUnique({
      where: { id },
      include: {
        inventoryItem: { include: { donation: { include: { images: true } } } },
        claims: { include: { publicUser: { include: { user: true } } } },
      },
    });
    if (!listing) throw new NotFoundException('Listing not found');
    return listing;
  }

  async claim(userId: string, data: { listingId: string; quantity: number }) {
    if (data.quantity <= 0) {
      throw new BadRequestException('Claim quantity must be greater than 0');
    }

    return this.prisma.$transaction(async (tx) => {
      // Resolve PublicUserProfile
      let publicUser = await tx.publicUserProfile.findFirst({
        where: { OR: [{ id: userId }, { userId }] },
      });

      if (!publicUser) {
        publicUser = await tx.publicUserProfile.create({
          data: { userId },
        });
      }

      const listing = await tx.publicListing.findUnique({
        where: { id: data.listingId },
        include: { inventoryItem: true },
      });

      if (!listing) throw new NotFoundException('Public listing not found');

      if (listing.status !== 'ACTIVE' || listing.quantityAvailable <= 0) {
        throw new BadRequestException('This surplus food is no longer available');
      }

      if (new Date() > new Date(listing.availableUntil)) {
        await tx.publicListing.update({ where: { id: listing.id }, data: { status: 'EXPIRED' } });
        throw new BadRequestException('This food listing has expired past its pickup deadline');
      }

      if (data.quantity > listing.quantityAvailable) {
        throw new BadRequestException(`Cannot claim ${data.quantity} — only ${listing.quantityAvailable} available`);
      }

      if (listing.maxPerUser && data.quantity > listing.maxPerUser) {
        throw new BadRequestException(`Maximum ${listing.maxPerUser} portions per user allowed for this item`);
      }

      // Generate unique claim code
      const claimCode = `CLAIM-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

      const totalPrice = listing.mode === 'LOW_COST' ? (listing.pricePerUnit || 0) * data.quantity : 0;

      const claim = await tx.publicClaim.create({
        data: {
          listingId: listing.id,
          publicUserId: publicUser.id,
          quantity: Number(data.quantity),
          mode: listing.mode,
          totalPrice,
          claimCode,
          status: 'RESERVED',
          reservedAt: new Date(),
        },
      });

      const newRemaining = listing.quantityAvailable - data.quantity;
      const isExhausted = newRemaining <= 0;

      // Update listing quantity and auto-close if 0
      await tx.publicListing.update({
        where: { id: listing.id },
        data: {
          quantityAvailable: newRemaining,
          status: isExhausted ? 'EXHAUSTED' : 'ACTIVE',
        },
      });

      // Record transaction
      await tx.inventoryTransaction.create({
        data: {
          inventoryItemId: listing.inventoryItemId,
          type: listing.mode === 'FREE' ? 'PUBLIC_CLAIMED' : 'PUBLIC_ORDERED',
          quantity: Number(data.quantity),
          unit: listing.unit,
          note: `Public surplus ${listing.mode === 'FREE' ? 'claimed' : 'ordered'}: Code ${claimCode}. Quantity: ${data.quantity} ${listing.unit}`,
        },
      });

      // Create notification for user
      await tx.notification.create({
        data: {
          userId,
          title: 'Surplus Food Claimed!',
          message: `Your reservation for "${listing.title}" is confirmed! Show claim code ${claimCode} at ${listing.pickupAddress}.`,
          type: 'CLAIM_CONFIRMATION',
        },
      });

      return { claim, claimCode, pickupAddress: listing.pickupAddress, availableUntil: listing.availableUntil };
    });
  }

  async getMyClaims(userId: string) {
    const publicUser = await this.prisma.publicUserProfile.findFirst({
      where: { OR: [{ id: userId }, { userId }] },
    });
    if (!publicUser) return [];

    return this.prisma.publicClaim.findMany({
      where: { publicUserId: publicUser.id },
      include: {
        listing: {
          include: {
            inventoryItem: { include: { donation: { include: { images: true } } } },
          },
        },
      },
      orderBy: { reservedAt: 'desc' },
    });
  }
}
