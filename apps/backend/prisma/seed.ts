import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding SharePlate database...');

  // Clean existing data in dependency order
  await prisma.auditLog.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.publicClaim.deleteMany();
  await prisma.publicListing.deleteMany();
  await prisma.distributionRecord.deleteMany();
  await prisma.proofOfDelivery.deleteMany();
  await prisma.deliveryVolunteer.deleteMany();
  await prisma.delivery.deleteMany();
  await prisma.foodAllocation.deleteMany();
  await prisma.foodRequest.deleteMany();
  await prisma.inventoryTransaction.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.donationImage.deleteMany();
  await prisma.donation.deleteMany();
  await prisma.beneficiaryGroup.deleteMany();
  await prisma.registeredOrganisation.deleteMany();
  await prisma.ngoStaffProfile.deleteMany();
  await prisma.volunteerProfile.deleteMany();
  await prisma.publicUserProfile.deleteMany();
  await prisma.donorProfile.deleteMany();
  await prisma.centralNGO.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Central NGO
  const ngo = await prisma.centralNGO.create({
    data: {
      name: 'Hope Central Food Bank',
      address: '100 Food Rescue Blvd, Metro City',
      phone: '+1-800-RESCUE-01',
      email: 'hub@shareplate.org',
    },
  });

  // 2. Users & Profiles
  // Platform Admin
  const adminUser = await prisma.user.create({
    data: {
      name: 'Sarah Jenkins (Admin)',
      email: 'admin@shareplate.org',
      phone: '+1-555-0100',
      passwordHash,
      role: 'PLATFORM_ADMIN',
      status: 'ACTIVE',
    },
  });

  // NGO Admin / Staff
  const ngoUser = await prisma.user.create({
    data: {
      name: 'Marcus Sterling (NGO Lead)',
      email: 'ngo@shareplate.org',
      phone: '+1-555-0101',
      passwordHash,
      role: 'CENTRAL_NGO',
      status: 'ACTIVE',
      ngoStaffProfile: {
        create: {
          ngoId: ngo.id,
          department: 'OPERATIONS',
        },
      },
    },
  });

  // Donor 1: Green Garden Bistro
  const donorUser1 = await prisma.user.create({
    data: {
      name: 'Chef Antonio Rossi',
      email: 'donor@bistro.com',
      phone: '+1-555-0201',
      passwordHash,
      role: 'DONOR',
      status: 'ACTIVE',
      donorProfile: {
        create: {
          organizationName: 'Green Garden Bistro',
          donorType: 'RESTAURANT',
          address: '42 Culinary Ave, Metro City',
          contactPerson: 'Antonio Rossi',
        },
      },
    },
    include: { donorProfile: true },
  });

  // Donor 2: Metro Artisanal Bakery
  const donorUser2 = await prisma.user.create({
    data: {
      name: 'Claire Dupont',
      email: 'donor@bakery.com',
      phone: '+1-555-0202',
      passwordHash,
      role: 'DONOR',
      status: 'ACTIVE',
      donorProfile: {
        create: {
          organizationName: 'Metro Artisanal Bakery',
          donorType: 'BAKERY',
          address: '18 Flour Street, Metro City',
          contactPerson: 'Claire Dupont',
        },
      },
    },
    include: { donorProfile: true },
  });

  // Registered Org 1: Sunshine Children's Home
  const orgUser1 = await prisma.user.create({
    data: {
      name: 'Sister Mary Teresa',
      email: 'org@sunshine.org',
      phone: '+1-555-0301',
      passwordHash,
      role: 'REGISTERED_ORGANISATION',
      status: 'ACTIVE',
      organisation: {
        create: {
          ngoId: ngo.id,
          name: "Sunshine Children's Home",
          orgType: 'ORPHANAGE',
          contactPerson: 'Sister Mary Teresa',
          phone: '+1-555-0301',
          address: '77 Hope Lane, Metro City',
          capacity: 65,
          verificationStatus: 'APPROVED',
        },
      },
    },
    include: { organisation: true },
  });

  // Registered Org 2: St. Jude Community Shelter
  const orgUser2 = await prisma.user.create({
    data: {
      name: 'David Vance',
      email: 'org@stjude.org',
      phone: '+1-555-0302',
      passwordHash,
      role: 'REGISTERED_ORGANISATION',
      status: 'ACTIVE',
      organisation: {
        create: {
          ngoId: ngo.id,
          name: 'St. Jude Community Shelter',
          orgType: 'SHELTER',
          contactPerson: 'David Vance',
          phone: '+1-555-0302',
          address: '12 Harbor Street, Metro City',
          capacity: 90,
          verificationStatus: 'APPROVED',
        },
      },
    },
    include: { organisation: true },
  });

  // Volunteer 1: Alex Rivera (Van driver)
  const volUser1 = await prisma.user.create({
    data: {
      name: 'Alex Rivera',
      email: 'volunteer@rivera.com',
      phone: '+1-555-0401',
      passwordHash,
      role: 'VOLUNTEER',
      status: 'ACTIVE',
      volunteerProfile: {
        create: {
          identificationInfo: 'ID-VOL-88219 (Verified)',
          hasVehicle: true,
          vehicleType: 'VAN',
          vehicleCapacity: '350 kg / 15 boxes',
          verificationStatus: 'VERIFIED',
          isAvailable: true,
        },
      },
    },
    include: { volunteerProfile: true },
  });

  // Volunteer 2: Samira Khan (Car driver)
  const volUser2 = await prisma.user.create({
    data: {
      name: 'Samira Khan',
      email: 'volunteer@samira.com',
      phone: '+1-555-0402',
      passwordHash,
      role: 'VOLUNTEER',
      status: 'ACTIVE',
      volunteerProfile: {
        create: {
          identificationInfo: 'ID-VOL-44102 (Verified)',
          hasVehicle: true,
          vehicleType: 'CAR',
          vehicleCapacity: '120 kg / 6 boxes',
          verificationStatus: 'VERIFIED',
          isAvailable: true,
        },
      },
    },
    include: { volunteerProfile: true },
  });

  // Public User 1: Elena Gomez
  const pubUser1 = await prisma.user.create({
    data: {
      name: 'Elena Gomez',
      email: 'public@user.com',
      phone: '+1-555-0501',
      passwordHash,
      role: 'PUBLIC_USER',
      status: 'ACTIVE',
      publicUserProfile: {
        create: {
          address: '304 Maple Ave, Metro City',
        },
      },
    },
    include: { publicUserProfile: true },
  });

  // 3. Beneficiary Groups managed directly under Registered Organisations
  const benGroup1 = await prisma.beneficiaryGroup.create({
    data: {
      organisationId: orgUser1.organisation!.id,
      name: 'Resident Children & Youth',
      numberOfPeople: 45,
      location: 'Main Dormitory Dining Hall',
      dietaryRequirements: 'VEG & GENERAL',
      notes: 'Balanced wholesome nutrition, 5 children have mild dairy sensitivity.',
    },
  });

  const benGroup2 = await prisma.beneficiaryGroup.create({
    data: {
      organisationId: orgUser2.organisation!.id,
      name: 'Night Shelter Evening Guests',
      numberOfPeople: 60,
      location: 'Ground Floor Community Hall',
      dietaryRequirements: 'GENERAL & HIGH PROTEIN',
      notes: 'Require hot substantial dinner portions.',
    },
  });

  // 4. Food Requests from Organisations
  const req1 = await prisma.foodRequest.create({
    data: {
      organisationId: orgUser1.organisation!.id,
      foodType: 'VEG',
      category: 'BAKERY',
      quantity: 30,
      unit: 'PORTIONS',
      numberOfBeneficiaries: 30,
      requiredBy: new Date(Date.now() + 6 * 3600 * 1000),
      priority: 'HIGH',
      specialNotes: 'Fresh bread or bakery snacks for afternoon youth study session.',
      status: 'FULFILLED',
    },
  });

  const req2 = await prisma.foodRequest.create({
    data: {
      organisationId: orgUser2.organisation!.id,
      foodType: 'NON_VEG',
      category: 'COOKED_MEALS',
      quantity: 60,
      unit: 'MEALS',
      numberOfBeneficiaries: 60,
      requiredBy: new Date(Date.now() + 3 * 3600 * 1000),
      priority: 'URGENT',
      specialNotes: 'Urgent hot dinner needed for shelter intake tonight.',
      status: 'PARTIALLY_FULFILLED',
    },
  });

  // 5. Donations in various lifecycle stages
  // Donation 1: URGENT EXPOSURE — Vegetable Pasta (Expires in 3 hours, Emergency Rescue Mode)
  const donation1 = await prisma.donation.create({
    data: {
      donorId: donorUser1.donorProfile!.id,
      ngoId: ngo.id,
      foodName: 'Fresh Mediterranean Vegetable Pasta Trays',
      category: 'COOKED_MEALS',
      description: 'Warm, freshly prepared penne pasta with zucchini, bell peppers, tomatoes, basil and parmesan cheese.',
      foodType: 'VEG',
      quantity: 80,
      unit: 'MEALS',
      numberOfServings: 80,
      preparedAt: new Date(Date.now() - 2 * 3600 * 1000),
      expiryAt: new Date(Date.now() + 3 * 3600 * 1000), // 3 hours remaining!
      pickupAddress: '42 Culinary Ave, Metro City (Kitchen Back Door)',
      pickupAvailability: 'Immediate pickup requested',
      handlingInstructions: 'Keep warm (>60°C) or refrigerate immediately upon transport',
      notes: 'Prepared for corporate catering buffet with extra batch produced.',
      status: 'ACCEPTED',
      isUrgent: true,
      urgencyLevel: 'URGENT',
      images: {
        create: [
          {
            url: 'https://images.unsplash.com/photo-1621996346565-e3d5d6281290?auto=format&fit=crop&w=800&q=80',
            caption: 'Fresh vegetable penne trays in thermal containers',
          },
        ],
      },
    },
  });

  // Inventory Item for Donation 1
  const inv1 = await prisma.inventoryItem.create({
    data: {
      donationId: donation1.id,
      ngoId: ngo.id,
      totalQuantity: 80,
      availableQuantity: 80,
      allocatedQuantity: 0,
      deliveredQuantity: 0,
      distributedQuantity: 0,
      remainingQuantity: 80,
      unit: 'MEALS',
      expiryAt: donation1.expiryAt,
      status: 'AVAILABLE',
      transactions: {
        create: [
          {
            type: 'RECEIVED',
            quantity: 80,
            unit: 'MEALS',
            note: 'Inspected and accepted into Central NGO inventory by Marcus Sterling',
          },
        ],
      },
    },
  });

  // Donation 2: Artisan Sourdough Bread & Pastries (Split between Org and Public Marketplace!)
  const donation2 = await prisma.donation.create({
    data: {
      donorId: donorUser2.donorProfile!.id,
      ngoId: ngo.id,
      foodName: 'Artisan Sourdough Loaves & Morning Pastries',
      category: 'BAKERY',
      description: 'Freshly baked sourdough boules, multi-grain baguettes, and assorted croissants from today morning bake.',
      foodType: 'VEG',
      quantity: 50,
      unit: 'PORTIONS',
      numberOfServings: 50,
      preparedAt: new Date(Date.now() - 8 * 3600 * 1000),
      expiryAt: new Date(Date.now() + 20 * 3600 * 1000),
      pickupAddress: '18 Flour Street, Metro City',
      pickupAvailability: 'Available until 5:00 PM',
      handlingInstructions: 'Store in dry ambient conditions',
      notes: 'Packed in food-grade bakery boxes.',
      status: 'PARTIALLY_ALLOCATED',
      isUrgent: false,
      urgencyLevel: 'NORMAL',
      images: {
        create: [
          {
            url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
            caption: 'Sourdough loaves and artisanal baguettes',
          },
        ],
      },
    },
  });

  // Inventory Item for Donation 2 (50 total: 30 allocated to Sunshine Org, 20 public marketplace)
  const inv2 = await prisma.inventoryItem.create({
    data: {
      donationId: donation2.id,
      ngoId: ngo.id,
      totalQuantity: 50,
      availableQuantity: 0,
      allocatedQuantity: 30,
      deliveredQuantity: 0,
      distributedQuantity: 0,
      remainingQuantity: 0,
      unit: 'PORTIONS',
      expiryAt: donation2.expiryAt,
      status: 'FULLY_ALLOCATED',
      transactions: {
        create: [
          {
            type: 'RECEIVED',
            quantity: 50,
            unit: 'PORTIONS',
            note: 'Received fresh from Metro Artisanal Bakery',
          },
          {
            type: 'ALLOCATED',
            quantity: 30,
            unit: 'PORTIONS',
            note: 'Allocated to Sunshine Childrens Home against food request',
          },
          {
            type: 'LISTED_PUBLIC',
            quantity: 20,
            unit: 'PORTIONS',
            note: 'Published 20 portions to Public Surplus marketplace as FREE rescue',
          },
        ],
      },
    },
  });

  // Allocation of 30 portions to Sunshine Children's Home
  const alloc2 = await prisma.foodAllocation.create({
    data: {
      inventoryItemId: inv2.id,
      organisationId: orgUser1.organisation!.id,
      requestId: req1.id,
      quantity: 30,
      unit: 'PORTIONS',
      status: 'ALLOCATED',
      matchScore: 96.5,
    },
  });

  // Public Listing for remaining 20 portions
  const publicListing = await prisma.publicListing.create({
    data: {
      inventoryItemId: inv2.id,
      ngoId: ngo.id,
      title: 'Fresh Artisan Sourdough & Baguettes',
      description: 'Delicious crusty artisanal sourdough and fresh baguettes baked today. Great for families and students.',
      category: 'BAKERY',
      mode: 'FREE',
      pricePerUnit: 0,
      quantityAvailable: 18,
      totalQuantity: 20,
      unit: 'PORTIONS',
      availableUntil: new Date(Date.now() + 8 * 3600 * 1000),
      pickupAddress: 'Hope Central Hub, 100 Food Rescue Blvd, Metro City',
      pickupInstructions: 'Present your claim code at Front Desk Window 2 between 2 PM and 6 PM.',
      maxPerUser: 2,
      status: 'ACTIVE',
    },
  });

  // Public Claim: Elena Gomez claimed 2 portions
  await prisma.publicClaim.create({
    data: {
      listingId: publicListing.id,
      publicUserId: pubUser1.publicUserProfile!.id,
      quantity: 2,
      mode: 'FREE',
      totalPrice: 0,
      claimCode: 'CLAIM-FR-8492',
      status: 'RESERVED',
    },
  });

  // Donation 3: Hot Stew & Rice Boxes (Active Delivery in Transit to St. Jude Shelter!)
  const donation3 = await prisma.donation.create({
    data: {
      donorId: donorUser1.donorProfile!.id,
      ngoId: ngo.id,
      foodName: 'Savory Chicken & Rice Hot Lunch Boxes',
      category: 'COOKED_MEALS',
      description: 'Individual packaged hot meals with roasted chicken, spiced basmati rice, and steamed green beans.',
      foodType: 'NON_VEG',
      quantity: 60,
      unit: 'MEALS',
      numberOfServings: 60,
      preparedAt: new Date(Date.now() - 1 * 3600 * 1000),
      expiryAt: new Date(Date.now() + 4 * 3600 * 1000),
      pickupAddress: '42 Culinary Ave, Metro City',
      pickupAvailability: 'Ready now',
      handlingInstructions: 'Keep hot in thermal bags',
      notes: 'Delivered in individual compostable sealed containers.',
      status: 'PICKED_UP',
      isUrgent: true,
      urgencyLevel: 'HIGH',
      images: {
        create: [
          {
            url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
            caption: 'Wholesome packaged lunch boxes',
          },
        ],
      },
    },
  });

  const inv3 = await prisma.inventoryItem.create({
    data: {
      donationId: donation3.id,
      ngoId: ngo.id,
      totalQuantity: 60,
      availableQuantity: 0,
      allocatedQuantity: 60,
      deliveredQuantity: 0,
      distributedQuantity: 0,
      remainingQuantity: 0,
      unit: 'MEALS',
      expiryAt: donation3.expiryAt,
      status: 'FULLY_ALLOCATED',
      transactions: {
        create: [
          {
            type: 'RECEIVED',
            quantity: 60,
            unit: 'MEALS',
            note: 'Donation accepted and fast-tracked for emergency evening shelter intake',
          },
          {
            type: 'ALLOCATED',
            quantity: 60,
            unit: 'MEALS',
            note: 'Allocated 60 meals to St. Jude Shelter against urgent request',
          },
        ],
      },
    },
  });

  const alloc3 = await prisma.foodAllocation.create({
    data: {
      inventoryItemId: inv3.id,
      organisationId: orgUser2.organisation!.id,
      requestId: req2.id,
      quantity: 60,
      unit: 'MEALS',
      status: 'DISPATCHED',
      matchScore: 98.2,
    },
  });

  // Delivery for Donation 3: Active in transit by Alex Rivera!
  const delivery3 = await prisma.delivery.create({
    data: {
      allocationId: alloc3.id,
      organisationId: orgUser2.organisation!.id,
      pickupAddress: '42 Culinary Ave, Metro City',
      deliveryAddress: '12 Harbor Street, Metro City (St. Jude Shelter)',
      requiredVolunteers: 1,
      status: 'IN_TRANSIT',
      quantityDispatched: 60,
      volunteerAssignments: {
        create: [
          {
            volunteerId: volUser1.volunteerProfile!.id,
            status: 'PICKED_UP',
            notes: 'Picked up 60 hot meal boxes in temperature-controlled van containers. En route to shelter.',
            respondedAt: new Date(Date.now() - 30 * 60 * 1000),
          },
        ],
      },
    },
  });

  // Donation 4: Completed Rescue Cycle with full Beneficiary Distribution
  const donation4 = await prisma.donation.create({
    data: {
      donorId: donorUser2.donorProfile!.id,
      ngoId: ngo.id,
      foodName: 'Farm Fresh Organic Apples, Pears & Greens',
      category: 'PRODUCE',
      description: 'Crates of crisp organic apples, fresh pears, and washed spinach from local farm supplier surplus.',
      foodType: 'VEG',
      quantity: 45,
      unit: 'PORTIONS',
      numberOfServings: 45,
      preparedAt: new Date(Date.now() - 24 * 3600 * 1000),
      expiryAt: new Date(Date.now() + 48 * 3600 * 1000),
      pickupAddress: '18 Flour Street, Metro City',
      pickupAvailability: 'Completed',
      handlingInstructions: 'Cool ambient',
      notes: 'Packed in clean wooden crates.',
      status: 'COMPLETED',
      isUrgent: false,
      urgencyLevel: 'NORMAL',
    },
  });

  const inv4 = await prisma.inventoryItem.create({
    data: {
      donationId: donation4.id,
      ngoId: ngo.id,
      totalQuantity: 45,
      availableQuantity: 0,
      allocatedQuantity: 45,
      deliveredQuantity: 45,
      distributedQuantity: 45,
      remainingQuantity: 0,
      unit: 'PORTIONS',
      expiryAt: donation4.expiryAt,
      status: 'DEPLETED',
      transactions: {
        create: [
          { type: 'RECEIVED', quantity: 45, unit: 'PORTIONS', note: 'Batch received' },
          { type: 'ALLOCATED', quantity: 45, unit: 'PORTIONS', note: 'Allocated to Sunshine Home' },
          { type: 'DELIVERED', quantity: 45, unit: 'PORTIONS', note: 'Delivered by volunteer Samira' },
          { type: 'DISTRIBUTED', quantity: 45, unit: 'PORTIONS', note: 'Distributed to 45 resident children' },
        ],
      },
    },
  });

  const alloc4 = await prisma.foodAllocation.create({
    data: {
      inventoryItemId: inv4.id,
      organisationId: orgUser1.organisation!.id,
      quantity: 45,
      unit: 'PORTIONS',
      status: 'CONFIRMED',
      matchScore: 94.0,
    },
  });

  const delivery4 = await prisma.delivery.create({
    data: {
      allocationId: alloc4.id,
      organisationId: orgUser1.organisation!.id,
      pickupAddress: '18 Flour Street, Metro City',
      deliveryAddress: '77 Hope Lane, Metro City',
      requiredVolunteers: 1,
      status: 'COMPLETED',
      quantityDispatched: 45,
      quantityReceived: 45,
      receiptNotes: 'All 45 fruit portions received in fresh pristine condition. Children loved the apples!',
      receiptConfirmedAt: new Date(Date.now() - 5 * 3600 * 1000),
      completedAt: new Date(Date.now() - 5 * 3600 * 1000),
      volunteerAssignments: {
        create: [
          {
            volunteerId: volUser2.volunteerProfile!.id,
            status: 'DELIVERED',
            notes: 'Smooth delivery completed on time.',
            respondedAt: new Date(Date.now() - 8 * 3600 * 1000),
          },
        ],
      },
      proofsOfDelivery: {
        create: [
          {
            uploadedById: volUser2.id,
            fileUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
            notes: 'Received and signed by Sister Mary Teresa at reception desk.',
            signatureName: 'Sister Mary Teresa',
          },
        ],
      },
    },
  });

  // Final Beneficiary Distribution confirmation record
  await prisma.distributionRecord.create({
    data: {
      organisationId: orgUser1.organisation!.id,
      deliveryId: delivery4.id,
      beneficiaryGroupId: benGroup1.id,
      quantityReceived: 45,
      quantityDistributed: 45,
      quantityRemaining: 0,
      quantityDamaged: 0,
      numberOfBeneficiaries: 45,
      distributionNotes: 'Distributed during evening dinner & snack time. 45 children fed healthy fresh produce.',
      distributionTime: new Date(Date.now() - 4 * 3600 * 1000),
    },
  });

  // Donation 5: Awaiting NGO Verification (in review queue)
  await prisma.donation.create({
    data: {
      donorId: donorUser1.donorProfile!.id,
      ngoId: ngo.id,
      foodName: 'Assorted Gourmet Deli Sandwiches & Wraps',
      category: 'COOKED_MEALS',
      description: 'Roasted vegetable wraps, turkey & cheese sandwiches, individually wrapped in parchment paper.',
      foodType: 'NON_VEG',
      quantity: 35,
      unit: 'MEALS',
      numberOfServings: 35,
      preparedAt: new Date(Date.now() - 30 * 60 * 1000),
      expiryAt: new Date(Date.now() + 6 * 3600 * 1000),
      pickupAddress: '42 Culinary Ave, Metro City',
      pickupAvailability: 'Ready from 3:00 PM',
      handlingInstructions: 'Refrigerate until distribution',
      notes: 'Surplus from lunch executive conference.',
      status: 'PENDING_VERIFICATION',
      isUrgent: false,
      urgencyLevel: 'NORMAL',
      images: {
        create: [
          {
            url: 'https://images.unsplash.com/photo-1509722747041-616f39b57569?auto=format&fit=crop&w=800&q=80',
            caption: 'Individually wrapped conference sandwiches',
          },
        ],
      },
    },
  });

  // 6. In-App Notifications for demo
  await prisma.notification.createMany({
    data: [
      {
        userId: donorUser1.id,
        title: 'Donation Accepted!',
        message: 'Your donation "Fresh Mediterranean Vegetable Pasta Trays" (80 meals) was verified and accepted by Hope Central Food Bank.',
        type: 'DONATION_ACCEPTED',
      },
      {
        userId: ngoUser.id,
        title: 'Emergency Rescue Mode: Vegetable Pasta Trays',
        message: 'Donation #1 expires in less than 3 hours! Priority allocation recommended.',
        type: 'URGENT_RESCUE',
      },
      {
        userId: volUser1.id,
        title: 'Active Delivery in Transit',
        message: 'You are currently delivering 60 hot meals to St. Jude Community Shelter.',
        type: 'DELIVERY_ASSIGNED',
      },
      {
        userId: orgUser1.id,
        title: 'Allocation Ready',
        message: '30 portions of Artisan Sourdough have been allocated to Sunshine Childrens Home.',
        type: 'ALLOCATION_CREATED',
      },
      {
        userId: pubUser1.id,
        title: 'Surplus Claim Code: CLAIM-FR-8492',
        message: 'Your free reservation for Artisan Sourdough is confirmed! Pick up at Hope Central Hub by 6:00 PM.',
        type: 'CLAIM_CONFIRMATION',
      },
    ],
  });

  // 7. Audit log sample
  await prisma.auditLog.createMany({
    data: [
      {
        userId: adminUser.id,
        action: 'VERIFIED_ORGANISATION',
        entity: 'RegisteredOrganisation',
        entityId: orgUser1.organisation!.id,
        details: 'Approved Sunshine Childrens Home after non-profit verification.',
      },
      {
        userId: ngoUser.id,
        action: 'VERIFIED_DONATION',
        entity: 'Donation',
        entityId: donation1.id,
        details: 'Verified and accepted 80 meals of fresh pasta into inventory.',
      },
      {
        userId: volUser1.id,
        action: 'CONFIRMED_PICKUP',
        entity: 'Delivery',
        entityId: delivery3.id,
        details: 'Volunteer confirmed pickup of 60 hot meals from Green Garden Bistro.',
      },
    ],
  });

  console.log('SharePlate database successfully seeded with realistic demo data!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
