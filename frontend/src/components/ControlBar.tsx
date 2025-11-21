import React from 'react';
import { 
  Mic, MicOff, Video, VideoOff, Monitor, MessageSquare, 
  PhoneOff, Settings, Users 
} from 'lucide-react';

const ControlBar = ({ 
  isMuted, 
  isVideoOff, 
  toggleMic, 
  toggleCamera, 
  toggleScreenShare, 
  leaveMeeting,
  roomId,
  participantCount
}) => {
  return (
    <div className="bg-bg-card border-t border-gray-700 px-8 py-4">
      <div className="flex justify-between items-center max-w-7xl mx-auto">
        {/* Left Side - Room Info */}
        <div className="flex items-center gap-4 text-sm text-gray-400">
          <span>Room: {roomId}</span>
          <div className="flex items-center gap-2">
            <Users size={16} />
            <span>{participantCount}</span>
          </div>
        </div>

        {/* Center - Main Controls */}
        <div className="flex gap-3">
          <button
            onClick={toggleMic}
            className={`p-4 rounded-full transition ${
              isMuted ? 'bg-danger' : 'bg-bg-dark hover:bg-gray-700'
            }`}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            {isMuted ? <MicOff size={20} /> : <Mic size={20} />}
          </button>

          <button
            onClick={toggleCamera}
            className={`p-4 rounded-full transition ${
              isVideoOff ? 'bg-danger' : 'bg-bg-dark hover:bg-gray-700'
            }`}
            title={isVideoOff ? 'Start Video' : 'Stop Video'}
          >
            {isVideoOff ? <VideoOff size={20} /> : <Video size={20} />}
          </button>

          <button
            onClick={toggleScreenShare}
            className="p-4 rounded-full bg-bg-dark hover:bg-gray-700 transition"
            title="Share Screen"
          >
            <Monitor size={20} />
          </button>

          <button
            className="p-4 rounded-full bg-bg-dark hover:bg-gray-700 transition"
            title="Chat"
          >
            <MessageSquare size={20} />
          </button>

          <button
            onClick={leaveMeeting}
            className="p-4 rounded-full bg-danger hover:bg-red-600 transition"
            title="Leave Meeting"
          >
            <PhoneOff size={20} />
          </button>

          <button
            className="p-4 rounded-full bg-bg-dark hover:bg-gray-700 transition"
            title="Settings"
          >
            <Settings size={20} />
          </button>
        </div>

        {/* Right Side - Spacer */}
        <div className="w-32"></div>
      </div>
    </div>
  );
};

export default ControlBar;