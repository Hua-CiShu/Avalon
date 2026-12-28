import { useEffect, useRef, useState } from 'react';
import { useApp } from '../App.jsx';
import useWebRTC from '../hooks/useWebRTC.js';
import Avatar from './Avatar.jsx';

function VideoTile({ name, avatar, stream, isLocal = false, micOn = true, camOn = false }) {
  const videoRef = useRef(null);
  const hasVideo = !!stream?.getVideoTracks().some((t) => t.enabled && t.readyState === 'live');

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);

  return (
    <div className={`rtc-tile${isLocal ? ' local' : ''}`}>
      {hasVideo ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className={isLocal ? 'mirrored' : ''}
        />
      ) : (
        <div className="rtc-tile-avatar">
          <Avatar avatar={avatar} size={40} />
          {/* 纯音频的对端也要播声音 */}
          {!isLocal && stream && <audio ref={(el) => { if (el) el.srcObject = stream; }} autoPlay />}
        </div>
      )}
      <span className="rtc-tile-name">
        {isLocal ? '我' : name}
        {!micOn && isLocal && ' 🔇'}
      </span>
    </div>
  );
}

export default function MediaPanel() {
  const { user } = useApp();
  const { joined, micOn, camOn, peers, localStream, error, join, leave, toggleMic, toggleCam } = useWebRTC();
  const [collapsed, setCollapsed] = useState(false);
  const [showIntro, setShowIntro] = useState(false);

  if (!joined) {
    return (
      <div className="rtc-dock">
        {showIntro && (
          <div className="rtc-intro card">
            <p><strong>实时语音 / 视频</strong></p>
            <p className="muted">可选功能：开启后房间内其他开启的玩家能与你通话。不开启也能正常游戏。</p>
            {error && <p className="error-text">{error}</p>}
            <div className="rtc-intro-actions">
              <button className="primary" onClick={() => join({ video: false })}>🎤 加入语音</button>
              <button onClick={() => join({ video: true })}>📹 语音 + 视频</button>
            </div>
            <button className="link" onClick={() => setShowIntro(false)}>暂不开启</button>
          </div>
        )}
        <button
          className="rtc-fab"
          title="语音 / 视频"
          onClick={() => setShowIntro((v) => !v)}
        >
          🎤
        </button>
      </div>
    );
  }

  return (
    <div className={`rtc-panel${collapsed ? ' collapsed' : ''}`}>
      <div className="rtc-panel-head">
        <span>语音通话（{peers.length + 1} 人）</span>
        <button className="link" onClick={() => setCollapsed((v) => !v)} title={collapsed ? '展开' : '收起'}>
          {collapsed ? '▲' : '▼'}
        </button>
      </div>
      {!collapsed && (
        <>
          <div className="rtc-tiles">
            <VideoTile
              isLocal
              name={user?.username}
              avatar={user?.avatar || 'servant'}
              stream={localStream}
              micOn={micOn}
              camOn={camOn}
            />
            {peers.map((p) => (
              <VideoTile
                key={p.socketId}
                name={p.username}
                avatar={p.avatar}
                stream={p.stream}
              />
            ))}
          </div>
          {error && <p className="error-text">{error}</p>}
          <div className="rtc-controls">
            <button onClick={toggleMic} title={micOn ? '静音' : '取消静音'}>
              {micOn ? '🎤' : '🔇'}
            </button>
            <button onClick={toggleCam} title={camOn ? '关闭摄像头' : '开启摄像头'}>
              {camOn ? '📹' : '📷'}
            </button>
            <button className="rtc-hangup" onClick={leave} title="挂断">
              📞 挂断
            </button>
          </div>
        </>
      )}
    </div>
  );
}
