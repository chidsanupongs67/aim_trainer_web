"use client";
import { useState, useEffect, useRef } from 'react';

export default function AimTrainer() {
  // --- States ---
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [gameState, setGameState] = useState('auth'); // 'auth' | 'idle' | 'playing' | 'result'
  const [gameMode, setGameMode] = useState('classic'); // 'classic' | 'tracking' | 'reaction'
  const [targetPos, setTargetPos] = useState({ top: 50, left: 50 });
  const [leaderboard, setLeaderboard] = useState([]);
  
  // Auth States
  const [isRegister, setIsRegister] = useState(false);
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [currentUser, setCurrentUser] = useState("");

  // Reaction Time States
  const [reactionState, setReactionState] = useState('waiting'); // 'waiting' | 'ready' | 'clicked'
  const [reactionTimeResult, setReactionTimeResult] = useState(0);

  const vectorRef = useRef({ x: 0.8, y: 0.8 }); 
  const reactionTimerRef = useRef(null);
  const startTimeRef = useRef(0);

  // --- API Functions ---
  const fetchScores = async () => {
    try {
      const res = await fetch('/api/scores');
      const data = await res.json();
      setLeaderboard(data);
    } catch (err) { console.error(err); }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    const endpoint = isRegister ? '/api/register' : '/api/login';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usernameInput, password: passwordInput }),
      });
      const data = await res.json();
      
      if (!res.ok) return alert(data.message);

      if (isRegister) {
        alert("สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ");
        setIsRegister(false);
      } else {
        setCurrentUser(data.username);
        setGameState('idle');
      }
    } catch (err) { alert("เกิดข้อผิดพลาด"); }
  };

  const saveToDatabase = async (finalScore) => {
    if (!currentUser) return;
    let modeLabel = 'C';
    if (gameMode === 'tracking') modeLabel = 'T';

    try {
      await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          username: `${currentUser} [${modeLabel}]`, 
          score: finalScore, 
          accuracy: 100 
        }),
      });
      fetchScores();
    } catch (err) { console.error(err); }
  };

  // --- Game Logic ---
  const spawnTarget = () => {
    setTargetPos({ top: Math.random() * 80 + 10, left: Math.random() * 80 + 10 });
    vectorRef.current = { 
      x: (Math.random() - 0.5) * 2.2, 
      y: (Math.random() - 0.5) * 2.2 
    };
  };

  const startGame = () => {
    setScore(0);
    setReactionTimeResult(0);
    
    if (gameMode === 'reaction') {
      setGameState('playing');
      startReactionRound();
    } else {
      setTimeLeft(30);
      setGameState('playing');
      spawnTarget();
    }
  };

  const startReactionRound = () => {
    setReactionState('waiting');
    const randomDelay = Math.random() * 3000 + 2000; 
    
    reactionTimerRef.current = setTimeout(() => {
      setReactionState('ready');
      startTimeRef.current = Date.now(); 
    }, randomDelay);
  };

  const handleHit = () => {
    if (gameState === 'playing' && gameMode !== 'reaction') {
      setScore(prev => prev + 1);
      spawnTarget();
    }
  };

  const handleReactionClick = () => {
    if (reactionState === 'waiting') {
      clearTimeout(reactionTimerRef.current);
      alert("ใจเย็นๆ ครับ! รอให้จอเป็นสีเขียวก่อนนะ");
      startReactionRound();
    } else if (reactionState === 'ready') {
      const endTime = Date.now();
      const timeTaken = endTime - startTimeRef.current; 
      setReactionTimeResult(timeTaken);
      setReactionState('clicked');
      setGameState('result');
      // ตัดโค้ดการคำนวณและฟังก์ชัน saveToDatabase ออกจากโหมดนี้แล้วครับ
    }
  };

  // --- Tracking Movement Effect ---
  useEffect(() => {
    let moveInterval;
    if (gameState === 'playing' && gameMode === 'tracking') {
      moveInterval = setInterval(() => {
        setTargetPos(prev => {
          let speedMultiplier = timeLeft < 10 ? 1 + (10 - timeLeft) * 0.25 : 1;
          let newTop = prev.top + (vectorRef.current.y * speedMultiplier);
          let newLeft = prev.left + (vectorRef.current.x * speedMultiplier);

          if (newTop < 5 || newTop > 95) vectorRef.current.y *= -1;
          if (newLeft < 5 || newLeft > 95) vectorRef.current.x *= -1;

          return { top: newTop, left: newLeft };
        });
      }, 20);
    }
    return () => clearInterval(moveInterval);
  }, [gameState, gameMode, timeLeft]);

  // --- Timer & Game End Effect ---
  useEffect(() => {
    let timer;
    if (gameState === 'playing' && gameMode !== 'reaction' && timeLeft > 0) {
      timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
    } else if (timeLeft === 0 && gameState === 'playing' && gameMode !== 'reaction') {
      setGameState('result');
      saveToDatabase(score);
    }
    return () => clearInterval(timer);
  }, [gameState, gameMode, timeLeft, score]);

  useEffect(() => { fetchScores(); }, []);
  return (
    <main style={styles.container}>
      {/* 🔐 หน้าจอ Login / Register */}
      {gameState === 'auth' ? (
        <div style={styles.authBox}>
          <h1 style={styles.title}>Aim Trainer</h1>
          <h2 style={{color: '#888', marginBottom: '20px'}}>{isRegister ? "สมัครสมาชิกใหม่" : "เข้าสู่ระบบเพื่อเล่นเกม"}</h2>
          <form onSubmit={handleAuth} style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
            <input 
              type="text" placeholder="ชื่อผู้ใช้ (Username)" value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)} style={styles.input} required
            />
            <input 
              type="password" placeholder="รหัสผ่าน (Password)" value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)} style={styles.input} required
            />
            <button type="submit" style={styles.mainBtn}>
              {isRegister ? "ยืนยันการสมัคร" : "เข้าสู่ระบบ"}
            </button>
            <p 
              onClick={() => setIsRegister(!isRegister)} 
              style={{marginTop: '15px', color: '#4db8ff', cursor: 'pointer', fontSize: '14px'}}
            >
              {isRegister ? "มีบัญชีอยู่แล้ว? เข้าสู่ระบบที่นี่" : "ยังไม่มีบัญชี? สมัครสมาชิกที่นี่"}
            </p>
          </form>
        </div>
      ) : (
        /* 🎮 หน้าจอตัวเกมปกติ */
        <>
          <div style={styles.stats}>
            <div>ผู้เล่น: <span style={{color: '#e94560'}}>{currentUser}</span></div>
            <div>โหมด: <span style={{color: '#4db8ff'}}>{gameMode === 'classic' ? 'คลาสสิก' : gameMode === 'tracking' ? 'แทร็กกิ้ง' : 'รีแอคชัน'}</span></div>
            {gameMode !== 'reaction' && <div>เวลา: <span style={{color: timeLeft < 10 ? '#ff4d4d' : 'white', fontWeight: 'bold'}}>{timeLeft}s</span></div>}
            {gameMode !== 'reaction' && <div>คะแนน: {score}</div>}
          </div>

          <div style={styles.gameBox}>
            {gameState === 'playing' ? (
              gameMode === 'reaction' ? (
                <div 
                  onClick={handleReactionClick}
                  style={{
                    ...styles.reactionArea, 
                    backgroundColor: reactionState === 'ready' ? '#2ecc71' : '#e74c3c'
                  }}
                >
                  <h2 style={{fontSize: '2.5rem', fontWeight: 'bold'}}>
                    {reactionState === 'ready' ? "คลิกเลย!!!" : "รอสัญญาณสีเขียว..."}
                  </h2>
                  <p style={{fontSize: '1rem', marginTop: '10px', opacity: 0.7}}>คลิกตรงไหนก็ได้บนพื้นที่นี้เมื่อหน้าจอเปลี่ยนสี</p>
                </div>
              ) : (
                <div 
                  style={{ ...styles.target, top: `${targetPos.top}%`, left: `${targetPos.left}%` }}
                  onClick={handleHit}
                />
              )
            ) : (
              <div style={styles.overlay}>
                <h1 style={{fontSize: '2.5rem', marginBottom: '10px'}}>
                  {gameState === 'result' ? "จบการทดสอบ!" : "พร้อมฝึกแล้วใช่ไหม?"}
                </h1>

                {gameState === 'idle' && (
                  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '25px'}}>
                    <p style={{marginBottom: '15px', fontSize: '1rem', color: '#ccc'}}>เลือกโหมดการเล่นของคุณ</p>
                    <div style={styles.modeGroup}>
                      <button 
                        onClick={() => setGameMode('classic')}
                        style={{...styles.modeBtn, backgroundColor: gameMode === 'classic' ? '#e94560' : '#1a1a2e', border: gameMode === 'classic' ? '2px solid white' : '2px solid #0f3460'}}
                      >🎯 Classic</button>
                      <button 
                        onClick={() => setGameMode('tracking')}
                        style={{...styles.modeBtn, backgroundColor: gameMode === 'tracking' ? '#4db8ff' : '#1a1a2e', border: gameMode === 'tracking' ? '2px solid white' : '2px solid #0f3460'}}
                      >🏎️ Tracking</button>
                      <button 
                        onClick={() => setGameMode('reaction')}
                        style={{...styles.modeBtn, backgroundColor: gameMode === 'reaction' ? '#9b59b6' : '#1a1a2e', border: gameMode === 'reaction' ? '2px solid white' : '2px solid #0f3460'}}
                      >⚡ Reaction</button>
                    </div>
                  </div>
                )}

                {gameState === 'result' && (
                  <div style={{textAlign: 'center', marginBottom: '20px'}}>
                    <p>คุณ <strong>{currentUser}</strong> ทำเวลาตอบสนองได้:</p>
                    {gameMode === 'reaction' ? (
                      <h2 style={{fontSize: '3rem', color: '#2ecc71', margin: '10px 0'}}>{reactionTimeResult} <span style={{fontSize: '1.5rem'}}>ms</span></h2>
                    ) : (
                      <h2 style={{fontSize: '3rem', color: '#e94560', margin: '10px 0'}}>{score} <span style={{fontSize: '1.5rem'}}>แต้ม</span></h2>
                    )}
                    {gameMode !== 'reaction' && <p style={{fontSize: '0.9rem', color: '#aaa'}}>คิดเป็น {score} แต้มบน Leaderboard</p>}
                  </div>
                )}

                <div style={{display: 'flex', gap: '15px'}}>
                  <button style={styles.mainBtn} onClick={startGame}>
                    {gameState === 'result' ? "ลองอีกครั้ง" : "เริ่มทดสอบ"}
                  </button>
                  
                  {gameState === 'idle' && (
                    <button 
                      style={{...styles.mainBtn, backgroundColor: '#333'}} 
                      onClick={() => { setGameState('auth'); setCurrentUser(""); setUsernameInput(""); setPasswordInput(""); }}
                    >ย้อนกลับ</button>
                  )}

                  {gameState === 'result' && (
                    <button 
                      style={{...styles.mainBtn, backgroundColor: '#333'}} 
                      onClick={() => { setGameState('idle'); setScore(0); }}
                    >กลับหน้าเลือกโหมด</button>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* 🏆 Leaderboard */}
      <div style={styles.leaderboard}>
        <h3 style={{color: '#e94560', borderBottom: '2px solid #e94560', paddingBottom: '5px', marginBottom: '10px'}}>🏆 TOP 5 LEADERBOARD</h3>
        <div style={{width: '100%'}}>
          {leaderboard.length > 0 ? leaderboard.map((item, index) => (
            <div key={index} style={styles.scoreRow}>
              <span style={{fontWeight: 'bold'}}>{index + 1}. {item.username}</span>
              <span style={{color: '#4db8ff'}}>{item.score} PTS</span>
            </div>
          )) : <p style={{textAlign: 'center', color: '#555'}}>ยังไม่มีสถิติ</p>}
        </div>
      </div>
    </main>
  );
}

// --- CSS-in-JS Styles ---
const styles = {
  container: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', backgroundColor: '#0b0e14', color: 'white', fontFamily: 'sans-serif', padding: '20px' },
  title: { fontSize: '2.5rem', fontWeight: 'bold', color: '#e94560', marginBottom: '5px' },
  authBox: { backgroundColor: '#161b22', padding: '30px 40px', borderRadius: '20px', border: '1px solid #1f2937', textAlign: 'center', width: '350px', boxShadow: '0 25px 50px rgba(0,0,0,0.5)' },
  stats: { display: 'flex', gap: '20px', fontSize: '16px', marginBottom: '20px', backgroundColor: '#161b22', padding: '10px 25px', borderRadius: '50px', border: '1px solid #333' },
  gameBox: { position: 'relative', width: '85vw', height: '50vh', backgroundColor: '#161b22', border: '3px solid #1f2937', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5)' },
  target: { position: 'absolute', width: '50px', height: '50px', backgroundColor: '#e94560', border: '4px solid white', borderRadius: '50%', transform: 'translate(-50%, -50%)', cursor: 'crosshair', boxShadow: '0 0 20px rgba(233, 69, 96, 0.6)' },
  overlay: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', backgroundColor: 'rgba(11, 14, 20, 0.85)', backdropFilter: 'blur(4px)', padding: '20px' },
  reactionArea: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', cursor: 'pointer', transition: 'background-color 0.05s ease', userSelect: 'none' },
  input: { padding: '12px 20px', fontSize: '1rem', borderRadius: '10px', border: '1px solid #333', marginBottom: '15px', width: '250px', textAlign: 'center', outline: 'none', backgroundColor: '#0b0e14', color: 'white' },
  modeGroup: { display: 'flex', gap: '10px' },
  modeBtn: { padding: '12px 18px', fontSize: '0.9rem', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '5px' },
  mainBtn: { padding: '12px 35px', fontSize: '1.1rem', backgroundColor: '#e94560', color: 'white', border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold', boxShadow: '0 4px 14px rgba(233, 69, 96, 0.3)' },
  leaderboard: { marginTop: '30px', width: '100%', maxWidth: '400px', backgroundColor: '#161b22', padding: '20px', borderRadius: '15px', border: '1px solid #1f2937' },
  scoreRow: { display: 'flex', justifyContent: 'space-between', padding: '10px', borderBottom: '1px solid #2d3748', fontSize: '16px' }
};
