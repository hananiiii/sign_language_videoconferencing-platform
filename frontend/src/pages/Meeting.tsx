import React, { useEffect, useState, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

const Meeting = () => {
  const { roomId } = useParams();
  const [searchParams] = useSearchParams();
  const username = searchParams.get('username') || 'Guest';
  const navigate = useNavigate();

  const [socket, setSocket] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [peers, setPeers] = useState({});
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [participantCount, setParticipantCount] = useState(1);
  const [translations, setTranslations] = useState([]);
  const [isPresenting, setIsPresenting] = useState(false);
  const [presenterName, setPresenterName] = useState('');

  const peerConnections = useRef({});
  const localVideoRefMain = useRef(null);  // For main/waiting view
  const localVideoRefPip = useRef(null);   // For Picture-in-Picture
  const socketRef = useRef(null);

  // Get local media stream and attach to BOTH video elements
  useEffect(() => {
    const getLocalStream = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 },
          audio: true
        });
        setLocalStream(stream);

        // Attach to BOTH local video elements
        if (localVideoRefMain.current) {
          localVideoRefMain.current.srcObject = stream;
          console.log('Local video attached to main view');
        }
        if (localVideoRefPip.current) {
          localVideoRefPip.current.srcObject = stream;
          console.log('Local video attached to PiP view');
        }
      } catch (error) {
        console.error('Error accessing media devices:', error);
        alert('Could not access camera/microphone.');
      }
    };

    getLocalStream();

    return () => {
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  // Additional effect to ensure video elements get stream when they mount
  useEffect(() => {
    if (localStream) {
      if (localVideoRefMain.current) {
        localVideoRefMain.current.srcObject = localStream;
      }
      if (localVideoRefPip.current) {
        localVideoRefPip.current.srcObject = localStream;
      }
    }
  }, [localStream, peers]); // Re-run when peers change (view switches)

  // Initialize Socket.IO ONLY AFTER local stream is ready
  useEffect(() => {
    if (!localStream) return;

    const newSocket = io('http://localhost:5000', {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    socketRef.current = newSocket;

    newSocket.on('connect', () => {
      console.log('✅ Connected to server with ID:', newSocket.id);
      newSocket.emit('join_room', { room: roomId, username });
    });

    newSocket.on('room_joined', (data) => {
      console.log('🏠 Joined room:', data);
      console.log('📋 Existing participants:', data.participants);
      setParticipantCount(data.participants.length + 1);
      
      // Create peer connections for existing participants
      data.participants.forEach(participant => {
        console.log('🔗 Creating connection to existing participant:', participant.sid);
        createPeerConnection(participant.sid, true);
      });
    });

    newSocket.on('user_joined', (data) => {
      console.log('👤 New user joined:', data);
      setParticipantCount(prev => prev + 1);
    });

    newSocket.on('user_left', (data) => {
      console.log('👋 User left:', data);
      setParticipantCount(prev => Math.max(1, prev - 1));
      if (peerConnections.current[data.sid]) {
        peerConnections.current[data.sid].close();
        delete peerConnections.current[data.sid];
      }
      setPeers(prev => {
        const newPeers = { ...prev };
        delete newPeers[data.sid];
        return newPeers;
      });
    });

    newSocket.on('offer', async (data) => {
      console.log('📥 Received offer from:', data.sender);
      await handleOffer(data.offer, data.sender);
    });

    newSocket.on('answer', async (data) => {
      console.log('📥 Received answer from:', data.sender);
      await handleAnswer(data.answer, data.sender);
    });

    newSocket.on('ice_candidate', async (data) => {
      console.log('🧊 Received ICE candidate from:', data.sender);
      await handleIceCandidate(data.candidate, data.sender);
    });

    newSocket.on('user_presenting', (data) => {
      setIsPresenting(true);
      setPresenterName(data.username);
    });

    newSocket.on('presenting_stopped', () => {
      setIsPresenting(false);
      setPresenterName('');
    });

    newSocket.on('new_message', (data) => {
      // Handle chat messages if needed
    });

    setSocket(newSocket);

    return () => {
      Object.values(peerConnections.current).forEach(pc => pc.close());
      newSocket.disconnect();
    };
  }, [localStream, roomId, username]);

  const createPeerConnection = (peerId, shouldCreateOffer) => {
    if (peerConnections.current[peerId]) {
      console.log('⚠️ Peer connection already exists for:', peerId);
      return peerConnections.current[peerId];
    }

    console.log(`🔧 Creating peer connection for ${peerId}, initiator: ${shouldCreateOffer}`);

    const config = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
      ]
    };

    const peerConnection = new RTCPeerConnection(config);
    peerConnections.current[peerId] = peerConnection;

    // Add local stream tracks
    localStream.getTracks().forEach(track => {
      console.log(`➕ Adding ${track.kind} track to peer ${peerId}`);
      peerConnection.addTrack(track, localStream);
    });

    // Handle incoming stream
    peerConnection.ontrack = (event) => {
      console.log('🎬 Received remote track from:', peerId, event.track.kind);
      if (event.streams && event.streams[0]) {
        console.log('✅ Setting remote stream for peer:', peerId);
        setPeers(prev => ({
          ...prev,
          [peerId]: { 
            stream: event.streams[0], 
            peerId,
            username: 'Participant'
          }
        }));
      }
    };

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        console.log('🧊 Sending ICE candidate to:', peerId);
        socketRef.current.emit('ice_candidate', {
          target: peerId,
          candidate: event.candidate
        });
      }
    };

    peerConnection.onconnectionstatechange = () => {
      console.log(`🔌 Connection state for ${peerId}:`, peerConnection.connectionState);
      if (peerConnection.connectionState === 'disconnected' || 
          peerConnection.connectionState === 'failed') {
        console.log('❌ Peer connection failed/disconnected:', peerId);
      }
    };

    peerConnection.oniceconnectionstatechange = () => {
      console.log(`❄️ ICE state for ${peerId}:`, peerConnection.iceConnectionState);
    };

    peerConnection.onsignalingstatechange = () => {
      console.log(`📡 Signaling state for ${peerId}:`, peerConnection.signalingState);
    };

    // Create offer if initiator
    if (shouldCreateOffer) {
      console.log('📤 Creating offer for:', peerId);
      peerConnection.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true
      })
        .then(offer => {
          console.log('✅ Offer created, setting local description');
          return peerConnection.setLocalDescription(offer);
        })
        .then(() => {
          console.log('📤 Sending offer to:', peerId);
          socketRef.current.emit('offer', {
            target: peerId,
            offer: peerConnection.localDescription
          });
        })
        .catch(err => console.error('❌ Error creating offer:', err));
    }

    return peerConnection;
  };

  const handleOffer = async (offer, senderId) => {
    try {
      console.log('🔧 Handling offer from:', senderId);
      let peerConnection = peerConnections.current[senderId];
      
      if (!peerConnection) {
        peerConnection = createPeerConnection(senderId, false);
      }
      
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      console.log('✅ Remote description set');
      
      const answer = await peerConnection.createAnswer();
      console.log('✅ Answer created');
      
      await peerConnection.setLocalDescription(answer);
      console.log('✅ Local description set');
      
      socketRef.current.emit('answer', {
        target: senderId,
        answer: peerConnection.localDescription
      });
      console.log('📤 Answer sent to:', senderId);
    } catch (error) {
      console.error('❌ Error handling offer:', error);
    }
  };

  const handleAnswer = async (answer, senderId) => {
    try {
      const peerConnection = peerConnections.current[senderId];
      if (peerConnection) {
        console.log('✅ Setting remote description (answer) from:', senderId);
        await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      } else {
        console.error('❌ No peer connection found for:', senderId);
      }
    } catch (error) {
      console.error('❌ Error handling answer:', error);
    }
  };

  const handleIceCandidate = async (candidate, senderId) => {
    try {
      const peerConnection = peerConnections.current[senderId];
      if (peerConnection && peerConnection.remoteDescription) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        console.log('✅ ICE candidate added for:', senderId);
      } else {
        console.warn('⚠️ Cannot add ICE candidate, waiting for remote description');
        setTimeout(() => handleIceCandidate(candidate, senderId), 1000);
      }
    } catch (error) {
      console.error('❌ Error handling ICE candidate:', error);
    }
  };

  const toggleMic = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleCamera = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  };

  const leaveMeeting = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    Object.values(peerConnections.current).forEach(pc => pc.close());
    navigate('/');
  };

  const clearTranslations = () => {
    setTranslations([]);
  };

  const remoteVideos = Object.entries(peers);
  const hasRemoteVideo = remoteVideos.length > 0;

  return (
    <div className="h-screen flex flex-col bg-gray-900">
      {/* Presenting Banner */}
      {isPresenting && (
        <div className="bg-gray-800 border-b border-gray-700 px-8 py-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
              {presenterName.charAt(0).toUpperCase()}
            </div>
            <span className="text-white font-medium">{presenterName} is presenting</span>
          </div>
        </div>
      )}

      {/* Main Video Area */}
      <div className="flex-1 relative overflow-hidden p-4">
        {hasRemoteVideo ? (
          <div className="h-full grid gap-4" style={{
            gridTemplateColumns: remoteVideos.length === 1 ? '1fr' : 
                                 remoteVideos.length === 2 ? 'repeat(2, 1fr)' :
                                 'repeat(auto-fit, minmax(400px, 1fr))'
          }}>
            {remoteVideos.map(([peerId, peerData]) => (
              <RemoteVideo key={peerId} peerId={peerId} peerData={peerData} />
            ))}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="relative bg-gray-800 rounded-xl overflow-hidden border-2 border-gray-700 w-full max-w-4xl aspect-video">
              <video
                ref={localVideoRefMain}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-4 px-4 py-2 bg-black bg-opacity-70 rounded-lg backdrop-blur-sm">
                <span className="text-white font-medium">You ({username})</span>
              </div>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <div className="animate-pulse mb-4 text-4xl">⏳</div>
                  <p className="text-gray-400 text-xl">Waiting for others to join...</p>
                  <p className="text-gray-500 text-sm mt-2">Share room code: <span className="font-mono text-blue-400">{roomId}</span></p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Small Self View (Picture-in-Picture) */}
        {hasRemoteVideo && (
          <div className="absolute bottom-4 right-4 w-64 aspect-video bg-gray-800 rounded-xl overflow-hidden border-2 border-gray-600 shadow-2xl">
            <video
              ref={localVideoRefPip}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-2 left-2 px-3 py-1 bg-black bg-opacity-70 rounded-lg backdrop-blur-sm text-sm">
              <span className="text-white font-medium">You</span>
            </div>
            <div className="absolute top-2 right-2 flex gap-1">
              {isMuted && (
                <div className="p-1.5 bg-red-500 rounded-full" title="Muted">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                    <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"></path>
                  </svg>
                </div>
              )}
              {isVideoOff && (
                <div className="p-1.5 bg-red-500 rounded-full" title="Camera Off">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                    <path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"></path>
                  </svg>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Live Translation Box */}
      <div className="bg-gray-800 border-t border-gray-700 px-8 py-4 max-h-48">
        <div className="flex justify-between items-center mb-3">
          <span className="font-semibold text-blue-400">Live Translation</span>
          <button
            onClick={clearTranslations}
            className="px-3 py-1 text-sm border border-gray-600 rounded hover:bg-gray-700 transition text-white"
          >
            Clear
          </button>
        </div>
        <div className="h-24 overflow-y-auto bg-gray-900 rounded-lg p-3">
          {translations.length === 0 ? (
            <p className="text-gray-500 italic text-center py-4">
              Sign language translations will appear here...
            </p>
          ) : (
            <div className="space-y-2">
              {translations.map((trans, idx) => (
                <div key={idx} className="p-2 bg-gray-800 rounded border-l-2 border-blue-400">
                  <div className="flex justify-between items-start">
                    <span className="text-sm text-white">{trans.text}</span>
                    <span className="text-xs text-gray-500 ml-2">
                      {new Date(trans.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <span className="text-xs text-gray-400">{trans.username}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Control Bar */}
      <div className="bg-gray-800 border-t border-gray-700 px-8 py-4">
        <div className="flex justify-between items-center max-w-7xl mx-auto">
          <div className="flex items-center gap-4 text-sm text-gray-400">
            <span className="font-mono">Room: {roomId}</span>
            <div className="flex items-center gap-2 bg-gray-700 px-3 py-1.5 rounded-full">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              </svg>
              <span className="font-semibold">{participantCount}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={toggleMic}
              className={`p-4 rounded-full transition-all transform hover:scale-110 ${
                isMuted ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-700 hover:bg-gray-600'
              }`}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                  <line x1="1" y1="1" x2="23" y2="23"></line>
                  <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"></path>
                </svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                </svg>
              )}
            </button>

            <button
              onClick={toggleCamera}
              className={`p-4 rounded-full transition-all transform hover:scale-110 ${
                isVideoOff ? 'bg-red-500 hover:bg-red-600' : 'bg-gray-700 hover:bg-gray-600'
              }`}
              title={isVideoOff ? 'Start Video' : 'Stop Video'}
            >
              {isVideoOff ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                  <line x1="1" y1="1" x2="23" y2="23"></line>
                  <path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"></path>
                </svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                  <polygon points="23 7 16 12 23 17 23 7"></polygon>
                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                </svg>
              )}
            </button>

            <button
              onClick={leaveMeeting}
              className="px-6 py-4 rounded-full bg-red-500 hover:bg-red-600 transition-all transform hover:scale-110 flex items-center gap-2"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
              </svg>
              <span className="text-white font-semibold">Leave</span>
            </button>
          </div>

          <div className="w-32"></div>
        </div>
      </div>
    </div>
  );
};

const RemoteVideo = ({ peerId, peerData }) => {
  const videoRef = React.useRef(null);

  React.useEffect(() => {
    if (videoRef.current && peerData.stream) {
      videoRef.current.srcObject = peerData.stream;
      console.log('✅ Remote video ref set for:', peerId);
    }
  }, [peerData.stream, peerId]);

  return (
    <div className="relative bg-gray-800 rounded-xl overflow-hidden border-2 border-gray-700 h-full">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        className="w-full h-full object-cover"
      />
      <div className="absolute bottom-4 left-4 px-4 py-2 bg-black bg-opacity-70 rounded-lg backdrop-blur-sm">
        <span className="text-white font-medium">{peerData.username || 'Participant'}</span>
      </div>
      <div className="absolute top-4 right-4">
        <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
      </div>
    </div>
  );
};

export default Meeting;