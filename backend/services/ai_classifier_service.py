from PIL import Image, ImageStat

CATEGORY_KNOWLEDGE_BASE = [
    {
        "category_name": "Computers and laptops",
        "keywords": ["laptop", "macbook", "notebook", "desktop", "pc", "computer", "cpu", "motherboard", "server", "harddrive", "ssd", "ram"],
        "detected_product": "Laptop / Desktop Computing Equipment",
        "reuse_options": [
            "Donate working devices to local schools, NGOs, or digital literacy labs after wiping storage.",
            "Repurpose older desktops as a home NAS, media server, or lightweight Linux workstation.",
            "Salvage working RAM, SSDs, and cooling fans for upgrades.",
        ],
        "repair_or_recycle": "Repair or Upgrade Recommended if under 6 years old (SSD/RAM upgrade extends life by 3+ years). Recycle via certified e-waste handler if motherboard or display is damaged.",
        "safe_disposal": "Back up important data and perform a cryptographic wipe or remove the storage drive before handoff. Never discard lithium laptop batteries in general waste.",
        "points_per_kg": 40,
    },
    {
        "category_name": "Mobile phones and tablets",
        "keywords": ["phone", "mobile", "smartphone", "iphone", "android", "tablet", "ipad", "kindle", "watch", "smartwatch"],
        "detected_product": "Smartphone / Tablet / Portable Smart Device",
        "reuse_options": [
            "Trade in through certified refurbishment programs or pass down to family members.",
            "Repurpose an old phone as a dedicated dashcam, baby monitor, or offline music player.",
        ],
        "repair_or_recycle": "Repair Recommended for cracked screens or degraded batteries on devices under 4 years old; otherwise Recycle to recover gold, cobalt, and rare-earth metals.",
        "safe_disposal": "Remove SIM and microSD cards, sign out of cloud accounts (iCloud/Google FRP), and factory reset. Keep swollen batteries undisturbed inside the casing for agent handling.",
        "points_per_kg": 60,
    },
    {
        "category_name": "Batteries and chargers",
        "keywords": ["battery", "charger", "adapter", "powerbank", "power_bank", "ups", "cable", "cord", "cell", "lithium"],
        "detected_product": "Battery Pack / Power Adapter / Charging Accessory",
        "reuse_options": [
            "Keep working OEM USB-C/PD chargers as travel spares instead of buying new ones.",
            "Donate compatible working adapters to community repair cafes.",
        ],
        "repair_or_recycle": "Recycle Immediately if cables are frayed, adapters overheat, or battery cells show swelling/leakage. Do not attempt DIY battery repairs.",
        "safe_disposal": "Insulate exposed metal terminals with electrical tape, store in a cool dry box, and keep away from flammable materials to prevent thermal runaway.",
        "points_per_kg": 35,
    },
    {
        "category_name": "TVs and monitors",
        "keywords": ["tv", "television", "monitor", "display", "screen", "lcd", "led", "oled", "crt", "projector"],
        "detected_product": "Television / Computer Monitor / Display Panel",
        "reuse_options": [
            "Use a spare HDMI monitor as a secondary productivity screen or CCTV display.",
            "Donate functional flat-screen TVs to hostels, clinics, or community centres.",
        ],
        "repair_or_recycle": "Repair backlight or power-supply board if screen panel is intact. Recycle immediately if the panel is cracked or uses older CRT/CCFL mercury lamps.",
        "safe_disposal": "Never shatter display glass—older LCD backlights and CRTs contain mercury, lead, and phosphors. Keep upright during doorstep collection.",
        "points_per_kg": 30,
    },
    {
        "category_name": "Printers and keyboards",
        "keywords": ["printer", "scanner", "keyboard", "mouse", "router", "modem", "peripheral", "xerox", "toner"],
        "detected_product": "Printer / Input Peripheral / Networking Hardware",
        "reuse_options": [
            "Mechanical keyboards and laser printers often outlast PCs and can be cleaned for reuse.",
            "Older Wi-Fi routers can serve as wired access points or range extenders.",
        ],
        "repair_or_recycle": "Repair roller jams or replace power cords on laser printers; Recycle low-cost inkjets with clogged printheads.",
        "safe_disposal": "Remove ink or toner cartridges and place them in sealed bags to prevent fine carbon dust or ink spills in transit.",
        "points_per_kg": 25,
    },
    {
        "category_name": "Refrigerators",
        "keywords": ["fridge", "refrigerator", "freezer", "cooler", "chiller"],
        "detected_product": "Refrigerator / Cooling Appliance",
        "reuse_options": [
            "Working older units can be serviced and donated to community kitchens or shelters.",
        ],
        "repair_or_recycle": "Recycle if older than 10 years—modern inverter units consume up to 45% less electricity, and certified plants capture refrigerant gases safely.",
        "safe_disposal": "Defrost and empty 24 hours before pickup. Never cut or puncture compressor tubing, as refrigerants and insulating foams require closed-loop recovery.",
        "points_per_kg": 20,
    },
    {
        "category_name": "Washing machines",
        "keywords": ["washer", "washing", "laundry", "dryer", "spin"],
        "detected_product": "Washing Machine / Laundry Appliance",
        "reuse_options": [
            "Reusable stainless steel drums and motors can be refurbished by appliance technicians.",
        ],
        "repair_or_recycle": "Repair if only the drain pump, belt, or inlet valve failed; Recycle when main bearings or control boards fail on older machines.",
        "safe_disposal": "Turn off water valves, drain residual water from hoses, and tape the power cord to the back panel prior to collection.",
        "points_per_kg": 20,
    },
    {
        "category_name": "Other electronic equipment",
        "keywords": ["microwave", "oven", "speaker", "camera", "dslr", "console", "playstation", "xbox", "mixer", "blender", "fan", "iron", "audio"],
        "detected_product": "Consumer Appliance / Audio-Visual Equipment",
        "reuse_options": [
            "Working cameras, speakers, and gaming consoles retain strong resale or donation value.",
        ],
        "repair_or_recycle": "Repair modular audio gear and small appliances; Recycle units with burnt heating elements or sealed PCBs.",
        "safe_disposal": "Remove disposable dry batteries, coil attached power cables neatly, and book a certified pickup rather than using municipal bins.",
        "points_per_kg": 25,
    },
]


def analyze_ewaste_image(file_storage, hint_text=""):
    """
    AI-Ready Demo Classification Service.
    Explicitly runs a deterministic heuristic + image-metadata analyzer (NOT a trained neural network)
    so the architecture is ready to swap in a real CV/LLM model without misleading users.
    """
    filename = (file_storage.filename or "").lower()
    combined_text = f"{filename} {hint_text.lower()}".strip()

    file_storage.stream.seek(0)
    with Image.open(file_storage.stream) as img:
        width, height = img.size
        img_format = img.format or "IMAGE"
        rgb = img.convert("RGB").resize((64, 64))
        stat = ImageStat.Stat(rgb)
        avg_r, avg_g, avg_b = [round(v, 1) for v in stat.mean[:3]]
    file_storage.stream.seek(0)

    aspect_ratio = round(width / max(height, 1), 2)

    # 1. Keyword match from filename or user product hint
    matched = None
    match_reason = ""
    for entry in CATEGORY_KNOWLEDGE_BASE:
        hits = [kw for kw in entry["keywords"] if kw in combined_text]
        if hits:
            matched = entry
            match_reason = f"Matched visual/context hint keywords ({', '.join(hits[:3])}) with image dimensions {width}x{height}px."
            break

    # 2. Fallback heuristic using image aspect ratio & brightness when filename is generic (e.g. IMG_1234.jpg)
    if not matched:
        if aspect_ratio >= 1.45:
            matched = CATEGORY_KNOWLEDGE_BASE[3]  # TVs and monitors
            match_reason = f"Wide landscape framing ({width}x{height}, ratio {aspect_ratio}) matches display/monitor profile in demo heuristic."
        elif aspect_ratio <= 0.72:
            matched = CATEGORY_KNOWLEDGE_BASE[1]  # Mobile phones and tablets
            match_reason = f"Portrait framing ({width}x{height}, ratio {aspect_ratio}) matches handheld mobile/tablet profile in demo heuristic."
        elif avg_r > 180 and avg_g > 180 and avg_b > 180:
            matched = CATEGORY_KNOWLEDGE_BASE[5]  # Refrigerators / white appliances
            match_reason = f"High-luminance appliance surface profile (RGB {avg_r}/{avg_g}/{avg_b}) matched in demo heuristic."
        else:
            matched = CATEGORY_KNOWLEDGE_BASE[0]  # Computers and laptops
            match_reason = f"Standard electronic chassis framing ({width}x{height}, ratio {aspect_ratio}) matched computing equipment profile."

    return {
        "is_demo_model": True,
        "classification_mode": "Demo Classification System (AI-Ready Rule + Image Metadata Heuristics)",
        "disclaimer": (
            "Demo Mode Notice: No external machine-learning vision model is currently loaded. "
            "Results are generated using local image metadata inspection and keyword heuristics, "
            "ready for drop-in ML model integration."
        ),
        "identified_category": matched["category_name"],
        "recommended_recycling_category": matched["category_name"],
        "detected_product_type": matched["detected_product"],
        "estimated_points_per_kg": matched["points_per_kg"],
        "reuse_options": matched["reuse_options"],
        "repair_or_recycle_suggestion": matched["repair_or_recycle"],
        "safe_disposal_methods": matched["safe_disposal"],
        "analysis_details": {
            "image_resolution": f"{width} x {height} px",
            "format": img_format,
            "aspect_ratio": aspect_ratio,
            "match_basis": match_reason,
        },
    }
