import React from 'react';

const VideoGrid = ({ localVideoRef, localStream, peers, username, isMuted, isVideoOff }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 h-full overflow-y-auto">
      {/* Local Video */}
      <div className="relative bg-bg-dark rounded-xl overflow-hidden border-2 border-gray-700 aspect-video">
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover"
        />
        <div className="absolute bottom-4 left-4 px-4 py-2 bg-black bg-opacity-70 rounded-lg backdrop-blur-sm">
          <span className="text-white font-medium">You ({username})</span>
        </div>
        <div className="absolute top-4 right-4 flex gap-2">
          <span className="px-3 py-2 bg-black bg-opacity-70 rounded-lg backdrop-blur-sm">
            {isMuted ? '🔇' : '🎤'}
          </span>
          <span className="px-3 py-2 bg-black bg-opacity-70 rounded-lg backdrop-blur-sm">
            {isVideoOff ? '📹❌' : '📹'}
          </span>
        </div>
      </div>

      {/* Remote Videos */}
      {Object.entries(peers).map(([peerId, peerData]) => (
        <RemoteVideo key={peerId} peerId={peerId} stream={peerData.stream} />
      ))}
    </div>
  );
};

const RemoteVideo = ({ peerId, stream }) => {
  const videoRef = React.useRef(null);

  React.useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative bg-bg-dark rounded-xl overflow-hidden border-2 border-gray-700 aspect-video">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="w-full h-full object-cover"
      />
      <div className="absolute bottom-4 left-4 px-4 py-2 bg-black bg-opacity-70 rounded-lg backdrop-blur-sm">
        <span className="text-white font-medium">Participant</span>
      </div>
    </div>
  );
};

export default VideoGrid;