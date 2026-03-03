import os
from flask import Flask, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_socketio import SocketIO
from flask_migrate import Migrate
from dotenv import load_dotenv

load_dotenv()

from .models import db

socketio = SocketIO(cors_allowed_origins="*")

def create_app():
    app = Flask(__name__)
    
    # Absolute path to frontend folder
    frontend_folder = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../frontend')
    app.static_folder = frontend_folder
    app.static_url_path = ''
    
    # Configuration
    app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL')
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY')
    app.config['SECRET_KEY'] = os.getenv('SECRET_KEY')

    # Initialize extensions
    db.init_app(app)
    CORS(app)
    JWTManager(app)
    migrate = Migrate(app, db)
    socketio.init_app(app)

    # Import and register blueprints
    from .routes.auth import auth_bp
    from .routes.trips import trips_bp
    from .routes.chat import chat_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(trips_bp, url_prefix='/api/trips')
    app.register_blueprint(chat_bp, url_prefix='/api/chat')

    @app.route('/', defaults={'path': ''})
    @app.route('/<path:path>')
    def serve(path):
        if path != "" and os.path.exists(os.path.join(app.static_folder, path)):
            return send_from_directory(app.static_folder, path)
        else:
            return send_from_directory(app.static_folder, 'index.html')

    return app

app = create_app()

if __name__ == "__main__":
    socketio.run(app, debug=True, port=5000)
