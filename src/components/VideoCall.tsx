import React, { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff, Maximize2, Minimize2, Shield } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface VideoCallProps {
  user: any;
  otherUser: any;
  isIncoming: boolean;
  onClose: () => void;
  sendSignal: (receiverId: number, signal: any) => void;
  incomingSignal?: any;
}

export default function VideoCall({ user, otherUser, isIncoming, onClose, sendSignal, incomingSignal }: VideoCallProps) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callStatus, setCallStatus] = useState<'connecting' | 'connected' | 'ended'>('connecting');
  
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerConnection = useRef<RTCPeerConnection | null>(null);

  const configuration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  };

  useEffect(() => {
    startCall();
    return () => {
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (incomingSignal && peerConnection.current) {
      handleSignal(incomingSignal);
    }
  }, [incomingSignal]);

  const startCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setLocalStream(stream);
      if (localVideoRef.current) localVideoRef.current.srcObject = stream;

      peerConnection.current = new RTCPeerConnection(configuration);

      stream.getTracks().forEach((track) => {
        peerConnection.current?.addTrack(track, stream);
      });

      peerConnection.current.ontrack = (event) => {
        setRemoteStream(event.streams[0]);
        if (remoteVideoRef.current) remoteVideoRef.current.srcObject = event.streams[0];
        setCallStatus('connected');
      };

      peerConnection.current.onicecandidate = (event) => {
        if (event.candidate) {
          sendSignal(otherUser.id, { type: 'candidate', candidate: event.candidate });
        }
      };

      if (!isIncoming) {
        const offer = await peerConnection.current.createOffer();
        await peerConnection.current.setLocalDescription(offer);
        sendSignal(otherUser.id, { type: 'offer', sdp: offer });
      }
    } catch (err) {
      console.error('Error starting call:', err);
      onClose();
    }
  };

  const handleSignal = async (data: any) => {
    const { signal } = data;
    if (signal.type === 'offer') {
      await peerConnection.current?.setRemoteDescription(new RTCSessionDescription(signal.sdp));
      const answer = await peerConnection.current?.createAnswer();
      await peerConnection.current?.setLocalDescription(answer);
      sendSignal(otherUser.id, { type: 'answer', sdp: answer });
    } else if (signal.type === 'answer') {
      await peerConnection.current?.setRemoteDescription(new RTCSessionDescription(signal.sdp));
    } else if (signal.type === 'candidate') {
      await peerConnection.current?.addIceCandidate(new RTCIceCandidate(signal.candidate));
    }
  };

  const cleanup = () => {
    localStream?.getTracks().forEach(track => track.stop());
    peerConnection.current?.close();
  };

  const toggleMute = () => {
    if (localStream) {
      localStream.getAudioTracks()[0].enabled = !localStream.getAudioTracks()[0].enabled;
      setIsMuted(!isMuted);
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      localStream.getVideoTracks()[0].enabled = !localStream.getVideoTracks()[0].enabled;
      setIsVideoOff(!isVideoOff);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-zinc-950 flex flex-col items-center justify-center p-4 md:p-8"
    >
      <div className="relative w-full max-w-5xl aspect-video bg-zinc-900 rounded-[40px] overflow-hidden border border-white/10 shadow-2xl">
        {/* Remote Video */}
        <video 
          ref={remoteVideoRef} 
          autoPlay 
          playsInline 
          className="w-full h-full object-cover"
        />
        
        {!remoteStream && (
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4">
            <div className="w-24 h-24 bg-zinc-800 rounded-full flex items-center justify-center animate-pulse">
              <Video className="w-10 h-10 text-zinc-600" />
            </div>
            <p className="text-zinc-500 text-sm font-medium tracking-widest uppercase">
              {callStatus === 'connecting' ? 'Connecting to consultation...' : 'Waiting for response...'}
            </p>
          </div>
        )}

        {/* Local Video Overlay */}
        <div className="absolute bottom-8 right-8 w-48 md:w-64 aspect-video bg-black rounded-2xl overflow-hidden border border-white/20 shadow-xl z-10">
          <video 
            ref={localVideoRef} 
            autoPlay 
            playsInline 
            muted 
            className="w-full h-full object-cover"
          />
          {isVideoOff && (
            <div className="absolute inset-0 bg-zinc-900 flex items-center justify-center">
              <VideoOff className="w-6 h-6 text-zinc-700" />
            </div>
          )}
        </div>

        {/* Controls Overlay */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 px-8 py-4 bg-black/40 backdrop-blur-xl rounded-full border border-white/10 z-20">
          <button 
            onClick={toggleMute}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isMuted ? 'bg-rose-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          
          <button 
            onClick={toggleVideo}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${isVideoOff ? 'bg-rose-500 text-white' : 'bg-white/10 text-white hover:bg-white/20'}`}
          >
            {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
          </button>

          <div className="w-px h-8 bg-white/10 mx-2" />

          <button 
            onClick={onClose}
            className="w-16 h-12 bg-rose-500 hover:bg-rose-600 text-white rounded-full flex items-center justify-center transition-all shadow-lg shadow-rose-500/20"
          >
            <PhoneOff className="w-6 h-6" />
          </button>
        </div>

        {/* Info Overlay */}
        <div className="absolute top-8 left-8 flex items-center gap-4 z-20">
          <div className="w-12 h-12 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/10">
            <Shield className="w-6 h-6 text-emerald-500" />
          </div>
          <div>
            <h3 className="text-white font-bold text-lg tracking-tight">Consultation with {otherUser?.name}</h3>
            <p className="text-zinc-400 text-xs uppercase tracking-widest font-bold">Secure WebRTC Connection</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
