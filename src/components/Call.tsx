import React, { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

// Định nghĩa kiểu dữ liệu cho gói tin signal trao đổi qua Socket
interface SignalData {
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

interface ReceiveSignalPayload {
  from: string;
  signal: SignalData;
}

// Kết nối tới NestJS Backend dưới local
const socket: Socket = io('https://minhlam-v0.be-learning.io.vn');

export default function Call(): React.ReactElement {
  const [myId, setMyId] = useState<string>('');
  const [targetId, setTargetId] = useState<string>(''); // ID của máy bạn muốn gọi
  const [status, setStatus] = useState<string>('Chờ bật camera...');

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  const rtcConfig: RTCConfiguration = { 
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] 
  };

  useEffect(() => {
    // 1. Lấy ID socket của mình từ server gửi về
    socket.on('me', (id: string) => setMyId(id));

    // 2. LẮNG NGHE TỰ ĐỘNG: Khi có tín hiệu từ máy khác gửi tới qua NestJS
    socket.on('receive-signal', async (data: ReceiveSignalPayload) => {
      if (!pcRef.current) initWebRTC(data.from);

      const pc = pcRef.current;
      if (!pc) return;

      // Nếu nhận được Offer (Lời mời)
      if (data.signal.sdp && data.signal.sdp.type === 'offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(data.signal.sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        
        // Tự động bắn mã Answer lại cho người gọi qua NestJS
        socket.emit('send-signal', { 
          to: data.from, 
          signal: { sdp: pc.localDescription } 
        });
        setStatus('Đang kết nối cuộc gọi...');
      }
      // Nếu nhận được Answer (Phản hồi)
      else if (data.signal.sdp && data.signal.sdp.type === 'answer') {
        await pc.setRemoteDescription(new RTCSessionDescription(data.signal.sdp));
      } 
      // Nếu nhận được đường đi mạng (ICE Candidate)
      else if (data.signal.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(data.signal.candidate));
      }
    });

    return () => {
      socket.off('me');
      socket.off('receive-signal');
    };
  }, []);

  // Hàm khởi tạo WebRTC và cấu hình các sự kiện tự động bắn qua Socket
  const initWebRTC = (remoteId: string): void => {
    const pc = new RTCPeerConnection(rtcConfig);
    pcRef.current = pc;

    // Đẩy luồng camera local vào ống dẫn
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        if (localStreamRef.current) {
          pc.addTrack(track, localStreamRef.current);
        }
      });
    }

    // Khi nhận được luồng video của đối phương, gắn vào thẻ video bên phải
    pc.ontrack = (event: RTCTrackEvent) => {
      if (remoteVideoRef.current && event.streams[0]) {
        remoteVideoRef.current.srcObject = event.streams[0];
        setStatus('Cuộc gọi đã thông suốt!');
      }
    };

    // Mỗi khi trình duyệt tìm thấy 1 đường đi ICE mới, tự động gửi ngay sang máy bên kia
    pc.onicecandidate = (event: RTCPeerConnectionIceEvent) => {
      if (event.candidate) {
        socket.emit('send-signal', { 
          to: remoteId, 
          signal: { candidate: event.candidate } 
        });
      }
    };
  };

  // Nút 1: Bật camera
  const startCamera = async (): Promise<void> => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      setStatus('Sẵn sàng gọi. Hãy nhập ID đối phương.');
    } catch (err) {
      console.error('Không thể truy cập camera/mic:', err);
      setStatus('Lỗi: Không truy cập được thiết bị phần cứng.');
    }
  };

  // Nút 2: Thực hiện cuộc gọi chủ động
  const startCall = async (): Promise<void> => {
    if (!targetId) return alert('Hãy nhập ID của máy bên kia!');
    if (!localStreamRef.current) return alert('Vui lòng bật camera trước!');
    
    setStatus('Đang gửi lời mời...');

    initWebRTC(targetId);

    if (pcRef.current) {
      const offer = await pcRef.current.createOffer();
      await pcRef.current.setLocalDescription(offer);

      // Tự động bắn Offer lên NestJS để chuyển tới máy targetId
      socket.emit('send-signal', { 
        to: targetId, 
        signal: { sdp: pcRef.current.localDescription } 
      });
    }
  };

  return (
    <div style={{ textAlign: 'center', padding: '20px', fontFamily: 'sans-serif' }}>
      <h2>WebRTC Local Test (NestJS + React TSX)</h2>
      <p>ID của bạn: <strong style={{ color: 'green' }}>{myId || 'Đang kết nối server...'}</strong></p>
      
      <button 
        onClick={startCamera} 
        style={{ padding: '10px 20px', fontWeight: 'bold', cursor: 'pointer' }}
      >
        1. Bật Camera
      </button>
      <br /><br />
      
      <input 
        type="text" 
        placeholder="Dán ID đối phương vào đây" 
        value={targetId} 
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTargetId(e.target.value)}
        style={{ padding: '8px', width: '250px', marginRight: '10px' }}
      />
      <button 
        onClick={startCall}
        style={{ padding: '8px 16px', background: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
      >
        2. Bấm Để Gọi
      </button>
      
      <p style={{ fontStyle: 'italic', color: '#666', marginTop: '15px' }}>Trạng thái: {status}</p>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '20px' }}>
        <div>
          <h3>Bạn (Local)</h3>
          <video 
            ref={localVideoRef} 
            autoPlay 
            playsInline 
            muted 
            style={{ width: '320px', height: '240px', background: '#222', borderRadius: '8px' }}
          />
        </div>
        <div>
          <h3>Đối phương (Remote)</h3>
          <video 
            ref={remoteVideoRef} 
            autoPlay 
            playsInline 
            style={{ width: '320px', height: '240px', background: '#222', borderRadius: '8px' }}
          />
        </div>
      </div>
    </div>
  );
}