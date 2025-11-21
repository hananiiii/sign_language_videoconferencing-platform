from flask import Flask, render_template, request, jsonify
from flask_socketio import SocketIO
from flask_cors import CORS
from config import Config
from routes.socket_routes import register_socket_events

# ─────────────────────────────────────────────────────────────
# FIX: Use gevent instead of eventlet → works perfectly on Python 3.12+
# ─────────────────────────────────────────────────────────────
from gevent import monkey
monkey.patch_all()  # This replaces eventlet.monkey_patch()

app = Flask(__name__,
            template_folder='../frontend/templates',
            static_folder='../frontend/static')
app.config.from_object(Config)

# Enable CORS
CORS(app, resources={r"/*": {"origins": "*"}})

# Initialize SocketIO with gevent (fully compatible with Python 3.12+)
socketio = SocketIO(
    app,
    cors_allowed_origins="*",
    async_mode='gevent',        # ← Changed from 'eventlet' to 'gevent'
    ping_timeout=60,
    ping_interval=25
)

# Register your socket events
register_socket_events(socketio)

# Routes
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/meeting/<room_id>')
def meeting(room_id):
    username = request.args.get('username', 'Guest')
    return render_template('meeting.html', room_id=room_id, username=username)

@app.route('/health')
def health():
    return jsonify({'status': 'healthy'}), 200


if __name__ == '__main__':
    print("Server starting on http://localhost:5000")
    # gevent works perfectly with socketio.run()
    socketio.run(app, host='0.0.0.0', port=5000, debug=True)