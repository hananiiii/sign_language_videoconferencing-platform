from flask_socketio import emit, join_room, leave_room, rooms
from flask import request

# Store active rooms and participants
active_rooms = {}
participants = {}

def register_socket_events(socketio):
    
    @socketio.on('connect')
    def handle_connect():
        print(f'Client connected: {request.sid}')
        emit('connected', {'sid': request.sid})
    
    @socketio.on('disconnect')
    def handle_disconnect():
        print(f'Client disconnected: {request.sid}')
        sid = request.sid
        
        # Remove from all rooms
        if sid in participants:
            room_id = participants[sid]['room']
            username = participants[sid]['username']
            
            if room_id in active_rooms:
                active_rooms[room_id].remove(sid)
                
                # Notify others in room
                emit('user_left', {
                    'sid': sid,
                    'username': username
                }, room=room_id, skip_sid=sid)
                
                # Clean up empty rooms
                if len(active_rooms[room_id]) == 0:
                    del active_rooms[room_id]
            
            del participants[sid]
    
    @socketio.on('join_room')
    def handle_join_room(data):
        room_id = data['room']
        username = data['username']
        sid = request.sid
        
        # Join the room
        join_room(room_id)
        
        # Track participant
        participants[sid] = {
            'username': username,
            'room': room_id,
            'sid': sid
        }
        
        # Track room
        if room_id not in active_rooms:
            active_rooms[room_id] = []
        active_rooms[room_id].append(sid)
        
        # Get list of other participants
        other_participants = [
            participants[p] for p in active_rooms[room_id] if p != sid
        ]
        
        # Send existing participants to new user
        emit('room_joined', {
            'participants': other_participants,
            'your_sid': sid
        })
        
        # Notify others about new user
        emit('user_joined', {
            'sid': sid,
            'username': username
        }, room=room_id, skip_sid=sid)
        
        print(f'{username} joined room {room_id}')
    
    @socketio.on('offer')
    def handle_offer(data):
        target_sid = data['target']
        offer = data['offer']
        sender_sid = request.sid
        
        emit('offer', {
            'offer': offer,
            'sender': sender_sid
        }, room=target_sid)
        
        print(f'Offer sent from {sender_sid} to {target_sid}')
    
    @socketio.on('answer')
    def handle_answer(data):
        target_sid = data['target']
        answer = data['answer']
        sender_sid = request.sid
        
        emit('answer', {
            'answer': answer,
            'sender': sender_sid
        }, room=target_sid)
        
        print(f'Answer sent from {sender_sid} to {target_sid}')
    
    @socketio.on('ice_candidate')
    def handle_ice_candidate(data):
        target_sid = data['target']
        candidate = data['candidate']
        sender_sid = request.sid
        
        emit('ice_candidate', {
            'candidate': candidate,
            'sender': sender_sid
        }, room=target_sid)
    
    @socketio.on('send_message')
    def handle_message(data):
        room_id = data['room']
        message = data['message']
        sender_sid = request.sid
        username = participants.get(sender_sid, {}).get('username', 'Unknown')
        
        emit('new_message', {
            'message': message,
            'username': username,
            'sid': sender_sid
        }, room=room_id)
    
    @socketio.on('start_presenting')
    def handle_start_presenting(data):
        room_id = data['room']
        sid = request.sid
        username = participants.get(sid, {}).get('username', 'Unknown')
        
        emit('user_presenting', {
            'sid': sid,
            'username': username
        }, room=room_id)
    
    @socketio.on('stop_presenting')
    def handle_stop_presenting(data):
        room_id = data['room']
        
        emit('presenting_stopped', room=room_id)