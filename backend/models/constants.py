BOOKING_TRACKING_STEPS = [
    "Booking Submitted",
    "Booking Confirmed",
    "Pickup Agent Assigned",
    "Pickup in Progress",
    "Waste Collected",
    "Sent for Recycling",
    "Recycling Completed",
]

TERMINAL_OR_CANCELLED_STATUSES = ["Rejected", "Cancelled"]

ALL_BOOKING_STATUSES = BOOKING_TRACKING_STEPS + TERMINAL_OR_CANCELLED_STATUSES

ALLOWED_ROLES = {"user", "admin", "partner"}

TIME_SLOTS = [
    "09:00 AM - 12:00 PM",
    "10:00 AM - 01:00 PM",
    "02:00 PM - 05:00 PM",
    "04:00 PM - 07:00 PM",
]

REWARD_CATALOG = [
    {
        "id": "tree-sapling-cert",
        "title": "Plant 3 Native Saplings Certificate",
        "points_cost": 150,
        "category": "Environmental Impact",
        "description": "Sponsor 3 native trees planted by our partner NGO with a verified digital certificate.",
    },
    {
        "id": "eco-store-250",
        "title": "EcoStore ₹250 Green Voucher",
        "points_cost": 250,
        "category": "Shopping Voucher",
        "description": "Redeemable on sustainable stationery, solar lamps, and reusable daily essentials.",
    },
    {
        "id": "metro-transit-400",
        "title": "Public Transit Green Credit (₹400)",
        "points_cost": 400,
        "category": "Green Mobility",
        "description": "Receive a ₹400 transit recharge voucher to support low-carbon commuting.",
    },
    {
        "id": "refurb-tech-500",
        "title": "Refurbished Tech ₹500 Discount Pass",
        "points_cost": 500,
        "category": "Circular Electronics",
        "description": "Save ₹500 on certified refurbished laptops, monitors, or accessories.",
    },
]

BADGE_DEFINITIONS = [
    {
        "id": "first_step",
        "name": "First Step Recycler",
        "description": "Completed your first verified e-waste recycling pickup.",
        "metric": "completed_pickups",
        "threshold": 1,
        "icon": "Sprout",
    },
    {
        "id": "eco_starter",
        "name": "Eco Starter (5 kg+)",
        "description": "Recycled at least 5 kg of verified electronic waste.",
        "metric": "recycled_kg",
        "threshold": 5,
        "icon": "Leaf",
    },
    {
        "id": "green_guardian",
        "name": "Green Guardian (15 kg+)",
        "description": "Diverted 15 kg+ of hazardous e-waste from landfills.",
        "metric": "recycled_kg",
        "threshold": 15,
        "icon": "ShieldCheck",
    },
    {
        "id": "zero_waste_champ",
        "name": "Zero-Waste Champion (40 kg+)",
        "description": "Achieved 40 kg+ in verified circular e-waste recovery.",
        "metric": "recycled_kg",
        "threshold": 40,
        "icon": "Award",
    },
    {
        "id": "points_500",
        "name": "EcoPoints Elite (500+ pts)",
        "description": "Earned 500+ total EcoPoints from verified recycling.",
        "metric": "total_earned_points",
        "threshold": 500,
        "icon": "Trophy",
    },
]
