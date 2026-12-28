import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '../socket.js';

const ICE_SERVERS = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
];

// WebRTC mesh：每个开启语音/视频的玩家两两直连，信令走房间 Socket.IO。
// 协商采用 perfect negotiation 模式，用 socket.id 大小区分 polite/impolite 避免冲突。
export default function useWebRTC() {
  const [joined, setJoined] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(false);
  const [peers, setPeers] = useState([]); // [{ socketId, playerId, username, avatar, stream }]
  const [localStream, setLocalStream] = useState(null);
  const [error, setError] = useState(null);

  const pcsRef = useRef(new Map()); // socketId -> { pc, info, polite, makingOffer, ignoreOffer }
  const streamRef = useRef(null);
  const joinedRef = useRef(false);

  const setPeerStream = useCallback((socketId, stream) => {
    setPeers((list) => list.map((p) => (p.socketId === socketId ? { ...p, stream } : p)));
  }, []);

  const createPeer = useCallback((info) => {
    const socket = getSocket();
    const { socketId } = info;
    if (pcsRef.current.has(socketId)) return pcsRef.current.get(socketId);

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const entry = {
      pc,
      info,
      polite: String(socket.id) < String(socketId),
      makingOffer: false,
      ignoreOffer: false,
    };
    pcsRef.current.set(socketId, entry);

    for (const track of streamRef.current?.getTracks() || []) {
      pc.addTrack(track, streamRef.current);
    }

    pc.onnegotiationneeded = async () => {
      try {
        entry.makingOffer = true;
        await pc.setLocalDescription();
        socket.emit('rtc:signal', { target: socketId, data: { description: pc.localDescription } });
      } catch (err) {
        console.error('negotiation failed', err);
      } finally {
        entry.makingOffer = false;
      }
    };
    pc.onicecandidate = ({ candidate }) => {
      if (candidate) socket.emit('rtc:signal', { target: socketId, data: { candidate } });
    };
    pc.ontrack = (e) => setPeerStream(socketId, e.streams[0]);
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') pc.restartIce();
    };

    setPeers((list) => (list.some((p) => p.socketId === socketId) ? list : [...list, { ...info, stream: null }]));
    return entry;
  }, [setPeerStream]);

  const dropPeer = useCallback((socketId) => {
    const entry = pcsRef.current.get(socketId);
    if (entry) {
      entry.pc.close();
      pcsRef.current.delete(socketId);
    }
    setPeers((list) => list.filter((p) => p.socketId !== socketId));
  }, []);

  // 信令事件监听（仅加入后生效）
  useEffect(() => {
    if (!joined) return undefined;
    const socket = getSocket();

    const onPeerJoined = (info) => createPeer(info);
    const onPeerLeft = ({ socketId }) => dropPeer(socketId);
    const onSignal = async ({ from, data }) => {
      const entry = pcsRef.current.get(from);
      if (!entry) return;
      const { pc } = entry;
      try {
        if (data.description) {
          const offerCollision = data.description.type === 'offer'
            && (entry.makingOffer || pc.signalingState !== 'stable');
          entry.ignoreOffer = !entry.polite && offerCollision;
          if (entry.ignoreOffer) return;
          await pc.setRemoteDescription(data.description);
          if (data.description.type === 'offer') {
            await pc.setLocalDescription();
            socket.emit('rtc:signal', { target: from, data: { description: pc.localDescription } });
          }
        } else if (data.candidate) {
          try {
            await pc.addIceCandidate(data.candidate);
          } catch (err) {
            if (!entry.ignoreOffer) throw err;
          }
        }
      } catch (err) {
        console.error('rtc signal error', err);
      }
    };

    socket.on('rtc:peer-joined', onPeerJoined);
    socket.on('rtc:peer-left', onPeerLeft);
    socket.on('rtc:signal', onSignal);
    return () => {
      socket.off('rtc:peer-joined', onPeerJoined);
      socket.off('rtc:peer-left', onPeerLeft);
      socket.off('rtc:signal', onSignal);
    };
  }, [joined, createPeer, dropPeer]);

  const join = useCallback(async ({ video = false } = {}) => {
    if (joinedRef.current) return;
    setError(null);
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: video ? { width: { ideal: 640 }, height: { ideal: 360 } } : false,
      });
    } catch (err) {
      setError(video
        ? '无法访问麦克风/摄像头，请检查浏览器权限'
        : '无法访问麦克风，请检查浏览器权限');
      return;
    }
    streamRef.current = stream;
    joinedRef.current = true;
    setLocalStream(stream);
    setMicOn(true);
    setCamOn(video);
    setJoined(true);

    const socket = getSocket();
    socket.emit('rtc:join', {}, (res) => {
      if (res?.error) {
        setError(res.error);
        return;
      }
      for (const peer of res?.peers || []) createPeer(peer);
    });
  }, [createPeer]);

  const leave = useCallback(() => {
    if (!joinedRef.current) return;
    joinedRef.current = false;
    for (const [socketId] of pcsRef.current) dropPeer(socketId);
    for (const track of streamRef.current?.getTracks() || []) track.stop();
    streamRef.current = null;
    setLocalStream(null);
    setJoined(false);
    setCamOn(false);
    getSocket().emit('rtc:leave', {}, () => {});
  }, [dropPeer]);

  const toggleMic = useCallback(() => {
    const track = streamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  }, []);

  const toggleCam = useCallback(async () => {
    const stream = streamRef.current;
    if (!stream) return;
    const existing = stream.getVideoTracks()[0];
    if (existing) {
      existing.enabled = !existing.enabled;
      setCamOn(existing.enabled);
      return;
    }
    // 纯语音加入后首次开摄像头：补采视频轨并加入所有连接（自动触发重新协商）
    try {
      const camStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 360 } },
      });
      const track = camStream.getVideoTracks()[0];
      stream.addTrack(track);
      for (const { pc } of pcsRef.current.values()) pc.addTrack(track, stream);
      setLocalStream(new MediaStream(stream.getTracks()));
      setCamOn(true);
    } catch (err) {
      setError('无法访问摄像头，请检查浏览器权限');
    }
  }, []);

  // 离开房间 / 组件卸载时挂断
  useEffect(() => leave, [leave]);

  return { joined, micOn, camOn, peers, localStream, error, join, leave, toggleMic, toggleCam };
}
