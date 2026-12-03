from datetime import date, datetime
from decimal import Decimal
import os
from flask import Flask, jsonify, request, send_from_directory
from flask.json.provider import DefaultJSONProvider
from flask_cors import CORS
from app.config import Config
from routes.admin_routes import admin_bp
from routes.ai_routes import ai_bp
from routes.auth_routes import auth_bp
from routes.booking_routes import booking_bp
from routes.centre_routes import centre_bp
from routes.notification_routes import notification_bp
from routes.partner_routes import partner_bp
from routes.public_routes import public_bp
from routes.reward_routes import reward_bp
from routes.support_routes import support_bp
from routes.user_routes import user_bp
from routes.dropoff_routes import dropoff_bp
from app.sockets import socketio


class CustomJSONProvider(DefaultJSONProvider):
    def default(self, obj):
        if isinstance(obj, (datetime, date)):
            return obj.isoformat()
        if isinstance(obj, Decimal):
            return float(obj)
        return super().default(obj)


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.json_provider_class = CustomJSONProvider
    app.json = CustomJSONProvider(app)

    os.makedirs(os.path.join(Config.UPLOAD_FOLDER, "products"), exist_ok=True)
    os.makedirs(os.path.join(Config.UPLOAD_FOLDER, "proofs"), exist_ok=True)

    CORS(
        app,
        resources={r"/api/*": {"origins": Config.CORS_ORIGINS}, r"/uploads/*": {"origins": "*"}},
        supports_credentials=True,
    )

    app.register_blueprint(public_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(user_bp)
    app.register_blueprint(booking_bp)
    app.register_blueprint(centre_bp)
    app.register_blueprint(reward_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(notification_bp)
    app.register_blueprint(support_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(partner_bp)
    app.register_blueprint(dropoff_bp)

    socketio.init_app(app)

    @app.route("/uploads/<path:filename>", methods=["GET"])
    def serve_upload(filename):
        return send_from_directory(Config.UPLOAD_FOLDER, filename)

    frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "dist"))
    if os.path.isdir(frontend_dist):
        @app.route("/", defaults={"path": ""})
        @app.route("/<path:path>")
        def serve_frontend(path):
            if path.startswith("api/") or path.startswith("uploads/"):
                return jsonify({"error": "Requested resource not found."}), 404
            candidate = os.path.join(frontend_dist, path)
            if path and os.path.isfile(candidate):
                return send_from_directory(frontend_dist, path)
            return send_from_directory(frontend_dist, "index.html")

    @app.errorhandler(404)
    def not_found(_err):
        if request.path.startswith("/api/"):
            return jsonify({"error": "Requested resource not found."}), 404
        return jsonify({"error": "Requested resource not found."}), 404

    @app.errorhandler(413)
    def file_too_large(_err):
        return jsonify({"error": "Uploaded file exceeds maximum allowed size (5 MB)."}), 413

    @app.errorhandler(500)
    def internal_error(err):
        return jsonify({"error": "An internal server error occurred.", "details": str(err)}), 500

    return app
