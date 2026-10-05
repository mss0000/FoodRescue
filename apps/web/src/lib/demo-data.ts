// ─────────────────────────────────────────────────────────────────────────────
// SharePlate — DEMO FIXTURES
//
// Every value in this file is fabricated for demonstration purposes ONLY.
//
// Rule enforced across the app:
//   demoMode ON  -> screens render from these fixtures and never call the API.
//   demoMode OFF -> screens call the real API and render real database rows.
// No screen may fall back to these fixtures when demo mode is off, because
// demo mode off means "show me what is genuinely stored in the database".
//
// Fixtures are produced by FUNCTIONS rather than module-level constants so that
// every relative timestamp ("expires in 2h", "created 1h ago") is recomputed
// against the current clock each time a screen loads. A demo opened three hours
// later must still show food that has not already expired.
// ─────────────────────────────────────────────────────────────────────────────

const HOUR = 3600000;

/** ISO timestamp `h` hours from now. */
export const inHours = (h: number) => new Date(Date.now() + h * HOUR).toISOString();

/** ISO timestamp `h` hours ago. */
export const hoursAgo = (h: number) => new Date(Date.now() - h * HOUR).toISOString();

/** Demo personas offered on the login page and in the navbar switcher. */
export const DEMO_ACCOUNTS = [
  { role: 'CENTRAL_NGO', email: 'ngo@shareplate.org', name: 'Marcus Sterling (NGO Lead)', emoji: '🏢' },
  { role: 'DONOR', email: 'donor@bistro.com', name: 'Chef Antonio Rossi', emoji: '👨‍🍳' },
  { role: 'REGISTERED_ORGANISATION', email: 'org@sunshine.org', name: 'Sister Mary Teresa', emoji: '🏠' },
  { role: 'VOLUNTEER', email: 'volunteer@rivera.com', name: 'Alex Rivera', emoji: '🚚' },
  { role: 'PUBLIC_USER', email: 'public@user.com', name: 'Elena Gomez', emoji: '🛍️' },
];

/** Where each demo persona lands after sign-in. */
export const DEMO_ROLE_HOME: Record<string, string> = {
  CENTRAL_NGO: '/ngo',
  DONOR: '/donor',
  REGISTERED_ORGANISATION: '/organisation',
  VOLUNTEER: '/volunteer',
  PUBLIC_USER: '/marketplace',
};

/** Compact role list used by the navbar demo switcher. */
export const DEMO_SWITCHER_ROLES = [
  { role: 'DONOR', label: '👨‍🍳 Donor', active: 'bg-brand-500' },
  { role: 'CENTRAL_NGO', label: '🏢 NGO Hub', active: 'bg-brand-500' },
  { role: 'REGISTERED_ORGANISATION', label: '🏠 Org', active: 'bg-brand-500' },
  { role: 'VOLUNTEER', label: '🚚 Volunteer', active: 'bg-brand-500' },
  { role: 'PUBLIC_USER', label: '🛍️ Public', active: 'bg-brand-500' },
];
// ── Notifications ────────────────────────────────────────────────────────────

const DEMO_NOTIFICATIONS: Record<string, any[]> = {
  DONOR: [
    { id: 'demo-notif-d-1', title: 'Donation Accepted', message: 'Your donation "Biryani & Dal" was verified and accepted into NGO inventory.', isRead: false, ago: 0.5 },
    { id: 'demo-notif-d-2', title: 'Allocation Confirmed', message: "45 meals of your donation were allocated to Sunshine Children's Home.", isRead: false, ago: 3 },
    { id: 'demo-notif-d-3', title: 'Impact Report Ready', message: 'Your rescued food reached 45 beneficiaries this cycle.', isRead: true, ago: 20 },
  ],
  CENTRAL_NGO: [
    { id: 'demo-notif-n-1', title: 'Urgent Rescue Alert', message: 'Sandwiches & Wraps (40 meals) expire in under 3 hrs. Allocate immediately!', isRead: false, ago: 0.2 },
    { id: 'demo-notif-n-2', title: 'New Donation Submitted', message: 'Artisan Bakery submitted 35 meals for verification.', isRead: false, ago: 1 },
    { id: 'demo-notif-n-3', title: 'Volunteer Assigned', message: "Alex Rivera accepted the delivery to Sunshine Children's Home.", isRead: true, ago: 4 },
  ],
  REGISTERED_ORGANISATION: [
    { id: 'demo-notif-g-1', title: 'Delivery En Route', message: 'Your food allocation (45 meals) is now in transit with volunteer Alex Rivera.', isRead: false, ago: 0.4 },
    { id: 'demo-notif-g-2', title: 'Requirement Fulfilled', message: 'Your urgent food request for 45 meals has been matched.', isRead: true, ago: 9 },
  ],
  VOLUNTEER: [
    { id: 'demo-notif-v-1', title: 'New Delivery Task', message: "Rescue delivery to Sunshine Children's Home assigned. Pickup at Tech Park Cafe.", isRead: false, ago: 0.6 },
    { id: 'demo-notif-v-2', title: 'Proof of Delivery Verified', message: 'Your POD for the previous run was accepted by the NGO.', isRead: true, ago: 26 },
  ],
  PUBLIC_USER: [
    { id: 'demo-notif-p-1', title: 'Claim Confirmed', message: 'Your reservation for 2 free meals is confirmed. Code: CLAIM-2X9K.', isRead: false, ago: 0.3 },
    { id: 'demo-notif-p-2', title: 'Pickup Window Reminder', message: 'Collect your reserved meals before the pickup window closes.', isRead: true, ago: 11 },
  ],
};

/** Demo notification bell content for a role (empty for unknown roles). */
export const demoNotifications = (role?: string) =>
  (DEMO_NOTIFICATIONS[role || ''] || []).map(({ ago, ...rest }) => ({
    ...rest,
    createdAt: hoursAgo(ago),
  }));

// ── Impact summary ───────────────────────────────────────────────────────────

export const demoImpactSummary = () => ({
  totalFoodDonated: 270,
  totalFoodAccepted: 235,
  totalFoodDistributed: 45,
  totalFoodRemaining: 80,
  totalFoodExpired: 0,
  totalFoodDamaged: 0,
  beneficiariesServed: 45,
  publicFoodClaimed: 2,
  distributionRate: 19.1,
  utilizationRate: 20.0,
  totalDonors: 2,
  totalOrganisations: 2,
  totalVolunteers: 2,
  completedDeliveries: 1,
  co2EmissionsSavedKg: 113,
  waterSavedLiters: 6750,
});
// ── Donor ────────────────────────────────────────────────────────────────────

export const demoDonations = () => [
  {
    id: 'demo-donation-1',
    foodName: 'Cooked Vegetable Biryani & Dal',
    category: 'COOKED_MEALS',
    quantity: 45,
    unit: 'MEALS',
    numberOfServings: 45,
    foodType: 'VEG',
    status: 'AVAILABLE',
    pickupAddress: 'Grand Palace Hotel, Banquet Kitchen, MG Road',
    pickupInstructions: 'Ring the kitchen bell at the service entrance.',
    expiryAt: inHours(5),
    foodHandlingNotes: 'Store in temperature-controlled insulated container below 4C or above 60C.',
    description: 'Freshly cooked vegetable biryani with dal, raita and salad.',
    isUrgent: false,
    createdAt: hoursAgo(2),
  },
  {
    id: 'demo-donation-2',
    foodName: 'Assorted Gourmet Sandwiches & Wraps',
    category: 'SANDWICHES',
    quantity: 80,
    unit: 'MEALS',
    numberOfServings: 80,
    foodType: 'VEG',
    status: 'PARTIALLY_ALLOCATED',
    pickupAddress: 'Tech Park Cafe, Block 4, Whitefield',
    pickupInstructions: 'Collect from the counter before 8 PM.',
    expiryAt: inHours(2),
    foodHandlingNotes: 'Keep chilled below 5C. Clean containers only.',
    description: 'Vegetable club sandwiches, falafel hummus wraps, and grilled paneer rolls.',
    isUrgent: true,
    createdAt: hoursAgo(4),
  },
  {
    id: 'demo-donation-3',
    foodName: 'Artisan Whole Wheat Bread & Baguettes',
    category: 'BAKERY',
    quantity: 15,
    unit: 'LOAVES',
    numberOfServings: 60,
    foodType: 'VEG',
    status: 'DISTRIBUTED',
    pickupAddress: 'Artisan Bakery Depot, Indiranagar',
    pickupInstructions: 'Back gate pickup, ask for the shift supervisor.',
    expiryAt: inHours(-20),
    foodHandlingNotes: 'Store dry in clean covered bins. Keep away from moisture.',
    description: 'Sourdough and whole-wheat loaves baked this morning.',
    isUrgent: false,
    createdAt: hoursAgo(28),
  },
];

/** Single donation lookup for the donor traceability detail screen. */
export const demoDonationById = (id: string) =>
  demoDonations().find((d) => d.id === id) || { ...demoDonations()[1], id };
// ── Central NGO ──────────────────────────────────────────────────────────────

export const demoPendingDonations = () => [
  {
    id: 'demo-donation-3',
    foodName: 'Surplus Pastries & Croissants',
    category: 'BAKERY',
    quantity: 35,
    unit: 'MEALS',
    numberOfServings: 35,
    foodType: 'VEG',
    status: 'PENDING_VERIFICATION',
    pickupAddress: 'Artisan Bakery, Indiranagar',
    pickupInstructions: 'Side counter, 4 PM to 8 PM window.',
    expiryAt: inHours(4),
    foodHandlingNotes: 'Store dry in clean covered bins. Keep away from moisture.',
    description: 'Butter croissants, chocolate danishes, and whole wheat baguettes.',
    createdAt: hoursAgo(1),
  },
  {
    id: 'demo-donation-4',
    foodName: 'Cooked Chapati & Paneer Curry Set',
    category: 'COOKED_MEALS',
    quantity: 60,
    unit: 'MEALS',
    numberOfServings: 60,
    foodType: 'VEG',
    status: 'PENDING_VERIFICATION',
    pickupAddress: 'Spice Route Restaurant, Koramangala',
    pickupInstructions: 'Ask for the kitchen manager at the rear entrance.',
    expiryAt: inHours(3),
    foodHandlingNotes: 'Maintain hot holding above 60C during transfer.',
    description: 'Rotis with paneer curry, dal, and pickled vegetables.',
    createdAt: hoursAgo(0.7),
  },
];

export const demoInventory = () => [
  {
    id: 'demo-inv-1',
    totalQuantity: 45,
    availableQuantity: 45,
    allocatedQuantity: 0,
    deliveredQuantity: 0,
    distributedQuantity: 0,
    remainingQuantity: 45,
    unit: 'MEALS',
    expiryAt: inHours(5),
    status: 'AVAILABLE',
    donation: {
      foodName: 'Cooked Vegetable Biryani & Dal',
      category: 'COOKED_MEALS',
      pickupAddress: 'Grand Palace Hotel, Banquet Kitchen',
    },
  },
  {
    id: 'demo-inv-2',
    totalQuantity: 80,
    availableQuantity: 35,
    allocatedQuantity: 45,
    deliveredQuantity: 45,
    distributedQuantity: 45,
    remainingQuantity: 35,
    unit: 'MEALS',
    expiryAt: inHours(2),
    status: 'PARTIALLY_ALLOCATED',
    donation: {
      foodName: 'Gourmet Sandwiches & Wraps',
      category: 'SANDWICHES',
      pickupAddress: 'Tech Park Cafe, Block 4',
    },
  },
  {
    id: 'demo-inv-3',
    totalQuantity: 120,
    availableQuantity: 0,
    allocatedQuantity: 120,
    deliveredQuantity: 60,
    distributedQuantity: 45,
    remainingQuantity: 0,
    unit: 'MEALS',
    expiryAt: inHours(-6),
    status: 'FULLY_ALLOCATED',
    donation: {
      foodName: 'Seasonal Fruit & Salad Boxes',
      category: 'PRODUCE',
      pickupAddress: 'GreenBasket Wholesalers, Yeshwanthpur',
    },
  },
];
export const demoOrganisations = () => [
  {
    id: 'demo-org-1',
    name: "Sunshine Children's Home",
    orgType: 'ORPHANAGE',
    contactPerson: 'Sister Mary Teresa',
    phone: '+91 94444 33333',
    address: '42 Orchard Road, Bangalore',
    capacity: 65,
    verificationStatus: 'APPROVED',
    beneficiaryGroups: [{ name: 'Orphaned & destitute children', numberOfPeople: 65 }],
  },
  {
    id: 'demo-org-2',
    name: 'Hope Community Shelter',
    orgType: 'SHELTER',
    contactPerson: 'David Kumar',
    phone: '+91 93333 22222',
    address: '88 Station View, Bangalore',
    capacity: 80,
    verificationStatus: 'APPROVED',
    beneficiaryGroups: [{ name: 'Homeless adults & migrant laborers', numberOfPeople: 80 }],
  },
  {
    id: 'demo-org-3',
    name: 'Elderly Care Trust',
    orgType: 'OLD_AGE_HOME',
    contactPerson: 'Dr. Ramesh Rao',
    phone: '+91 92222 11111',
    address: '15 Peace Valley, Bangalore',
    capacity: 40,
    verificationStatus: 'PENDING',
    beneficiaryGroups: [{ name: 'Senior residents', numberOfPeople: 40 }],
  },
];

/** Smart-allocation engine output for a chosen inventory item. */
export const demoAllocationSuggestions = (itemId: string) => [
  {
    organisationId: 'demo-org-1',
    name: "Sunshine Children's Home",
    beneficiaries: 65,
    matchScore: 92,
    reasons: ['Capacity match (65 children)', 'Urgent active food request', 'Compatible food type (Vegetarian)'],
    recommendedQuantity: 45,
    requestId: 'demo-req-1',
    inventoryItemId: itemId,
  },
  {
    organisationId: 'demo-org-2',
    name: 'Hope Community Shelter',
    beneficiaries: 80,
    matchScore: 78,
    reasons: ['Shelter capacity (80 beds)', 'Nearby distribution location'],
    recommendedQuantity: 40,
    inventoryItemId: itemId,
  },
  {
    organisationId: 'demo-org-3',
    name: 'Elderly Care Trust',
    beneficiaries: 40,
    matchScore: 61,
    reasons: ['Awaiting verification', 'Lower priority request queue'],
    recommendedQuantity: 20,
    inventoryItemId: itemId,
  },
];
export const demoDeliveries = () => [
  {
    id: 'demo-delivery-1',
    pickupAddress: 'Tech Park Cafe, Block 4, Whitefield',
    deliveryAddress: "Sunshine Children's Home, MG Road",
    quantityDispatched: 45,
    quantityReceived: null,
    status: 'IN_TRANSIT',
    requiredVolunteers: 1,
    organisation: { name: "Sunshine Children's Home" },
    volunteerAssignments: [
      { volunteer: { user: { name: 'Alex Rivera', phone: '+91 98888 77777' } }, status: 'ACCEPTED' },
    ],
    proofsOfDelivery: [],
  },
  {
    id: 'demo-delivery-2',
    pickupAddress: 'Grand Palace Hotel, Banquet Kitchen',
    deliveryAddress: 'Hope Community Shelter, Station View',
    quantityDispatched: 30,
    quantityReceived: 30,
    status: 'RECEIPT_CONFIRMED',
    requiredVolunteers: 1,
    organisation: { name: 'Hope Community Shelter' },
    volunteerAssignments: [
      { volunteer: { user: { name: 'Priya Sharma', phone: '+91 97777 66666' } }, status: 'COMPLETED' },
    ],
    proofsOfDelivery: [
      { id: 'demo-pod-1', signatureName: 'David Kumar', notes: 'Handed over 30 sealed trays.', createdAt: hoursAgo(5) },
    ],
  },
];

export const demoVolunteers = () => [
  { id: 'demo-vol-1', user: { name: 'Alex Rivera', phone: '+91 98888 77777' }, vehicleType: 'VAN', isAvailable: true },
  { id: 'demo-vol-2', user: { name: 'Priya Sharma', phone: '+91 97777 66666' }, vehicleType: 'SUV', isAvailable: true },
  { id: 'demo-vol-3', user: { name: 'Imran Sheikh', phone: '+91 96666 55555' }, vehicleType: 'BIKE', isAvailable: false },
];

// ── Public marketplace ───────────────────────────────────────────────────────

export const demoPublicListings = () => [
  {
    id: 'demo-listing-1',
    title: 'Prepared Vegetarian Meals (Rice & Curry)',
    category: 'COOKED_MEALS',
    mode: 'FREE',
    pricePerUnit: 0,
    quantityAvailable: 15,
    totalQuantity: 20,
    unit: 'MEALS',
    status: 'ACTIVE',
    availableUntil: inHours(2),
    pickupAddress: 'Hope Central NGO Redistribution Hub, 100ft Road',
    pickupInstructions: 'Bring a clean insulated container. Show your reservation claim code.',
    description: 'Nutritious hot vegetarian meals prepared under hygienic certified kitchen protocols.',
    maxPerUser: 3,
  },
  {
    id: 'demo-listing-2',
    title: 'Artisan Whole Wheat Bread & Baguettes',
    category: 'BAKERY',
    mode: 'LOW_COST',
    pricePerUnit: 25,
    quantityAvailable: 12,
    totalQuantity: 15,
    unit: 'LOAVES',
    status: 'ACTIVE',
    availableUntil: inHours(4),
    pickupAddress: 'Artisan Bakery Depot, Indiranagar',
    pickupInstructions: 'Pick up at the side counter between 4 PM and 8 PM.',
    description: 'Freshly baked artisanal sourdough and whole-wheat loaves at 75% subsidized cost.',
    maxPerUser: 2,
  },
  {
    id: 'demo-listing-3',
    title: 'Seasonal Fruit & Salad Boxes',
    category: 'PRODUCE',
    mode: 'FREE',
    pricePerUnit: 0,
    quantityAvailable: 30,
    totalQuantity: 30,
    unit: 'BOXES',
    status: 'ACTIVE',
    availableUntil: inHours(6),
    pickupAddress: 'GreenBasket Wholesalers, Yeshwanthpur',
    pickupInstructions: 'Show your claim code at the loading gate.',
    description: 'Mixed seasonal fruit boxes, washed and ready for consumption.',
    maxPerUser: 4,
  },
];

export const demoClaims = () => [
  {
    id: 'demo-claim-1',
    quantity: 2,
    mode: 'FREE',
    claimCode: 'CLAIM-2X9K',
    status: 'CONFIRMED',
    listing: demoPublicListings()[0],
    createdAt: hoursAgo(1),
  },
];
// ── Registered organisation ──────────────────────────────────────────────────

export const demoOrgProfile = () => ({
  id: 'demo-org-1',
  name: "Sunshine Children's Home",
  capacity: 65,
  address: '42 Orchard Road, Bangalore',
  verificationStatus: 'APPROVED',
  beneficiaryGroups: [
    { id: 'demo-bg-1', name: 'Primary Dormitory Children', numberOfPeople: 45, dietaryRequirements: 'VEGETARIAN' },
    { id: 'demo-bg-2', name: 'Elder Care Ward', numberOfPeople: 20, dietaryRequirements: 'SOFT_DIET' },
  ],
  allocations: [
    {
      id: 'demo-alloc-1',
      quantity: 45,
      unit: 'MEALS',
      status: 'ALLOCATED',
      inventoryItem: { donation: { foodName: 'Cooked Vegetable Biryani & Dal' } },
      delivery: {
        id: 'demo-delivery-1',
        quantityDispatched: 45,
        quantityReceived: null,
        status: 'IN_TRANSIT',
        pickupAddress: 'Grand Palace Hotel Kitchen',
        deliveryAddress: "Sunshine Children's Home, MG Road",
      },
    },
    {
      id: 'demo-alloc-2',
      quantity: 30,
      unit: 'MEALS',
      status: 'CONFIRMED',
      inventoryItem: { donation: { foodName: 'Assorted Gourmet Sandwiches & Wraps' } },
      delivery: {
        id: 'demo-delivery-2',
        quantityDispatched: 30,
        quantityReceived: 30,
        status: 'RECEIPT_CONFIRMED',
        pickupAddress: 'Tech Park Cafe, Block 4',
        deliveryAddress: "Sunshine Children's Home, MG Road",
      },
    },
  ],
});

export const demoOrgRequests = () => [
  {
    id: 'demo-req-1',
    foodType: 'VEG',
    quantity: 45,
    unit: 'MEALS',
    priority: 'URGENT',
    status: 'FULFILLED',
    specialNotes: 'Require vegetarian meals for 45 primary school kids.',
    createdAt: hoursAgo(8),
  },
  {
    id: 'demo-req-2',
    foodType: 'SOFT_DIET',
    quantity: 20,
    unit: 'MEALS',
    priority: 'HIGH',
    status: 'PENDING',
    specialNotes: 'Soft, easy-to-digest meals for the elder care ward.',
    createdAt: hoursAgo(2),
  },
];

// ── Volunteer ────────────────────────────────────────────────────────────────

export const demoVolunteerProfile = () => ({
  id: 'demo-vol-1',
  user: { name: 'Alex Rivera', phone: '+91 98888 77777' },
  vehicleType: 'VAN',
  vehicleCapacity: '500 kg',
  verificationStatus: 'VERIFIED',
  isAvailable: true,
});

export const demoVolunteerTasks = () => [
  {
    id: 'demo-delivery-1',
    pickupAddress: 'Tech Park Cafe, Block 4, Whitefield',
    deliveryAddress: "Sunshine Children's Home, MG Road",
    quantityDispatched: 45,
    status: 'IN_TRANSIT',
    organisation: { name: "Sunshine Children's Home" },
  },
  {
    id: 'demo-delivery-3',
    pickupAddress: 'Spice Route Restaurant, Koramangala',
    deliveryAddress: 'Hope Community Shelter, Station View',
    quantityDispatched: 25,
    status: 'CREATED',
    organisation: { name: 'Hope Community Shelter' },
  },
];

// ── Traceability ────────────────────────────────────────────────────────────

export const demoTraceability = (donationId: string) => {
  const donation = demoDonationById(donationId);
  const allocated = 45;
  return {
    donation,
    traceabilityMetrics: {
      initialDonatedQuantity: donation.quantity,
      allocatedToOrganisations: allocated,
      confirmedDelivered: allocated,
      finalDistributedMeals: allocated,
      remainingQuantity: Math.max(0, donation.quantity - allocated),
      expiredQuantity: 0,
      damagedQuantity: 0,
    },
  };
};