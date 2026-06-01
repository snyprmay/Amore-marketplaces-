import React, { createContext, useContext, useEffect, useState, useRef } from 'react';

interface SocketContextType {
  socket: WebSocket | null;
  onlineUsers: number[];
  typingUsers: { [key: number]: boolean };
  sendMessage: (receiverId: number, content: string, isEncrypted?: boolean, contentType?: string) => void;
  sendTyping: (receiverId: number, isTyping: boolean) => void;
  sendSignal: (receiverId: number, signal: any) => void;
  sendCallRequest: (receiverId: number) => void;
  sendCallResponse: (receiverId: number, accepted: boolean) => void;
  lastMessage: any;
  lastStatusUpdate: any;
  lastLoungeUpdate: any;
  incomingCall: any;
  callSignal: any;
  callResponse: any;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ user: any; children: React.ReactNode }> = ({ user, children }) => {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<number[]>([]);
  const [typingUsers, setTypingUsers] = useState<{ [key: number]: boolean }>({});
  const [lastMessage, setLastMessage] = useState<any>(null);
  const [lastStatusUpdate, setLastStatusUpdate] = useState<any>(null);
  const [lastLoungeUpdate, setLastLoungeUpdate] = useState<any>(null);
  const [incomingCall, setIncomingCall] = useState<any>(null);
  const [callSignal, setCallSignal] = useState<any>(null);
  const [callResponse, setCallResponse] = useState<any>(null);
  const reconnectTimeout = useRef<any>(null);

  const connect = () => {
    if (!user) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onopen = () => {
      console.log('Connected to WebSocket');
      ws.send(JSON.stringify({ type: 'auth', userId: user.id }));
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'presence') {
        setOnlineUsers(data.onlineUsers);
      } else if (data.type === 'chat') {
        setLastMessage(data.message);
      } else if (data.type === 'typing') {
        setTypingUsers(prev => ({ ...prev, [data.senderId]: data.isTyping }));
      } else if (data.type === 'status_update') {
        setLastStatusUpdate(data);
      } else if (data.type === 'lounge_update') {
        setLastLoungeUpdate(data);
      } else if (data.type === 'call_request') {
        setIncomingCall(data);
      } else if (data.type === 'call_response') {
        setCallResponse(data);
      } else if (data.type === 'call_signal') {
        setCallSignal(data);
      }
    };

    ws.onclose = () => {
      console.log('Disconnected from WebSocket');
      reconnectTimeout.current = setTimeout(connect, 3000);
    };

    setSocket(ws);
  };

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimeout.current) clearTimeout(reconnectTimeout.current);
      socket?.close();
    };
  }, [user?.id]);

  const sendMessage = (receiverId: number, content: string, isEncrypted: boolean = false, contentType: string = 'text') => {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'chat', senderId: user.id, receiverId, content, isEncrypted, contentType }));
    }
  };

  const sendTyping = (receiverId: number, isTyping: boolean) => {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'typing', senderId: user.id, receiverId, isTyping }));
    }
  };

  const sendSignal = (receiverId: number, signal: any) => {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'call_signal', senderId: user.id, receiverId, signal }));
    }
  };

  const sendCallRequest = (receiverId: number) => {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'call_request', senderId: user.id, receiverId, senderName: user.name }));
    }
  };

  const sendCallResponse = (receiverId: number, accepted: boolean) => {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'call_response', senderId: user.id, receiverId, accepted }));
    }
  };

  return (
    <SocketContext.Provider value={{ 
      socket, 
      onlineUsers, 
      typingUsers, 
      sendMessage, 
      sendTyping, 
      sendSignal,
      sendCallRequest,
      sendCallResponse,
      lastMessage, 
      lastStatusUpdate,
      lastLoungeUpdate,
      incomingCall,
      callSignal,
      callResponse
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
