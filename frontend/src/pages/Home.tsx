import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Home = () => {
  const [username, setUsername] = useState('');
  const [roomId, setRoomId] = useState('');
  const navigate = useNavigate();

  const generateRoomId = () => {
    return 'room-' + Math.random().toString(36).substr(2, 9);
  };

  const createNewRoom = () => {
    if (!username.trim()) {
      alert('Please enter your name first');
      return;
    }
    const newRoomId = generateRoomId();
    navigate(`/meeting/${newRoomId}?username=${encodeURIComponent(username)}`);
  };

  const joinMeeting = () => {
    if (!username.trim()) {
      alert('Please enter your name');
      return;
    }
    if (!roomId.trim()) {
      alert('Please enter a room ID');
      return;
    }
    navigate(`/meeting/${roomId}?username=${encodeURIComponent(username)}`);
  };

  return (
    <div className="max-w-6xl mx-auto px-8 py-16">
      {/* Hero Section */}
      <div className="text-center">
        <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
          Sign Language Meeting Platform
        </h1>
        <p className="text-xl text-gray-400 mb-12">
          Connect with others using sign language translation in real-time
        </p>

        {/* Join Meeting Form */}
        <div className="max-w-md mx-auto space-y-4 mb-16">
          <input
            type="text"
            placeholder="Enter your name"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-6 py-4 bg-bg-card border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-primary transition"
            onKeyPress={(e) => e.key === 'Enter' && joinMeeting()}
          />
          <input
            type="text"
            placeholder="Enter room ID or create new"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className="w-full px-6 py-4 bg-bg-card border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-primary transition"
            onKeyPress={(e) => e.key === 'Enter' && joinMeeting()}
          />
          <div className="flex gap-4">
            <button
              onClick={joinMeeting}
              className="flex-1 px-6 py-4 bg-primary rounded-lg text-white font-semibold hover:bg-blue-600 transition transform hover:scale-105"
            >
              Join Meeting
            </button>
            <button
              onClick={createNewRoom}
              className="flex-1 px-6 py-4 border border-gray-600 rounded-lg text-white font-semibold hover:bg-bg-card transition"
            >
              Create New Room
            </button>
          </div>
        </div>

   
      </div>
    </div>
  );
};

export default Home;