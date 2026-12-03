import os
import uuid
from PIL import Image
from werkzeug.utils import secure_filename
from app.config import Config


def allowed_file(filename):
    if not filename or "." not in filename:
        return False
    ext = filename.rsplit(".", 1)[1].lower()
    return ext in Config.ALLOWED_EXTENSIONS


def save_uploaded_image(file_storage, subfolder="products"):
    """Validate and store an uploaded image securely; returns relative URL path."""
    if not file_storage or not file_storage.filename:
        return None

    if not allowed_file(file_storage.filename):
        raise ValueError("Unsupported file type. Allowed formats: PNG, JPG, JPEG, WEBP.")

    # Verify image integrity using Pillow before persisting
    file_storage.stream.seek(0)
    try:
        img = Image.open(file_storage.stream)
        img.verify()
    except Exception as exc:
        raise ValueError("Uploaded file is not a valid image.") from exc
    finally:
        file_storage.stream.seek(0)

    safe_name = secure_filename(file_storage.filename)
    ext = safe_name.rsplit(".", 1)[1].lower()
    unique_name = f"{uuid.uuid4().hex}.{ext}"

    target_dir = os.path.join(Config.UPLOAD_FOLDER, subfolder)
    os.makedirs(target_dir, exist_ok=True)
    target_path = os.path.join(target_dir, unique_name)
    file_storage.save(target_path)

    return f"/uploads/{subfolder}/{unique_name}"
