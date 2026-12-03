-- Smart E-Waste Recycling and Management System
-- Seed Data for Demonstration & Development
-- Demo Credentials:
--   Admin:   admin@ecorecycle.in   / Admin@123
--   Partner: partner@ecorecycle.in / Partner@123
--   User:    aarav@example.com     / User@123
--   Staff:   staff@ecorecycle.in   / Staff@123

USE smart_ewaste_db;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE feedback;
TRUNCATE TABLE complaints;
TRUNCATE TABLE notifications;
TRUNCATE TABLE rewards;
TRUNCATE TABLE dropoff_verifications;
TRUNCATE TABLE dropoff_items;
TRUNCATE TABLE dropoff_bookings;
TRUNCATE TABLE centre_staff;
TRUNCATE TABLE tracking_sessions;
TRUNCATE TABLE agent_locations;
TRUNCATE TABLE e_waste_prices;
TRUNCATE TABLE pickup_status_history;
TRUNCATE TABLE pickup_assignments;
TRUNCATE TABLE pickup_items;
TRUNCATE TABLE pickup_bookings;
TRUNCATE TABLE pickup_agents;
TRUNCATE TABLE recycling_centres;
TRUNCATE TABLE recycling_partners;
TRUNCATE TABLE waste_categories;
TRUNCATE TABLE user_addresses;
TRUNCATE TABLE users;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Users
INSERT INTO users (id, full_name, email, phone, password_hash, role, is_active) VALUES
(1, 'Vikram Sharma', 'admin@ecorecycle.in', '+91-9876500001', 'pbkdf2:sha256:600000$lMw8PJx6w2xYMahS$05213fdb86442ced75bdeaba6b32eedcb9d4e9c5d565213f144d7962740c5c1a', 'admin', TRUE),
(2, 'GreenGrid Logistics (Arjun Rao)', 'partner@ecorecycle.in', '+91-9876500002', 'pbkdf2:sha256:600000$vPCxU5kYUtEDrNcm$ce3cdad5df46c1646b63475e0d3be8f30b37d3caac9255cc1f596ed2b1f44342', 'partner', TRUE),
(3, 'EcoHaul Partners (Kiran Patel)', 'agent2@ecorecycle.in', '+91-9876500003', 'pbkdf2:sha256:600000$vPCxU5kYUtEDrNcm$ce3cdad5df46c1646b63475e0d3be8f30b37d3caac9255cc1f596ed2b1f44342', 'partner', TRUE),
(4, 'UrbanRecover Hub (Neha Verma)', 'pendingpartner@ecorecycle.in', '+91-9876500004', 'pbkdf2:sha256:600000$vPCxU5kYUtEDrNcm$ce3cdad5df46c1646b63475e0d3be8f30b37d3caac9255cc1f596ed2b1f44342', 'partner', TRUE),
(5, 'Aarav Menon', 'aarav@example.com', '+91-9845011122', 'pbkdf2:sha256:600000$eSBWLwVj2Jhde8JS$20f94c956ce91624e586825d2b2617a4ab85a90d07026781973c347ce7c23bda', 'user', TRUE),
(6, 'Priya Nair', 'priya@example.com', '+91-9820022233', 'pbkdf2:sha256:600000$eSBWLwVj2Jhde8JS$20f94c956ce91624e586825d2b2617a4ab85a90d07026781973c347ce7c23bda', 'user', TRUE),
(7, 'Rohan Deshmukh', 'rohan@example.com', '+91-9811133344', 'pbkdf2:sha256:600000$eSBWLwVj2Jhde8JS$20f94c956ce91624e586825d2b2617a4ab85a90d07026781973c347ce7c23bda', 'user', TRUE),
(8, 'Meera Iyer', 'meera@example.com', '+91-9840044455', 'pbkdf2:sha256:600000$eSBWLwVj2Jhde8JS$20f94c956ce91624e586825d2b2617a4ab85a90d07026781973c347ce7c23bda', 'user', TRUE),
(9, 'Nisha Rao', 'staff@ecorecycle.in', '+91-9876500010', 'pbkdf2:sha256:600000$ERfC4hvbDvpHvMY7$f3a8c9cff7714707a60c7e3f38404b51c1831676d11469df1ae5717f6cd75f96', 'centre_staff', TRUE);

-- 2. User Addresses
INSERT INTO user_addresses (id, user_id, label, address_line1, address_line2, city, state, pin_code, is_default) VALUES
(1, 5, 'Home', '42 Greenways Enclave, Indiranagar 100ft Rd', 'Near Metro Station', 'Bengaluru', 'Karnataka', '560038', TRUE),
(2, 5, 'Office', 'TechPark Tower B, Outer Ring Road', 'Bellandur', 'Bengaluru', 'Karnataka', '560103', FALSE),
(3, 6, 'Home', '18 Sea Breeze Apartments, Bandra West', 'Pali Hill', 'Mumbai', 'Maharashtra', '400050', TRUE),
(4, 7, 'Home', '74 Lotus Vihar, Jubilee Hills', 'Road No. 36', 'Hyderabad', 'Telangana', '500033', TRUE),
(5, 8, 'Home', '109 Cedar Street, Adyar', 'Gandhi Nagar', 'Chennai', 'Tamil Nadu', '600020', TRUE);

-- 3. Waste Categories (All 8 Required Categories)
INSERT INTO waste_categories (id, name, slug, description, points_per_kg, icon_name, sample_products, safe_disposal_guide) VALUES
(1, 'Computers and laptops', 'computers-and-laptops', 'Desktops, laptops, servers, motherboards, RAM modules, and hard drives.', 40, 'Laptop', 'Laptop, Desktop PC, MacBook, Server Blade, Hard Drive', 'Back up and wipe personal data securely. Remove swollen batteries separately and never crush storage drives in household trash.'),
(2, 'Mobile phones and tablets', 'mobile-phones-and-tablets', 'Smartphones, feature phones, iPads, Android tablets, and e-readers.', 60, 'Smartphone', 'Smartphone, Tablet, iPad, E-Reader, Smartwatch', 'Perform a factory reset and remove SIM/SD cards before handoff. Keep lithium-ion batteries intact inside the chassis.'),
(3, 'Batteries and chargers', 'batteries-and-chargers', 'Lithium-ion packs, UPS batteries, power banks, adapters, and USB cables.', 35, 'BatteryCharging', 'Power Bank, Laptop Charger, UPS Battery, AA/AAA Rechargeable, Adapter', 'Tape exposed battery terminals with non-conductive tape and store in a dry container away from heat or sharp metal.'),
(4, 'TVs and monitors', 'tvs-and-monitors', 'LED/LCD/OLED televisions, CRT displays, computer monitors, and projectors.', 30, 'Monitor', 'LED TV, Computer Monitor, Smart TV, Projector, LCD Display', 'Handle display glass carefully to avoid mercury or phosphor dust exposure. Keep upright during pickup.'),
(5, 'Printers and keyboards', 'printers-and-keyboards', 'Inkjet/laser printers, scanners, keyboards, mice, routers, and modems.', 25, 'Printer', 'Laser Printer, Inkjet Printer, Mechanical Keyboard, Wi-Fi Router, Scanner', 'Remove loose toner or ink cartridges and seal them in a zip bag to prevent leaks during transit.'),
(6, 'Refrigerators', 'refrigerators', 'Single-door, double-door refrigerators, mini-fridges, and deep freezers.', 20, 'Refrigerator', 'Double-Door Fridge, Mini Fridge, Deep Freezer, Wine Cooler', 'Defrost and empty the unit 24 hours prior to pickup. Do not puncture cooling coils containing refrigerants.'),
(7, 'Washing machines', 'washing-machines', 'Front-load, top-load, semi-automatic washing machines and dryers.', 20, 'WashingMachine', 'Front-Load Washer, Top-Load Washer, Clothes Dryer, Spin Tub', 'Disconnect water inlet and drain hoses completely and secure the power cord before the agent arrives.'),
(8, 'Other electronic equipment', 'other-electronic-equipment', 'Microwaves, mixers, speakers, cameras, gaming consoles, and smart home devices.', 25, 'Cpu', 'Microwave Oven, Gaming Console, DSLR Camera, Bluetooth Speaker, Set-Top Box', 'Bundle loose cables separately and remove disposable dry cells before scheduling collection.');

-- 3a. Minimum and indicative category prices (INR/kg)
INSERT INTO e_waste_prices (category_id, minimum_rate_per_kg, maximum_indicative_rate_per_kg, is_active, updated_by) VALUES
(1, 80.00, 180.00, TRUE, 1),
(2, 120.00, 260.00, TRUE, 1),
(3, 95.00, 220.00, TRUE, 1),
(4, 55.00, 140.00, TRUE, 1),
(5, 45.00, 110.00, TRUE, 1),
(6, 35.00, 90.00, TRUE, 1),
(7, 40.00, 100.00, TRUE, 1),
(8, 50.00, 125.00, TRUE, 1);

-- 4. Recycling Partners
INSERT INTO recycling_partners (id, user_id, organization_name, license_number, contact_phone, city, pin_code, verification_status, verified_by, verified_at) VALUES
(1, 2, 'GreenGrid Certified E-Recyclers Pvt Ltd', 'CPCB-EW-2026-KA01', '+91-9876500002', 'Bengaluru', '560038', 'verified', 1, '2026-09-15 10:30:00'),
(2, 3, 'EcoHaul Circular Recovery Systems', 'CPCB-EW-2026-MH04', '+91-9876500003', 'Mumbai', '400050', 'verified', 1, '2026-09-20 14:15:00'),
(3, 4, 'UrbanRecover Hub Ventures', 'CPCB-EW-2026-TS09', '+91-9876500004', 'Hyderabad', '500033', 'pending', NULL, NULL);

-- 5. Recycling Centres (6 Verified Authorized Centres + 1 Unverified Pending Centre)
INSERT INTO recycling_centres (id, partner_id, name, address, city, state, pin_code, latitude, longitude, contact_number, email, accepted_categories, operating_hours, is_verified) VALUES
(1, 1, 'GreenGrid Indiranagar E-Waste Hub', '128, 12th Main Road, HAL 2nd Stage, Indiranagar', 'Bengaluru', 'Karnataka', '560038', 12.9718915, 77.6411545, '+91-80-41234567', 'blr.indiranagar@greengrid.in', '["Computers and laptops","Mobile phones and tablets","Batteries and chargers","Printers and keyboards","Other electronic equipment"]', 'Mon-Sat: 9:00 AM - 7:00 PM', TRUE),
(2, 1, 'GreenGrid Electronic City Processing Facility', 'Plot 44, KIADB Industrial Area, Phase 1, Electronic City', 'Bengaluru', 'Karnataka', '560100', 12.8452145, 77.6601695, '+91-80-41234599', 'blr.ecity@greengrid.in', '["Computers and laptops","TVs and monitors","Refrigerators","Washing machines","Other electronic equipment"]', 'Mon-Sat: 8:30 AM - 6:00 PM', TRUE),
(3, 2, 'EcoHaul Bandra Collection & Sorting Centre', 'Plot 19, Linking Road Annexe, Bandra West', 'Mumbai', 'Maharashtra', '400050', 19.0606917, 72.8362497, '+91-22-26401122', 'mumbai@ecohaul.in', '["Computers and laptops","Mobile phones and tablets","Batteries and chargers","TVs and monitors","Printers and keyboards"]', 'Mon-Sat: 9:30 AM - 6:30 PM', TRUE),
(4, 2, 'EcoHaul Navi Mumbai Recovery Plant', 'D-210, TTC Industrial Area, Turbhe, Navi Mumbai', 'Mumbai', 'Maharashtra', '400705', 19.0760900, 73.0168600, '+91-22-27612233', 'turbhe@ecohaul.in', '["Computers and laptops","TVs and monitors","Refrigerators","Washing machines","Other electronic equipment"]', 'Mon-Fri: 9:00 AM - 6:00 PM', TRUE),
(5, 1, 'Deccan Zero-Waste Authorized Drop-Off', 'Plot 7, Cyber Towers Road, Madhapur', 'Hyderabad', 'Telangana', '500081', 17.4482929, 78.3914851, '+91-40-23118899', 'hyd@greengrid.in', '["Computers and laptops","Mobile phones and tablets","Batteries and chargers","Printers and keyboards","Other electronic equipment"]', 'Mon-Sat: 9:00 AM - 6:30 PM', TRUE),
(6, 2, 'Capital GreenTech Recycling Point', 'B-15, Okhla Industrial Area Phase II', 'New Delhi', 'Delhi', '110020', 28.5355161, 77.2731772, '+91-11-40559900', 'delhi@ecohaul.in', '["Computers and laptops","Mobile phones and tablets","Batteries and chargers","TVs and monitors","Refrigerators","Washing machines"]', 'Mon-Sat: 9:00 AM - 6:00 PM', TRUE),
(7, 3, 'UrbanRecover Unverified Pilot Depot', '88 Industrial Lane, Uppal', 'Hyderabad', 'Telangana', '500039', 17.4057900, 78.5591100, '+91-40-29990011', 'pilot@urbanrecover.in', '["Other electronic equipment"]', 'Mon-Fri: 10:00 AM - 5:00 PM', FALSE);

-- 5a. Collection Centre Staff
INSERT INTO centre_staff (user_id, centre_id, job_title, is_active) VALUES
(9, 1, 'Collection Centre Manager', TRUE);

-- 6. Pickup Agents
INSERT INTO pickup_agents (id, user_id, partner_id, vehicle_number, service_city, service_pin_codes, availability_status, is_verified) VALUES
(1, 2, 1, 'KA-03-EV-4821', 'Bengaluru', '560038,560100,560103,560001,560034', 'available', TRUE),
(2, 3, 2, 'MH-02-EV-9045', 'Mumbai', '400050,400051,400052,400705', 'available', TRUE);

-- 7. Pickup Bookings (spanning realistic historical months for Chart.js analytics)
INSERT INTO pickup_bookings (id, booking_code, user_id, address_id, pickup_address_snapshot, city, pin_code, pickup_date, time_slot, instructions, status, estimated_total_weight_kg, actual_collected_weight_kg, estimated_pickup_date, points_awarded, points_credited, created_at) VALUES
(1, 'EW-2026-1001', 5, 1, '42 Greenways Enclave, Indiranagar 100ft Rd, Near Metro Station, Bengaluru, Karnataka - 560038', 'Bengaluru', '560038', '2026-09-12', '10:00 AM - 01:00 PM', 'Call on arrival at main gate.', 'Recycling Completed', 6.50, 7.20, '2026-09-12', 288, TRUE, '2026-09-10 09:15:00'),
(2, 'EW-2026-1002', 6, 3, '18 Sea Breeze Apartments, Bandra West, Pali Hill, Mumbai, Maharashtra - 400050', 'Mumbai', '400050', '2026-10-08', '02:00 PM - 05:00 PM', 'Security desk has gate pass.', 'Recycling Completed', 18.00, 19.50, '2026-10-08', 585, TRUE, '2026-10-05 11:20:00'),
(3, 'EW-2026-1003', 5, 2, 'TechPark Tower B, Outer Ring Road, Bellandur, Bengaluru, Karnataka - 560103', 'Bengaluru', '560103', '2026-11-14', '10:00 AM - 01:00 PM', 'Reception pickup counter.', 'Recycling Completed', 4.20, 4.50, '2026-11-14', 270, TRUE, '2026-11-11 14:40:00'),
(4, 'EW-2026-1004', 7, 4, '74 Lotus Vihar, Jubilee Hills, Road No. 36, Hyderabad, Telangana - 500033', 'Hyderabad', '500033', '2026-11-22', '09:00 AM - 12:00 PM', 'Two old office printers packed in boxes.', 'Recycling Completed', 12.00, 11.50, '2026-11-22', 288, TRUE, '2026-11-19 16:05:00'),
(5, 'EW-2026-1005', 5, 1, '42 Greenways Enclave, Indiranagar 100ft Rd, Near Metro Station, Bengaluru, Karnataka - 560038', 'Bengaluru', '560038', '2026-12-05', '10:00 AM - 01:00 PM', 'Includes one swollen power bank taped safely.', 'Pickup in Progress', 3.40, NULL, '2026-12-05', 0, FALSE, '2026-12-01 10:00:00'),
(6, 'EW-2026-1006', 6, 3, '18 Sea Breeze Apartments, Bandra West, Pali Hill, Mumbai, Maharashtra - 400050', 'Mumbai', '400050', '2026-12-07', '02:00 PM - 05:00 PM', 'Old front-load washing machine on ground floor.', 'Pickup Agent Assigned', 42.00, NULL, '2026-12-07', 0, FALSE, '2026-12-02 09:30:00'),
(7, 'EW-2026-1007', 8, 5, '109 Cedar Street, Adyar, Gandhi Nagar, Chennai, Tamil Nadu - 600020', 'Chennai', '600020', '2026-12-09', '10:00 AM - 01:00 PM', 'Please bring carry bag for small cables.', 'Booking Submitted', 2.80, NULL, '2026-12-09', 0, FALSE, '2026-12-02 18:10:00');

-- 8. Pickup Items
INSERT INTO pickup_items (booking_id, category_id, product_type, product_name, quantity, approx_weight_kg) VALUES
(1, 1, 'Laptop', 'Dell Inspiron 15 (2018)', 2, 5.00),
(1, 3, 'Charger', 'Laptop Power Adapters & Cables', 3, 1.50),
(2, 4, 'Television', 'Sony Bravia 40-inch LED TV', 1, 14.00),
(2, 5, 'Printer', 'HP DeskJet All-in-One', 1, 4.00),
(3, 2, 'Smartphone', 'Unused Corporate Android Phones', 6, 1.80),
(3, 2, 'Tablet', 'Samsung Galaxy Tab A', 4, 2.40),
(4, 5, 'Printer', 'Canon LaserShot Office Printers', 2, 12.00),
(5, 3, 'Power Bank', 'Mi 20000mAh Power Banks & Chargers', 4, 1.40),
(5, 8, 'Router', 'TP-Link Dual Band Router & Speakers', 2, 2.00),
(6, 7, 'Washing Machine', 'IFB Senator Front Load Washer', 1, 42.00),
(7, 1, 'Motherboard & RAM', 'Decommissioned PC Components', 2, 2.80);

-- 9. Pickup Assignments
INSERT INTO pickup_assignments (booking_id, agent_id, assigned_by, assignment_status, assigned_at, accepted_at, completed_at, agent_notes) VALUES
(1, 1, 1, 'completed', '2026-09-11 09:00:00', '2026-09-11 09:30:00', '2026-09-12 11:45:00', 'Collected and weighed on site.'),
(2, 2, 1, 'completed', '2026-10-06 10:00:00', '2026-10-06 10:20:00', '2026-10-08 15:30:00', 'Safely wrapped display panel.'),
(3, 1, 1, 'completed', '2026-11-12 08:45:00', '2026-11-12 09:10:00', '2026-11-14 11:15:00', 'Devices factory-reset verified.'),
(4, 1, 1, 'completed', '2026-11-20 11:00:00', '2026-11-20 12:00:00', '2026-11-22 10:40:00', 'Cartridges sealed properly.'),
(5, 1, 1, 'in_progress', '2026-12-02 09:00:00', '2026-12-02 09:20:00', NULL, 'En route for Indiranagar morning route.'),
(6, 2, 1, 'assigned', '2026-12-02 15:00:00', NULL, NULL, 'Heavy appliance van scheduled.');

-- 10. Pickup Status History
INSERT INTO pickup_status_history (booking_id, status, remarks, updated_by, created_at) VALUES
(1, 'Booking Submitted', 'Pickup request submitted by customer.', 5, '2026-09-10 09:15:00'),
(1, 'Booking Confirmed', 'Request verified and approved by admin.', 1, '2026-09-10 14:00:00'),
(1, 'Pickup Agent Assigned', 'Assigned to GreenGrid Logistics (Arjun Rao).', 1, '2026-09-11 09:00:00'),
(1, 'Pickup in Progress', 'Agent en route to pickup address.', 2, '2026-09-12 10:15:00'),
(1, 'Waste Collected', 'Collected 7.20 kg of e-waste.', 2, '2026-09-12 11:45:00'),
(1, 'Sent for Recycling', 'Dispatched to GreenGrid Indiranagar E-Waste Hub.', 2, '2026-09-12 16:00:00'),
(1, 'Recycling Completed', 'Verified recycling completed and reward points credited.', 1, '2026-09-14 12:00:00'),

(5, 'Booking Submitted', 'Pickup request submitted by customer.', 5, '2026-12-01 10:00:00'),
(5, 'Booking Confirmed', 'Approved for doorstep collection.', 1, '2026-12-01 13:15:00'),
(5, 'Pickup Agent Assigned', 'Assigned to GreenGrid Logistics (Arjun Rao).', 1, '2026-12-02 09:00:00'),
(5, 'Pickup in Progress', 'Agent accepted and started pickup trip.', 2, '2026-12-03 08:30:00'),

(6, 'Booking Submitted', 'Pickup request submitted by customer.', 6, '2026-12-02 09:30:00'),
(6, 'Booking Confirmed', 'Approved heavy appliance pickup.', 1, '2026-12-02 14:00:00'),
(6, 'Pickup Agent Assigned', 'Assigned to EcoHaul Partners (Kiran Patel).', 1, '2026-12-02 15:00:00'),

(7, 'Booking Submitted', 'Pickup request submitted by customer.', 8, '2026-12-02 18:10:00');

-- 11. Rewards (Only credited for verified 'Recycling Completed' bookings)
INSERT INTO rewards (user_id, booking_id, transaction_type, points, description, reward_item, status, created_at) VALUES
(5, 1, 'earned', 288, 'Verified recycling for booking EW-2026-1001 (7.20 kg)', NULL, 'credited', '2026-09-14 12:00:00'),
(6, 2, 'earned', 585, 'Verified recycling for booking EW-2026-1002 (19.50 kg)', NULL, 'credited', '2026-10-10 15:00:00'),
(5, 3, 'earned', 270, 'Verified recycling for booking EW-2026-1003 (4.50 kg)', NULL, 'credited', '2026-11-16 11:30:00'),
(7, 4, 'earned', 288, 'Verified recycling for booking EW-2026-1004 (11.50 kg)', NULL, 'credited', '2026-11-24 10:00:00'),
(5, NULL, 'redeemed', 150, 'Redeemed for Plant 3 Native Saplings Certificate', 'Tree Plantation Certificate', 'redeemed', '2026-11-20 17:00:00');

-- 12. Notifications
INSERT INTO notifications (user_id, booking_id, type, title, message, is_read, created_at) VALUES
(5, 1, 'points_credited', 'Reward Points Credited', '288 EcoPoints have been credited for verified recycling of booking EW-2026-1001.', TRUE, '2026-09-14 12:00:00'),
(5, 3, 'collection_completion', 'Recycling Completed', 'Your e-waste for booking EW-2026-1003 has been safely recycled at an authorized facility.', TRUE, '2026-11-16 11:30:00'),
(5, 5, 'agent_assignment', 'Pickup Agent Assigned', 'GreenGrid Logistics (Arjun Rao) has been assigned to your booking EW-2026-1005.', FALSE, '2026-12-02 09:00:00'),
(5, 5, 'pickup_reminder', 'Upcoming Doorstep Pickup', 'Reminder: Your pickup EW-2026-1005 is in progress for 10:00 AM - 01:00 PM.', FALSE, '2026-12-03 08:30:00'),
(6, 6, 'pickup_approval', 'Pickup Approved & Assigned', 'Your booking EW-2026-1006 is confirmed and assigned to EcoHaul Partners.', FALSE, '2026-12-02 15:00:00');

-- 13. Complaints
INSERT INTO complaints (user_id, booking_id, subject, category, description, status, admin_response, resolved_by) VALUES
(5, 1, 'Updated weight confirmation request', 'Weight & Points', 'Could you confirm the final weighed reading for the two Dell laptops?', 'resolved', 'Verified scale receipt from GreenGrid Hub: 7.20 kg recorded and 288 EcoPoints credited.', 1),
(6, 6, 'Need evening slot adjustment', 'Scheduling', 'Is it possible for the pickup van to arrive closer to 4:00 PM?', 'open', NULL, NULL);

-- 14. Feedback (Testimonials on Home Page)
INSERT INTO feedback (user_id, booking_id, rating, comment, is_featured) VALUES
(5, 1, 5, 'Super smooth doorstep pickup in Indiranagar. The agent weighed my old laptops transparently and I received EcoPoints right after recycling verification.', TRUE),
(6, 2, 5, 'Finally a trustworthy way to dispose of an old LED TV and printer without worrying about landfill dumping. Live tracking kept me updated at every stage.', TRUE),
(7, 4, 5, 'Our office cleared two heavy printers effortlessly. Knowing only CPCB-verified centres handle our e-waste gives real peace of mind.', TRUE);
