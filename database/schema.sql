-- Smart E-Waste Recycling and Management System
-- MySQL Database Schema (14 Normalized Tables)

CREATE DATABASE IF NOT EXISTS smart_ewaste_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE smart_ewaste_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS feedback;
DROP TABLE IF EXISTS complaints;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS rewards;
DROP TABLE IF EXISTS dropoff_verifications;
DROP TABLE IF EXISTS dropoff_items;
DROP TABLE IF EXISTS dropoff_bookings;
DROP TABLE IF EXISTS centre_staff;
DROP TABLE IF EXISTS tracking_sessions;
DROP TABLE IF EXISTS agent_locations;
DROP TABLE IF EXISTS e_waste_prices;
DROP TABLE IF EXISTS pickup_status_history;
DROP TABLE IF EXISTS pickup_assignments;
DROP TABLE IF EXISTS pickup_items;
DROP TABLE IF EXISTS pickup_bookings;
DROP TABLE IF EXISTS pickup_agents;
DROP TABLE IF EXISTS recycling_centres;
DROP TABLE IF EXISTS recycling_partners;
DROP TABLE IF EXISTS waste_categories;
DROP TABLE IF EXISTS user_addresses;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- 1. Users Table
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    phone VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin', 'partner', 'centre_staff') NOT NULL DEFAULT 'user',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    avatar_url VARCHAR(255) DEFAULT NULL,
    reset_token VARCHAR(128) DEFAULT NULL,
    reset_token_expires_at DATETIME DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_role (role),
    INDEX idx_users_email (email)
) ENGINE=InnoDB;

-- 2. User Addresses Table
CREATE TABLE user_addresses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    label VARCHAR(60) NOT NULL DEFAULT 'Home',
    address_line1 VARCHAR(255) NOT NULL,
    address_line2 VARCHAR(255) DEFAULT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pin_code VARCHAR(12) NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_addresses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_addresses_user (user_id),
    INDEX idx_addresses_pin (pin_code)
) ENGINE=InnoDB;

-- 3. Waste Categories Table
CREATE TABLE waste_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    slug VARCHAR(120) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    points_per_kg INT NOT NULL DEFAULT 25,
    icon_name VARCHAR(60) NOT NULL DEFAULT 'Cpu',
    sample_products TEXT DEFAULT NULL,
    safe_disposal_guide TEXT DEFAULT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 4. Recycling Partners Table
CREATE TABLE recycling_partners (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    organization_name VARCHAR(180) NOT NULL,
    license_number VARCHAR(100) NOT NULL UNIQUE,
    contact_phone VARCHAR(20) NOT NULL,
    city VARCHAR(100) NOT NULL,
    pin_code VARCHAR(12) NOT NULL,
    verification_status ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
    verified_by INT DEFAULT NULL,
    verified_at DATETIME DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_partners_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_partners_verifier FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_partners_status (verification_status)
) ENGINE=InnoDB;

-- 5. Recycling Centres Table
CREATE TABLE recycling_centres (
    id INT AUTO_INCREMENT PRIMARY KEY,
    partner_id INT DEFAULT NULL,
    name VARCHAR(180) NOT NULL,
    address VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pin_code VARCHAR(12) NOT NULL,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    contact_number VARCHAR(25) NOT NULL,
    email VARCHAR(160) DEFAULT NULL,
    accepted_categories TEXT NOT NULL,
    operating_hours VARCHAR(120) NOT NULL DEFAULT 'Mon-Sat: 9:00 AM - 6:00 PM',
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_centres_partner FOREIGN KEY (partner_id) REFERENCES recycling_partners(id) ON DELETE SET NULL,
    INDEX idx_centres_city (city),
    INDEX idx_centres_pin (pin_code),
    INDEX idx_centres_verified (is_verified)
) ENGINE=InnoDB;

-- 6. Pickup Agents Table
CREATE TABLE pickup_agents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    partner_id INT DEFAULT NULL,
    vehicle_number VARCHAR(40) DEFAULT NULL,
    service_city VARCHAR(100) NOT NULL,
    service_pin_codes VARCHAR(255) NOT NULL,
    availability_status ENUM('available', 'busy', 'offline') NOT NULL DEFAULT 'available',
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_agents_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_agents_partner FOREIGN KEY (partner_id) REFERENCES recycling_partners(id) ON DELETE SET NULL,
    INDEX idx_agents_city (service_city),
    INDEX idx_agents_availability (availability_status)
) ENGINE=InnoDB;

-- 7. Pickup Bookings Table
CREATE TABLE pickup_bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_code VARCHAR(32) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    address_id INT DEFAULT NULL,
    collection_method ENUM('doorstep_pickup', 'self_dropoff') NOT NULL DEFAULT 'doorstep_pickup',
    pickup_address_snapshot TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    pin_code VARCHAR(12) NOT NULL,
    pickup_date DATE NOT NULL,
    time_slot VARCHAR(60) NOT NULL,
    instructions TEXT DEFAULT NULL,
    status ENUM(
        'Booking Submitted',
        'Booking Confirmed',
        'Pickup Agent Assigned',
        'Pickup in Progress',
        'Waste Collected',
        'Sent for Recycling',
        'Recycling Completed',
        'Rejected',
        'Cancelled'
    ) NOT NULL DEFAULT 'Booking Submitted',
    estimated_total_weight_kg DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
    actual_collected_weight_kg DECIMAL(8, 2) DEFAULT NULL,
    estimated_pickup_date DATE DEFAULT NULL,
    collection_proof_url VARCHAR(255) DEFAULT NULL,
    points_awarded INT NOT NULL DEFAULT 0,
    points_credited BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_bookings_address FOREIGN KEY (address_id) REFERENCES user_addresses(id) ON DELETE SET NULL,
    INDEX idx_bookings_code (booking_code),
    INDEX idx_bookings_user (user_id),
    INDEX idx_bookings_status (status),
    INDEX idx_bookings_date (pickup_date)
) ENGINE=InnoDB;

CREATE TABLE e_waste_prices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT NOT NULL,
    minimum_rate_per_kg DECIMAL(10, 2) NOT NULL,
    maximum_indicative_rate_per_kg DECIMAL(10, 2) DEFAULT NULL,
    effective_from TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    effective_to TIMESTAMP NULL DEFAULT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_by INT DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_prices_category FOREIGN KEY (category_id) REFERENCES waste_categories(id) ON DELETE CASCADE,
    CONSTRAINT fk_prices_admin FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_prices_category_active (category_id, is_active)
) ENGINE=InnoDB;

CREATE TABLE agent_locations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    agent_id INT NOT NULL,
    booking_id INT DEFAULT NULL,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    accuracy_meters DECIMAL(8, 2) DEFAULT NULL,
    heading DECIMAL(6, 2) DEFAULT NULL,
    speed_kmh DECIMAL(8, 2) DEFAULT NULL,
    recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_locations_agent FOREIGN KEY (agent_id) REFERENCES pickup_agents(id) ON DELETE CASCADE,
    CONSTRAINT fk_locations_booking FOREIGN KEY (booking_id) REFERENCES pickup_bookings(id) ON DELETE CASCADE,
    INDEX idx_locations_booking_time (booking_id, recorded_at)
) ENGINE=InnoDB;

CREATE TABLE tracking_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL UNIQUE,
    agent_id INT NOT NULL,
    started_at TIMESTAMP NULL DEFAULT NULL,
    ended_at TIMESTAMP NULL DEFAULT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_tracking_booking FOREIGN KEY (booking_id) REFERENCES pickup_bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_tracking_agent FOREIGN KEY (agent_id) REFERENCES pickup_agents(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE centre_staff (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    centre_id INT NOT NULL,
    job_title VARCHAR(100) DEFAULT 'Collection Centre Staff',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_centre_staff_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_centre_staff_centre FOREIGN KEY (centre_id) REFERENCES recycling_centres(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE dropoff_bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_code VARCHAR(32) NOT NULL UNIQUE,
    user_id INT NOT NULL,
    centre_id INT NOT NULL,
    pickup_date DATE NOT NULL,
    time_slot VARCHAR(60) NOT NULL,
    status ENUM('Booking Submitted','Booking Confirmed','Waste Received','Recycling Completed','Rejected','Cancelled') NOT NULL DEFAULT 'Booking Submitted',
    estimated_total_weight_kg DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
    actual_collected_weight_kg DECIMAL(8, 2) DEFAULT NULL,
    estimated_minimum_value DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    final_assessed_value DECIMAL(10, 2) DEFAULT NULL,
    qr_token VARCHAR(128) NOT NULL UNIQUE,
    notes TEXT DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_dropoff_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_dropoff_centre FOREIGN KEY (centre_id) REFERENCES recycling_centres(id) ON DELETE CASCADE,
    INDEX idx_dropoff_centre_date (centre_id, pickup_date),
    INDEX idx_dropoff_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE dropoff_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    dropoff_id INT NOT NULL,
    category_id INT NOT NULL,
    product_name VARCHAR(180) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    approx_weight_kg DECIMAL(8, 2) NOT NULL DEFAULT 0.50,
    accepted_quantity INT DEFAULT NULL,
    rejected_quantity INT DEFAULT NULL,
    CONSTRAINT fk_dropoff_items_booking FOREIGN KEY (dropoff_id) REFERENCES dropoff_bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_dropoff_items_category FOREIGN KEY (category_id) REFERENCES waste_categories(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE dropoff_verifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    dropoff_id INT NOT NULL,
    staff_id INT NOT NULL,
    actual_weight_kg DECIMAL(8, 2) NOT NULL,
    final_assessed_value DECIMAL(10, 2) DEFAULT NULL,
    accepted_items TEXT DEFAULT NULL,
    rejected_items TEXT DEFAULT NULL,
    adjustment_explanation TEXT DEFAULT NULL,
    collection_proof_url VARCHAR(255) DEFAULT NULL,
    verified_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_dropoff_verification_booking FOREIGN KEY (dropoff_id) REFERENCES dropoff_bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_dropoff_verification_staff FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. Pickup Items Table
CREATE TABLE pickup_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    category_id INT NOT NULL,
    product_type VARCHAR(120) NOT NULL,
    product_name VARCHAR(180) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    approx_weight_kg DECIMAL(8, 2) NOT NULL DEFAULT 0.50,
    image_url VARCHAR(255) DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_items_booking FOREIGN KEY (booking_id) REFERENCES pickup_bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_items_category FOREIGN KEY (category_id) REFERENCES waste_categories(id) ON DELETE RESTRICT,
    INDEX idx_items_booking (booking_id)
) ENGINE=InnoDB;

-- 9. Pickup Assignments Table
CREATE TABLE pickup_assignments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL UNIQUE,
    agent_id INT NOT NULL,
    assigned_by INT DEFAULT NULL,
    assignment_status ENUM('assigned', 'accepted', 'in_progress', 'completed', 'declined') NOT NULL DEFAULT 'assigned',
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    accepted_at DATETIME DEFAULT NULL,
    completed_at DATETIME DEFAULT NULL,
    agent_notes TEXT DEFAULT NULL,
    CONSTRAINT fk_assignments_booking FOREIGN KEY (booking_id) REFERENCES pickup_bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_assignments_agent FOREIGN KEY (agent_id) REFERENCES pickup_agents(id) ON DELETE CASCADE,
    CONSTRAINT fk_assignments_admin FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_assignments_agent (agent_id)
) ENGINE=InnoDB;

-- 10. Pickup Status History Table
CREATE TABLE pickup_status_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    status VARCHAR(60) NOT NULL,
    remarks TEXT DEFAULT NULL,
    updated_by INT DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_history_booking FOREIGN KEY (booking_id) REFERENCES pickup_bookings(id) ON DELETE CASCADE,
    CONSTRAINT fk_history_user FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_history_booking (booking_id)
) ENGINE=InnoDB;

-- 11. Rewards Table
CREATE TABLE rewards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    booking_id INT DEFAULT NULL,
    transaction_type ENUM('earned', 'redeemed', 'bonus') NOT NULL,
    points INT NOT NULL,
    description VARCHAR(255) NOT NULL,
    reward_item VARCHAR(120) DEFAULT NULL,
    status ENUM('credited', 'redeemed', 'cancelled') NOT NULL DEFAULT 'credited',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rewards_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_rewards_booking FOREIGN KEY (booking_id) REFERENCES pickup_bookings(id) ON DELETE SET NULL,
    INDEX idx_rewards_user (user_id),
    INDEX idx_rewards_type (transaction_type)
) ENGINE=InnoDB;

-- 12. Notifications Table
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    booking_id INT DEFAULT NULL,
    type ENUM(
        'booking_confirmation',
        'pickup_approval',
        'agent_assignment',
        'pickup_reminder',
        'collection_completion',
        'points_credited',
        'system'
    ) NOT NULL DEFAULT 'system',
    title VARCHAR(160) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_notifications_booking FOREIGN KEY (booking_id) REFERENCES pickup_bookings(id) ON DELETE CASCADE,
    INDEX idx_notifications_user_read (user_id, is_read)
) ENGINE=InnoDB;

-- 13. Complaints Table
CREATE TABLE complaints (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    booking_id INT DEFAULT NULL,
    subject VARCHAR(180) NOT NULL,
    category VARCHAR(80) NOT NULL DEFAULT 'General',
    description TEXT NOT NULL,
    status ENUM('open', 'in_review', 'resolved', 'closed') NOT NULL DEFAULT 'open',
    admin_response TEXT DEFAULT NULL,
    resolved_by INT DEFAULT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_complaints_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_complaints_booking FOREIGN KEY (booking_id) REFERENCES pickup_bookings(id) ON DELETE SET NULL,
    CONSTRAINT fk_complaints_resolver FOREIGN KEY (resolved_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_complaints_status (status)
) ENGINE=InnoDB;

-- 14. Feedback Table
CREATE TABLE feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    booking_id INT DEFAULT NULL,
    rating TINYINT NOT NULL,
    comment TEXT NOT NULL,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_feedback_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_feedback_booking FOREIGN KEY (booking_id) REFERENCES pickup_bookings(id) ON DELETE SET NULL,
    CONSTRAINT chk_feedback_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;
