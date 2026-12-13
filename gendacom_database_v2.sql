-- GendaCom database schema
-- Compatible with MySQL 8+ and MariaDB 10.4+
-- This script creates the database and 26 tables. It does NOT drop existing data.
-- Booking seats are allocated by route segment (boarding stop -> alighting stop).
-- The backend must validate stop order, route ownership, and overlapping seat reservations in a transaction.

CREATE DATABASE IF NOT EXISTS gendacom
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE gendacom;

SET NAMES utf8mb4;

-- 1. ROLES
CREATE TABLE IF NOT EXISTS roles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. USERS
CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  email VARCHAR(190) NULL,
  password_hash VARCHAR(255) NOT NULL,
  status ENUM('active','pending','suspended') NOT NULL DEFAULT 'active',
  phone_verified_at DATETIME NULL,
  email_verified_at DATETIME NULL,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_phone (phone),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. USER_LOCATIONS
-- One preferred/profile location per user. GPS coordinates are optional and must
-- only be collected after the user grants permission.
CREATE TABLE IF NOT EXISTS user_locations (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'Rwanda',
  province VARCHAR(100) NULL,
  district VARCHAR(100) NULL,
  sector VARCHAR(100) NULL,
  cell VARCHAR(100) NULL,
  village VARCHAR(100) NULL,
  address VARCHAR(255) NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  location_source ENUM('manual','gps') NOT NULL DEFAULT 'manual',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_locations_user (user_id),
  KEY idx_user_locations_district (country, province, district),
  CONSTRAINT fk_user_locations_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. STATIONS
CREATE TABLE IF NOT EXISTS stations (
  id CHAR(36) NOT NULL,
  name VARCHAR(150) NOT NULL,
  city VARCHAR(100) NOT NULL,
  district VARCHAR(100) NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'Rwanda',
  address VARCHAR(255) NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_stations_name (name),
  KEY idx_stations_city (city),
  KEY idx_stations_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. AGENCIES
CREATE TABLE IF NOT EXISTS agencies (
  id CHAR(36) NOT NULL,
  name VARCHAR(180) NOT NULL,
  registration_number VARCHAR(100) NULL,
  phone VARCHAR(25) NOT NULL,
  email VARCHAR(190) NULL,
  address VARCHAR(255) NULL,
  status ENUM('pending','approved','rejected','suspended') NOT NULL DEFAULT 'pending',
  created_by CHAR(36) NULL,
  reviewed_by CHAR(36) NULL,
  reviewed_at DATETIME NULL,
  rejection_reason TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_agencies_registration_number (registration_number),
  KEY idx_agencies_status (status),
  CONSTRAINT fk_agencies_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_agencies_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. ADMIN_INVITATIONS
CREATE TABLE IF NOT EXISTS admin_invitations (
  id CHAR(36) NOT NULL,
  agency_id CHAR(36) NOT NULL,
  invited_by CHAR(36) NOT NULL,
  invitee_name VARCHAR(150) NULL,
  invitee_phone VARCHAR(25) NOT NULL,
  invitee_email VARCHAR(190) NULL,
  token_hash VARCHAR(255) NOT NULL,
  status ENUM('pending','accepted','expired','revoked') NOT NULL DEFAULT 'pending',
  expires_at DATETIME NOT NULL,
  accepted_user_id CHAR(36) NULL,
  accepted_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_invitations_token_hash (token_hash),
  KEY idx_admin_invitations_agency (agency_id),
  KEY idx_admin_invitations_status_expiry (status, expires_at),
  CONSTRAINT fk_admin_invitations_agency FOREIGN KEY (agency_id) REFERENCES agencies(id),
  CONSTRAINT fk_admin_invitations_invited_by FOREIGN KEY (invited_by) REFERENCES users(id),
  CONSTRAINT fk_admin_invitations_accepted_user FOREIGN KEY (accepted_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. AGENCY_ADMINS
CREATE TABLE IF NOT EXISTS agency_admins (
  id CHAR(36) NOT NULL,
  agency_id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  assigned_by CHAR(36) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_agency_admins_user (user_id),
  KEY idx_agency_admins_agency_active (agency_id, is_active),
  CONSTRAINT fk_agency_admins_agency FOREIGN KEY (agency_id) REFERENCES agencies(id),
  CONSTRAINT fk_agency_admins_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_agency_admins_assigned_by FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. AGENCY_DOCUMENTS
CREATE TABLE IF NOT EXISTS agency_documents (
  id CHAR(36) NOT NULL,
  agency_id CHAR(36) NOT NULL,
  document_type VARCHAR(100) NOT NULL,
  document_name VARCHAR(180) NOT NULL,
  file_url VARCHAR(500) NOT NULL,
  verification_status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  uploaded_by CHAR(36) NULL,
  reviewed_by CHAR(36) NULL,
  reviewed_at DATETIME NULL,
  review_note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_agency_documents_agency (agency_id),
  KEY idx_agency_documents_status (verification_status),
  CONSTRAINT fk_agency_documents_agency FOREIGN KEY (agency_id) REFERENCES agencies(id),
  CONSTRAINT fk_agency_documents_uploaded_by FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_agency_documents_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. AGENCY_PAYMENT_METHODS
CREATE TABLE IF NOT EXISTS agency_payment_methods (
  id CHAR(36) NOT NULL,
  agency_id CHAR(36) NOT NULL,
  method_type ENUM('mobile_money','bank_transfer','cash','other') NOT NULL,
  provider_name VARCHAR(100) NOT NULL,
  account_name VARCHAR(180) NULL,
  account_number VARCHAR(100) NULL,
  merchant_code VARCHAR(100) NULL,
  instructions TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_agency_payment_methods_agency_active (agency_id, is_active),
  CONSTRAINT fk_agency_payment_methods_agency FOREIGN KEY (agency_id) REFERENCES agencies(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. USER_ROLES
CREATE TABLE IF NOT EXISTS user_roles (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id CHAR(36) NOT NULL,
  role_id INT UNSIGNED NOT NULL,
  assigned_by CHAR(36) NULL,
  assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_roles_user_role (user_id, role_id),
  KEY idx_user_roles_role (role_id),
  CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles(id),
  CONSTRAINT fk_user_roles_assigned_by FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. USER_SESSIONS
CREATE TABLE IF NOT EXISTS user_sessions (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  refresh_token_hash VARCHAR(255) NOT NULL,
  ip_address VARCHAR(45) NULL,
  user_agent TEXT NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_sessions_refresh_hash (refresh_token_hash),
  KEY idx_user_sessions_user_expiry (user_id, expires_at),
  CONSTRAINT fk_user_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. AUTH_TOKENS
CREATE TABLE IF NOT EXISTS auth_tokens (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  token_hash VARCHAR(255) NOT NULL,
  token_type ENUM('email_verification','phone_verification','password_reset','refresh_token') NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_auth_tokens_hash (token_hash),
  KEY idx_auth_tokens_user_type (user_id, token_type),
  KEY idx_auth_tokens_expiry (expires_at),
  CONSTRAINT fk_auth_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. AUDIT_LOGS
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_user_id CHAR(36) NULL,
  action VARCHAR(120) NOT NULL,
  entity_type VARCHAR(100) NOT NULL,
  entity_id CHAR(36) NULL,
  old_values LONGTEXT NULL,
  new_values LONGTEXT NULL,
  ip_address VARCHAR(45) NULL,
  user_agent TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_logs_actor (actor_user_id),
  KEY idx_audit_logs_entity (entity_type, entity_id),
  KEY idx_audit_logs_created (created_at),
  CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  notification_type ENUM('booking','payment','trip','system','general') NOT NULL DEFAULT 'general',
  channel ENUM('in_app','sms','email') NOT NULL DEFAULT 'in_app',
  status ENUM('unread','read','sent','failed') NOT NULL DEFAULT 'unread',
  read_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notifications_user_status (user_id, status),
  KEY idx_notifications_created (created_at),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. BUSES
CREATE TABLE IF NOT EXISTS buses (
  id CHAR(36) NOT NULL,
  agency_id CHAR(36) NOT NULL,
  plate_number VARCHAR(40) NOT NULL,
  bus_name VARCHAR(150) NOT NULL,
  bus_type VARCHAR(80) NOT NULL DEFAULT 'Standard',
  status ENUM('active','inactive','maintenance') NOT NULL DEFAULT 'active',
  created_by CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_buses_plate_number (plate_number),
  KEY idx_buses_agency_status (agency_id, status),
  CONSTRAINT fk_buses_agency FOREIGN KEY (agency_id) REFERENCES agencies(id),
  CONSTRAINT fk_buses_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. BUS_SEATS
CREATE TABLE IF NOT EXISTS bus_seats (
  id CHAR(36) NOT NULL,
  bus_id CHAR(36) NOT NULL,
  seat_number VARCHAR(20) NOT NULL,
  seat_type ENUM('standard','vip','accessible') NOT NULL DEFAULT 'standard',
  seat_row INT UNSIGNED NULL,
  seat_column INT UNSIGNED NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_bus_seats_bus_number (bus_id, seat_number),
  KEY idx_bus_seats_bus_active (bus_id, is_active),
  CONSTRAINT fk_bus_seats_bus FOREIGN KEY (bus_id) REFERENCES buses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. ROUTES
CREATE TABLE IF NOT EXISTS routes (
  id CHAR(36) NOT NULL,
  agency_id CHAR(36) NOT NULL,
  name VARCHAR(180) NOT NULL,
  origin_station_id CHAR(36) NOT NULL,
  destination_station_id CHAR(36) NOT NULL,
  estimated_duration_minutes INT UNSIGNED NULL,
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_by CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_routes_agency_status (agency_id, status),
  KEY idx_routes_origin_destination (origin_station_id, destination_station_id),
  CONSTRAINT fk_routes_agency FOREIGN KEY (agency_id) REFERENCES agencies(id),
  CONSTRAINT fk_routes_origin_station FOREIGN KEY (origin_station_id) REFERENCES stations(id),
  CONSTRAINT fk_routes_destination_station FOREIGN KEY (destination_station_id) REFERENCES stations(id),
  CONSTRAINT fk_routes_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. ROUTE_STOPS
CREATE TABLE IF NOT EXISTS route_stops (
  id CHAR(36) NOT NULL,
  route_id CHAR(36) NOT NULL,
  station_id CHAR(36) NOT NULL,
  stop_order INT UNSIGNED NOT NULL,
  arrival_offset_minutes INT UNSIGNED NULL,
  departure_offset_minutes INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_route_stops_order (route_id, stop_order),
  UNIQUE KEY uq_route_stops_station (route_id, station_id),
  KEY idx_route_stops_station (station_id),
  CONSTRAINT fk_route_stops_route FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE CASCADE,
  CONSTRAINT fk_route_stops_station FOREIGN KEY (station_id) REFERENCES stations(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. TRIPS
CREATE TABLE IF NOT EXISTS trips (
  id CHAR(36) NOT NULL,
  agency_id CHAR(36) NOT NULL,
  route_id CHAR(36) NOT NULL,
  bus_id CHAR(36) NOT NULL,
  departure_at DATETIME NOT NULL,
  arrival_at DATETIME NOT NULL,
  base_price DECIMAL(12,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'RWF',
  status ENUM('scheduled','boarding','departed','completed','cancelled') NOT NULL DEFAULT 'scheduled',
  created_by CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_trips_search (departure_at, status),
  KEY idx_trips_agency (agency_id, departure_at),
  KEY idx_trips_route (route_id),
  KEY idx_trips_bus (bus_id),
  CONSTRAINT fk_trips_agency FOREIGN KEY (agency_id) REFERENCES agencies(id),
  CONSTRAINT fk_trips_route FOREIGN KEY (route_id) REFERENCES routes(id),
  CONSTRAINT fk_trips_bus FOREIGN KEY (bus_id) REFERENCES buses(id),
  CONSTRAINT fk_trips_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. BOOKINGS
CREATE TABLE IF NOT EXISTS bookings (
  id CHAR(36) NOT NULL,
  booking_reference VARCHAR(40) NOT NULL,
  user_id CHAR(36) NOT NULL,
  trip_id CHAR(36) NOT NULL,
  boarding_route_stop_id CHAR(36) NOT NULL,
  alighting_route_stop_id CHAR(36) NOT NULL,
  status ENUM('pending','confirmed','cancelled','expired','completed') NOT NULL DEFAULT 'pending',
  total_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  currency CHAR(3) NOT NULL DEFAULT 'RWF',
  expires_at DATETIME NULL,
  confirmed_at DATETIME NULL,
  cancelled_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_bookings_reference (booking_reference),
  KEY idx_bookings_user_created (user_id, created_at),
  KEY idx_bookings_trip_status (trip_id, status),
  KEY idx_bookings_boarding_stop (boarding_route_stop_id),
  KEY idx_bookings_alighting_stop (alighting_route_stop_id),
  CONSTRAINT fk_bookings_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_bookings_trip FOREIGN KEY (trip_id) REFERENCES trips(id),
  CONSTRAINT fk_bookings_boarding_stop FOREIGN KEY (boarding_route_stop_id) REFERENCES route_stops(id),
  CONSTRAINT fk_bookings_alighting_stop FOREIGN KEY (alighting_route_stop_id) REFERENCES route_stops(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. TRIP_SEATS
-- One inventory row for each physical bus seat on each trip.
-- Do NOT mark this row booked for a whole trip: a seat can be reused on
-- non-overlapping route segments. Segment reservations live in booking_seats.
CREATE TABLE IF NOT EXISTS trip_seats (
  id CHAR(36) NOT NULL,
  trip_id CHAR(36) NOT NULL,
  bus_seat_id CHAR(36) NOT NULL,
  status ENUM('available','blocked') NOT NULL DEFAULT 'available',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_trip_seats_trip_bus_seat (trip_id, bus_seat_id),
  KEY idx_trip_seats_trip_status (trip_id, status),
  CONSTRAINT fk_trip_seats_trip FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE,
  CONSTRAINT fk_trip_seats_bus_seat FOREIGN KEY (bus_seat_id) REFERENCES bus_seats(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 22. BOOKING_SEATS
-- Each reserved seat belongs to a booking and a trip seat. Its occupied route
-- segment is defined by the booking's boarding/alighting route stops.
CREATE TABLE IF NOT EXISTS booking_seats (
  id CHAR(36) NOT NULL,
  booking_id CHAR(36) NOT NULL,
  trip_seat_id CHAR(36) NOT NULL,
  seat_price DECIMAL(12,2) NOT NULL,
  status ENUM('held','booked','cancelled','expired') NOT NULL DEFAULT 'held',
  hold_expires_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_booking_seats_booking_trip_seat (booking_id, trip_seat_id),
  KEY idx_booking_seats_seat_status_expiry (trip_seat_id, status, hold_expires_at),
  KEY idx_booking_seats_booking (booking_id),
  CONSTRAINT fk_booking_seats_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT fk_booking_seats_trip_seat FOREIGN KEY (trip_seat_id) REFERENCES trip_seats(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 23. PAYMENTS
CREATE TABLE IF NOT EXISTS payments (
  id CHAR(36) NOT NULL,
  booking_id CHAR(36) NOT NULL,
  agency_id CHAR(36) NOT NULL,
  agency_payment_method_id CHAR(36) NULL,
  amount DECIMAL(12,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'RWF',
  provider_name VARCHAR(100) NOT NULL,
  provider_reference VARCHAR(180) NULL,
  status ENUM('pending','processing','successful','failed','cancelled','refunded') NOT NULL DEFAULT 'pending',
  transaction_details LONGTEXT NULL,
  paid_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payments_provider_reference (provider_reference),
  KEY idx_payments_booking (booking_id),
  KEY idx_payments_agency_status (agency_id, status),
  CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_payments_agency FOREIGN KEY (agency_id) REFERENCES agencies(id),
  CONSTRAINT fk_payments_method FOREIGN KEY (agency_payment_method_id) REFERENCES agency_payment_methods(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 24. PAYMENT_WEBHOOK_EVENTS
CREATE TABLE IF NOT EXISTS payment_webhook_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  payment_id CHAR(36) NULL,
  provider_name VARCHAR(100) NOT NULL,
  event_id VARCHAR(190) NOT NULL,
  event_type VARCHAR(120) NOT NULL,
  payload LONGTEXT NOT NULL,
  processing_status ENUM('received','processed','failed') NOT NULL DEFAULT 'received',
  processed_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payment_webhook_provider_event (provider_name, event_id),
  KEY idx_payment_webhook_payment (payment_id),
  CONSTRAINT fk_payment_webhook_payment FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 25. REFUNDS
CREATE TABLE IF NOT EXISTS refunds (
  id CHAR(36) NOT NULL,
  payment_id CHAR(36) NOT NULL,
  booking_id CHAR(36) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  reason TEXT NOT NULL,
  status ENUM('requested','approved','rejected','processing','completed','failed') NOT NULL DEFAULT 'requested',
  requested_by CHAR(36) NULL,
  reviewed_by CHAR(36) NULL,
  reviewed_at DATETIME NULL,
  processed_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_refunds_payment (payment_id),
  KEY idx_refunds_booking (booking_id),
  KEY idx_refunds_status (status),
  CONSTRAINT fk_refunds_payment FOREIGN KEY (payment_id) REFERENCES payments(id),
  CONSTRAINT fk_refunds_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_refunds_requested_by FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_refunds_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 26. TICKETS
CREATE TABLE IF NOT EXISTS tickets (
  id CHAR(36) NOT NULL,
  booking_id CHAR(36) NOT NULL,
  booking_seat_id CHAR(36) NOT NULL,
  ticket_number VARCHAR(60) NOT NULL,
  qr_code_data TEXT NOT NULL,
  status ENUM('valid','used','cancelled','expired') NOT NULL DEFAULT 'valid',
  issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  used_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_tickets_ticket_number (ticket_number),
  UNIQUE KEY uq_tickets_booking_seat (booking_seat_id),
  KEY idx_tickets_booking (booking_id),
  KEY idx_tickets_status (status),
  CONSTRAINT fk_tickets_booking FOREIGN KEY (booking_id) REFERENCES bookings(id),
  CONSTRAINT fk_tickets_booking_seat FOREIGN KEY (booking_seat_id) REFERENCES booking_seats(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Initial system roles
INSERT INTO roles (name, description)
VALUES
  ('super_admin', 'Controls and manages the entire GendaCom platform.'),
  ('agency_admin', 'Manages only the agency assigned to this administrator.'),
  ('passenger', 'Can search trips and book bus tickets.')
ON DUPLICATE KEY UPDATE description = VALUES(description);

-- Verify the database and all 26 tables
SHOW TABLES;

-- IMPORTANT BACKEND RULES (these must be implemented in Express transactions):
-- 1. A booking's boarding and alighting stops must belong to the trip's route.
-- 2. boarding stop_order must be less than alighting stop_order.
-- 3. Before holding a seat, lock its trip_seats row with SELECT ... FOR UPDATE.
-- 4. Reject another active reservation for that trip_seat when route segments
--    overlap: existing_board_order < new_alight_order AND
--             new_board_order < existing_alight_order.
-- 5. Treat booking_seats.status='booked' as occupied; treat 'held' as occupied
--    only while hold_expires_at > NOW(). Expire old holds before searching.
-- 6. Validate that trip, bus, and route belong to the same agency.
-- 7. Reject overlapping trips for the same bus (unless the earlier trip has
--    completed or been cancelled), using departure_at < other.arrival_at AND
--    arrival_at > other.departure_at.
