-- ==========================================================
-- SharePlate Food Rescue Network Management System
-- Complete Relational MySQL Schema (MySQL 8.0+ compatible)
-- ==========================================================

CREATE DATABASE IF NOT EXISTS shareplate CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE shareplate;

-- Drop tables in reverse dependency order if resetting
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS complaints;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS public_claims;
DROP TABLE IF EXISTS public_listings;
DROP TABLE IF EXISTS distribution_records;
DROP TABLE IF EXISTS proof_of_deliveries;
DROP TABLE IF EXISTS delivery_volunteers;
DROP TABLE IF EXISTS deliveries;
DROP TABLE IF EXISTS food_allocations;
DROP TABLE IF EXISTS food_requests;
DROP TABLE IF EXISTS inventory_transactions;
DROP TABLE IF EXISTS inventory_items;
DROP TABLE IF EXISTS donation_images;
DROP TABLE IF EXISTS donations;
DROP TABLE IF EXISTS beneficiary_groups;
DROP TABLE IF EXISTS registered_organisations;
DROP TABLE IF EXISTS central_ngos;
DROP TABLE IF EXISTS ngo_staff_profiles;
DROP TABLE IF EXISTS public_user_profiles;
DROP TABLE IF EXISTS volunteer_profiles;
DROP TABLE IF EXISTS donor_profiles;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Users table
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(50) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL, -- DONOR, CENTRAL_NGO, REGISTERED_ORGANISATION, VOLUNTEER, PUBLIC_USER, PLATFORM_ADMIN
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, PENDING_VERIFICATION, SUSPENDED
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_email (email),
    INDEX idx_user_role (role)
) ENGINE=InnoDB;

-- 2. Donor Profile
CREATE TABLE donor_profiles (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL UNIQUE,
    organization_name VARCHAR(255),
    donor_type VARCHAR(50) NOT NULL, -- RESTAURANT, SUPERMARKET, HOTEL, CATERER, INDIVIDUAL, EVENT
    address VARCHAR(255),
    contact_person VARCHAR(255),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Central NGO Hub
CREATE TABLE central_ngos (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. NGO Staff Profile
CREATE TABLE ngo_staff_profiles (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL UNIQUE,
    ngo_id VARCHAR(36) NOT NULL,
    department VARCHAR(50), -- OPERATIONS, INVENTORY, LOGISTICS, MANAGEMENT
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (ngo_id) REFERENCES central_ngos(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. Registered Organisations
CREATE TABLE registered_organisations (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) UNIQUE,
    ngo_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    org_type VARCHAR(50) NOT NULL, -- ORPHANAGE, SHELTER, COMMUNITY_CENTRE, CHARITY, SOUP_KITCHEN
    contact_person VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    address VARCHAR(255) NOT NULL,
    license_info VARCHAR(255),
    capacity INT NOT NULL DEFAULT 50,
    accepted_food_types VARCHAR(100) NOT NULL DEFAULT 'VEG,NON_VEG',
    accepted_food_categories VARCHAR(255) NOT NULL DEFAULT 'COOKED_MEALS,BAKERY,PRODUCE,PACKAGED_GOODS,DAIRY,BEVERAGES',
    verification_status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, SUSPENDED
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (ngo_id) REFERENCES central_ngos(id) ON DELETE RESTRICT,
    INDEX idx_org_status (verification_status)
) ENGINE=InnoDB;

-- 6. Beneficiary Groups (Managed directly by Registered Organisation)
CREATE TABLE beneficiary_groups (
    id VARCHAR(36) PRIMARY KEY,
    organisation_id VARCHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    number_of_people INT NOT NULL,
    location VARCHAR(255) NOT NULL,
    dietary_requirements VARCHAR(100),
    notes TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organisation_id) REFERENCES registered_organisations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. Volunteer Profiles
CREATE TABLE volunteer_profiles (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL UNIQUE,
    identification_info VARCHAR(255),
    has_vehicle BOOLEAN NOT NULL DEFAULT FALSE,
    vehicle_type VARCHAR(50), -- CAR, VAN, MOTORCYCLE, BICYCLE, ON_FOOT
    vehicle_capacity VARCHAR(100),
    verification_status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, VERIFIED, REJECTED
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_volunteer_avail (is_available, verification_status)
) ENGINE=InnoDB;

-- 8. Public User Profiles
CREATE TABLE public_user_profiles (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL UNIQUE,
    address VARCHAR(255),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Donations
CREATE TABLE donations (
    id VARCHAR(36) PRIMARY KEY,
    donor_id VARCHAR(36) NOT NULL,
    ngo_id VARCHAR(36) NOT NULL,
    food_name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL, -- COOKED_MEALS, BAKERY, PRODUCE, PACKAGED_GOODS, DAIRY, BEVERAGES
    description TEXT,
    food_type VARCHAR(20) NOT NULL DEFAULT 'VEG', -- VEG, NON_VEG
    quantity DECIMAL(10,2) NOT NULL,
    unit VARCHAR(30) NOT NULL, -- MEALS, PORTIONS, KG, TRAYS, BOXES
    number_of_servings INT NOT NULL DEFAULT 1,
    prepared_at DATETIME,
    expiry_at DATETIME NOT NULL,
    pickup_address VARCHAR(255) NOT NULL,
    pickup_availability VARCHAR(255),
    handling_instructions VARCHAR(255),
    notes TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'SUBMITTED', -- DRAFT, SUBMITTED, PENDING_VERIFICATION, ACCEPTED, REJECTED, AVAILABLE, PARTIALLY_ALLOCATED, FULLY_ALLOCATED, PICKED_UP, DELIVERED, DISTRIBUTED, COMPLETED
    is_urgent BOOLEAN NOT NULL DEFAULT FALSE,
    urgency_level VARCHAR(20) NOT NULL DEFAULT 'NORMAL', -- NORMAL, HIGH, URGENT
    rejection_reason TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (donor_id) REFERENCES donor_profiles(id) ON DELETE RESTRICT,
    FOREIGN KEY (ngo_id) REFERENCES central_ngos(id) ON DELETE RESTRICT,
    INDEX idx_donation_status (status),
    INDEX idx_donation_expiry (expiry_at)
) ENGINE=InnoDB;

-- 10. Donation Images
CREATE TABLE donation_images (
    id VARCHAR(36) PRIMARY KEY,
    donation_id VARCHAR(36) NOT NULL,
    url VARCHAR(500) NOT NULL,
    caption VARCHAR(255),
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (donation_id) REFERENCES donations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 11. Inventory Items (Auto-created when donation is accepted)
CREATE TABLE inventory_items (
    id VARCHAR(36) PRIMARY KEY,
    donation_id VARCHAR(36) NOT NULL UNIQUE,
    ngo_id VARCHAR(36) NOT NULL,
    total_quantity DECIMAL(10,2) NOT NULL,
    available_quantity DECIMAL(10,2) NOT NULL,
    allocated_quantity DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    delivered_quantity DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    distributed_quantity DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    remaining_quantity DECIMAL(10,2) NOT NULL,
    damaged_quantity DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    expired_quantity DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    unit VARCHAR(30) NOT NULL,
    expiry_at DATETIME NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'AVAILABLE', -- AVAILABLE, PARTIALLY_ALLOCATED, FULLY_ALLOCATED, EXPIRED, DEPLETED
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (donation_id) REFERENCES donations(id) ON DELETE RESTRICT,
    FOREIGN KEY (ngo_id) REFERENCES central_ngos(id) ON DELETE RESTRICT,
    INDEX idx_inv_expiry (expiry_at),
    INDEX idx_inv_status (status)
) ENGINE=InnoDB;

-- 12. Inventory Transactions (Immutable audit ledger of every food movement)
CREATE TABLE inventory_transactions (
    id VARCHAR(36) PRIMARY KEY,
    inventory_item_id VARCHAR(36) NOT NULL,
    type VARCHAR(50) NOT NULL, -- RECEIVED, ALLOCATED, ALLOCATION_CANCELLED, DELIVERED, DISTRIBUTED, LISTED_PUBLIC, PUBLIC_CLAIMED, PUBLIC_ORDERED, DAMAGED, EXPIRED, ADJUSTMENT
    quantity DECIMAL(10,2) NOT NULL,
    unit VARCHAR(30),
    note TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE CASCADE,
    INDEX idx_txn_item (inventory_item_id)
) ENGINE=InnoDB;

-- 13. Food Requests by Organisations
CREATE TABLE food_requests (
    id VARCHAR(36) PRIMARY KEY,
    organisation_id VARCHAR(36) NOT NULL,
    inventory_item_id VARCHAR(36),
    food_type VARCHAR(20), -- VEG, NON_VEG
    category VARCHAR(50),
    quantity DECIMAL(10,2) NOT NULL,
    unit VARCHAR(30) NOT NULL DEFAULT 'MEALS',
    number_of_beneficiaries INT NOT NULL DEFAULT 1,
    required_by DATETIME,
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL', -- NORMAL, HIGH, URGENT
    special_notes TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING', -- PENDING, PARTIALLY_FULFILLED, FULFILLED, CANCELLED
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organisation_id) REFERENCES registered_organisations(id) ON DELETE CASCADE,
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE SET NULL,
    INDEX idx_req_inventory (inventory_item_id),
    INDEX idx_req_status (status)
) ENGINE=InnoDB;

-- 14. Allocations
CREATE TABLE food_allocations (
    id VARCHAR(36) PRIMARY KEY,
    inventory_item_id VARCHAR(36) NOT NULL,
    organisation_id VARCHAR(36) NOT NULL,
    request_id VARCHAR(36),
    quantity DECIMAL(10,2) NOT NULL,
    unit VARCHAR(30) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'ALLOCATED', -- ALLOCATED, DISPATCHED, DELIVERED, CONFIRMED, CANCELLED
    match_score DECIMAL(5,2),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE RESTRICT,
    FOREIGN KEY (organisation_id) REFERENCES registered_organisations(id) ON DELETE RESTRICT,
    FOREIGN KEY (request_id) REFERENCES food_requests(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 15. Deliveries
CREATE TABLE deliveries (
    id VARCHAR(36) PRIMARY KEY,
    allocation_id VARCHAR(36) NOT NULL UNIQUE,
    organisation_id VARCHAR(36) NOT NULL,
    pickup_address VARCHAR(255) NOT NULL,
    delivery_address VARCHAR(255) NOT NULL,
    required_volunteers INT NOT NULL DEFAULT 1,
    status VARCHAR(50) NOT NULL DEFAULT 'CREATED', -- CREATED, VOLUNTEERS_REQUESTED, VOLUNTEERS_ASSIGNED, READY_FOR_PICKUP, PICKED_UP, IN_TRANSIT, DELIVERED, RECEIPT_CONFIRMED, COMPLETED, CANCELLED
    quantity_dispatched DECIMAL(10,2) NOT NULL,
    quantity_received DECIMAL(10,2),
    receipt_notes TEXT,
    receipt_confirmed_at DATETIME,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at DATETIME,
    FOREIGN KEY (allocation_id) REFERENCES food_allocations(id) ON DELETE RESTRICT,
    FOREIGN KEY (organisation_id) REFERENCES registered_organisations(id) ON DELETE RESTRICT,
    INDEX idx_delivery_status (status)
) ENGINE=InnoDB;

-- 16. Delivery Volunteers
CREATE TABLE delivery_volunteers (
    id VARCHAR(36) PRIMARY KEY,
    delivery_id VARCHAR(36) NOT NULL,
    volunteer_id VARCHAR(36) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'ASSIGNED', -- ASSIGNED, ACCEPTED, DECLINED, ARRIVED_PICKUP, PICKED_UP, DELIVERED
    notes TEXT,
    assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    responded_at DATETIME,
    FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE,
    FOREIGN KEY (volunteer_id) REFERENCES volunteer_profiles(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 17. Proof of Delivery
CREATE TABLE proof_of_deliveries (
    id VARCHAR(36) PRIMARY KEY,
    delivery_id VARCHAR(36) NOT NULL,
    uploaded_by_id VARCHAR(36),
    file_url VARCHAR(500) NOT NULL,
    notes TEXT,
    signature_name VARCHAR(255),
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 18. Beneficiary Distribution Records
CREATE TABLE distribution_records (
    id VARCHAR(36) PRIMARY KEY,
    organisation_id VARCHAR(36) NOT NULL,
    delivery_id VARCHAR(36) UNIQUE,
    beneficiary_group_id VARCHAR(36),
    quantity_received DECIMAL(10,2) NOT NULL,
    quantity_distributed DECIMAL(10,2) NOT NULL,
    quantity_remaining DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    quantity_damaged DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    number_of_beneficiaries INT NOT NULL,
    distribution_notes TEXT,
    distribution_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organisation_id) REFERENCES registered_organisations(id) ON DELETE RESTRICT,
    FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE SET NULL,
    FOREIGN KEY (beneficiary_group_id) REFERENCES beneficiary_groups(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 19. Public Marketplace Listings
CREATE TABLE public_listings (
    id VARCHAR(36) PRIMARY KEY,
    inventory_item_id VARCHAR(36) NOT NULL UNIQUE,
    ngo_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL,
    mode VARCHAR(20) NOT NULL DEFAULT 'FREE', -- FREE, LOW_COST
    price_per_unit DECIMAL(10,2),
    quantity_available DECIMAL(10,2) NOT NULL,
    total_quantity DECIMAL(10,2) NOT NULL,
    unit VARCHAR(30) NOT NULL,
    available_until DATETIME NOT NULL,
    pickup_address VARCHAR(255) NOT NULL,
    pickup_instructions TEXT,
    max_per_user INT DEFAULT 3,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, EXHAUSTED, EXPIRED, CANCELLED
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE RESTRICT,
    FOREIGN KEY (ngo_id) REFERENCES central_ngos(id) ON DELETE RESTRICT,
    INDEX idx_listing_status (status),
    INDEX idx_listing_mode (mode)
) ENGINE=InnoDB;

-- 20. Public Claims
CREATE TABLE public_claims (
    id VARCHAR(36) PRIMARY KEY,
    listing_id VARCHAR(36) NOT NULL,
    public_user_id VARCHAR(36) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL,
    mode VARCHAR(20) NOT NULL, -- FREE, LOW_COST
    total_price DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    claim_code VARCHAR(30) NOT NULL UNIQUE,
    status VARCHAR(50) NOT NULL DEFAULT 'RESERVED', -- RESERVED, CONFIRMED, PICKED_UP, CANCELLED, EXPIRED
    reserved_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    picked_up_at DATETIME,
    FOREIGN KEY (listing_id) REFERENCES public_listings(id) ON DELETE RESTRICT,
    FOREIGN KEY (public_user_id) REFERENCES public_user_profiles(id) ON DELETE RESTRICT,
    INDEX idx_claim_code (claim_code)
) ENGINE=InnoDB;

-- 21. In-App Notifications
CREATE TABLE notifications (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    link VARCHAR(255),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notif_user (user_id, is_read)
) ENGINE=InnoDB;

-- 22. Complaints
CREATE TABLE complaints (
    id VARCHAR(36) PRIMARY KEY,
    reporter_id VARCHAR(36) NOT NULL,
    target_user_id VARCHAR(36),
    subject VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'OPEN', -- OPEN, INVESTIGATING, RESOLVED, DISMISSED
    admin_notes TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 23. Audit Logs
CREATE TABLE audit_logs (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36),
    action VARCHAR(255) NOT NULL,
    entity VARCHAR(100) NOT NULL,
    entity_id VARCHAR(36) NOT NULL,
    details TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_entity (entity, entity_id)
) ENGINE=InnoDB;
