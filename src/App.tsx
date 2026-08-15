import React, { useEffect, useRef, useState } from 'react';

const COLORS: Record<number, string | null> = {
  0: null,
  1: '#2563EB', // Blue (Diparque)
  2: '#FCA5A5', // Skin tone
  3: '#1E3A8A', // Dark Blue (Pants)
  4: '#000000', // Black
  5: '#DC2626', // Red (Franskin)
  6: '#7F1D1D', // Dark Red (Pants)
  7: '#D1D5DB', // Silver (Machete Blade)
  8: '#78350F', // Brown (Machete Handle)
  9: '#16A34A', // Green (Cactus/Obstacle)
  10: '#4ADE80' // Light Green (Cactus Highlight)
};

const DIPARQUE_FRAMES = [
  // Frame 1 (Run 1)
  [
    [0,0,4,4,4,0,0,0],
    [0,4,2,2,2,4,0,0],
    [0,4,2,2,4,2,0,0],
    [0,0,2,2,2,0,0,0],
    [0,1,1,1,1,1,0,0],
    [1,2,1,1,1,2,1,0],
    [0,0,3,3,3,0,0,0],
    [0,3,3,0,3,3,0,0],
    [0,4,0,0,0,4,0,0],
  ],
  // Frame 2 (Run 2)
  [
    [0,0,4,4,4,0,0,0],
    [0,4,2,2,2,4,0,0],
    [0,4,2,2,4,2,0,0],
    [0,0,2,2,2,0,0,0],
    [0,1,1,1,1,1,0,0],
    [0,1,1,1,1,2,0,0],
    [0,0,3,3,3,0,0,0],
    [0,3,0,0,0,3,0,0],
    [0,4,0,0,4,0,0,0],
  ]
];

const FRANSKIN_FRAMES = [
  // Frame 1
  [
    [0,0,4,4,4,0,0,0,0,0,7,7],
    [0,4,2,2,2,4,0,0,0,7,7,0],
    [0,4,5,2,4,2,0,0,7,7,0,0],
    [0,0,2,2,2,0,0,7,7,0,0,0],
    [0,5,5,5,5,5,0,8,0,0,0,0],
    [5,2,5,5,5,2,2,8,0,0,0,0],
    [0,0,6,6,6,0,0,0,0,0,0,0],
    [0,6,6,0,6,6,0,0,0,0,0,0],
    [0,4,0,0,0,4,0,0,0,0,0,0],
  ],
  // Frame 2
  [
    [0,0,4,4,4,0,0,0,0,0,7,7],
    [0,4,2,2,2,4,0,0,0,7,7,0],
    [0,4,5,2,4,2,0,0,7,7,0,0],
    [0,0,2,2,2,0,0,7,7,0,0,0],
    [0,5,5,5,5,5,0,8,0,0,0,0],
    [0,5,5,5,5,2,2,8,0,0,0,0],
    [0,0,6,6,6,0,0,0,0,0,0,0],
    [0,6,0,0,0,6,0,0,0,0,0,0],
    [0,4,0,0,4,0,0,0,0,0,0,0],
  ]
];

const CACTUS_SPRITE = [
  [0,0,9,9,0,0],
  [0,9,10,9,0,0],
  [9,9,10,9,9,9],
  [9,10,10,9,10,9],
  [9,10,10,9,10,9],
  [0,9,10,9,9,0],
  [0,9,10,9,0,0],
  [0,9,10,9,0,0],
  [0,9,10,9,0,0],
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'GAMEOVER'>('START');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(
    parseInt(localStorage.getItem('diparque_highscore') || '0', 10)
  );

  useEffect(() => {
    if (gameState !== 'PLAYING') return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    
    // Engine constants
    const SCALE = 6;
    const GRAVITY = 0.8;
    const JUMP_FORCE = -14;
    const GROUND_Y = 320;
    
    let frameCount = 0;
    let gameSpeed = 6;
    let currentScore = 0;
    
    let diparque = {
      x: 250,
      y: GROUND_Y - 9 * SCALE,
      dy: 0,
      width: 8 * SCALE,
      height: 9 * SCALE,
      isJumping: false,
      stumbleFrames: 0
    };
    
    let franskin = {
      x: 50,
      y: GROUND_Y - 9 * SCALE,
      width: 12 * SCALE,
      height: 9 * SCALE,
      creepSpeed: 0.1
    };
    
    let obstacles: {x: number, y: number, width: number, height: number, passed: boolean}[] = [];
    let clouds: {x: number, y: number, speed: number, scale: number}[] = [];
    
    // Init clouds
    for(let i=0; i<5; i++) {
        clouds.push({
            x: Math.random() * canvas.width,
            y: Math.random() * 150,
            speed: Math.random() * 0.5 + 0.1,
            scale: Math.random() * 2 + 1
        });
    }

    const drawSprite = (sprite: number[][], x: number, y: number, scale: number) => {
      for (let r = 0; r < sprite.length; r++) {
        for (let c = 0; c < sprite[r].length; c++) {
          const colorIndex = sprite[r][c];
          if (colorIndex !== 0 && COLORS[colorIndex]) {
            ctx.fillStyle = COLORS[colorIndex]!;
            ctx.fillRect(x + c * scale, y + r * scale, scale, scale);
          }
        }
      }
    };

    const handleJump = () => {
      if (!diparque.isJumping) {
        diparque.dy = JUMP_FORCE;
        diparque.isJumping = true;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        handleJump();
      }
    };
    
    const handleTouch = (e: TouchEvent | MouseEvent) => {
      e.preventDefault();
      handleJump();
    };

    window.addEventListener('keydown', handleKeyDown);
    // Attach to window so clicks/touches anywhere jump (except overlays which manage their own state)
    window.addEventListener('touchstart', handleTouch, { passive: false });
    window.addEventListener('mousedown', handleTouch);

    const loop = () => {
      frameCount++;
      
      // Diparque Physics
      diparque.dy += GRAVITY;
      diparque.y += diparque.dy;
      
      if (diparque.y >= GROUND_Y - diparque.height) {
        diparque.y = GROUND_Y - diparque.height;
        diparque.dy = 0;
        diparque.isJumping = false;
      }
      
      // Franskin advances faster over time
      franskin.creepSpeed += 0.0002;
      franskin.x += franskin.creepSpeed;
      
      // Spawn Obstacles
      const spawnChance = 0.015 + (gameSpeed * 0.001);
      if (Math.random() < spawnChance) {
        const lastObs = obstacles[obstacles.length - 1];
        // Ensure minimum gap between obstacles
        if (!lastObs || lastObs.x < canvas.width - 350) {
          obstacles.push({
            x: canvas.width,
            y: GROUND_Y - 9 * SCALE,
            width: 6 * SCALE,
            height: 9 * SCALE,
            passed: false
          });
        }
      }
      
      // Update Obstacles
      for (let i = obstacles.length - 1; i >= 0; i--) {
        let obs = obstacles[i];
        obs.x -= gameSpeed;
        
        // Forgiving hitbox
        const hitMarginX = 12;
        const hitMarginY = 12;
        
        // Collision Detection
        if (
          diparque.x < obs.x + obs.width - hitMarginX &&
          diparque.x + diparque.width > obs.x + hitMarginX &&
          diparque.y < obs.y + obs.height - hitMarginY &&
          diparque.y + diparque.height > obs.y + hitMarginY
        ) {
          // Stumble! Destroy obstacle, slow player down (Franskin gets closer)
          obstacles.splice(i, 1);
          diparque.stumbleFrames = 20;
          franskin.x += 100;
          
          ctx.fillStyle = 'rgba(255, 0, 0, 0.4)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          continue;
        }
        
        // Score Points and gain distance
        if (obs.x + obs.width < diparque.x && !obs.passed) {
          obs.passed = true;
          currentScore += 10;
          setScore(currentScore);
          
          // Successfully dodging pushes Franskin back
          franskin.x = Math.max(20, franskin.x - 30);
        }
        
        // Remove off-screen obstacles
        if (obs.x + obs.width < 0) {
          obstacles.splice(i, 1);
        }
      }
      
      if (diparque.stumbleFrames > 0) {
        diparque.stumbleFrames--;
      }
      
      // Game Over Condition
      if (franskin.x + franskin.width - 30 >= diparque.x) {
        setGameState('GAMEOVER');
        if (currentScore > highScore) {
          setHighScore(currentScore);
          localStorage.setItem('diparque_highscore', currentScore.toString());
        }
        return; 
      }
      
      gameSpeed += 0.001;
      
      // Update Background Clouds
      clouds.forEach(c => {
          c.x -= c.speed;
          if(c.x < -100) {
              c.x = canvas.width + 50;
              c.y = Math.random() * 150;
          }
      });
      
      // Render Frame
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Sky background is handled by CSS, but let's clear it just in case
      ctx.fillStyle = '#87CEEB';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Draw Clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      clouds.forEach(c => {
          ctx.fillRect(c.x, c.y, 40 * c.scale, 10 * c.scale);
          ctx.fillRect(c.x + 10 * c.scale, c.y - 10 * c.scale, 20 * c.scale, 10 * c.scale);
      });
      
      // Draw Ground
      ctx.fillStyle = '#654321'; // Dirt
      ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
      ctx.fillStyle = '#22C55E'; // Grass Top
      ctx.fillRect(0, GROUND_Y, canvas.width, 10);
      
      // Moving Ground Texture
      ctx.fillStyle = '#452c14';
      const offset = (frameCount * gameSpeed) % 40;
      for (let i = -40; i < canvas.width + 80; i += 40) {
          ctx.fillRect(i - offset, GROUND_Y + 20, 10, 5);
          ctx.fillRect(i - offset + 20, GROUND_Y + 40, 15, 5);
      }

      // Draw Obstacles
      obstacles.forEach(obs => {
        drawSprite(CACTUS_SPRITE, obs.x, obs.y, SCALE);
      });
      
      // Draw Franskin (Villain)
      const fFrame = Math.floor(frameCount / 10) % 2;
      drawSprite(FRANSKIN_FRAMES[fFrame], franskin.x, franskin.y, SCALE);
      
      const drawNameTag = (text: string, x: number, y: number, color: string) => {
        ctx.font = '12px "Press Start 2P"';
        ctx.textAlign = 'center';
        
        // Blocky retro outline (2px thick)
        ctx.fillStyle = '#000000';
        const offsets = [[-2,-2],[0,-2],[2,-2],[-2,0],[2,0],[-2,2],[0,2],[2,2]];
        offsets.forEach(([dx, dy]) => {
          ctx.fillText(text, x + dx, y + dy);
        });
        
        // Inner text
        ctx.fillStyle = color;
        ctx.fillText(text, x, y);
      };

      drawNameTag('FRANSKIN', franskin.x + (franskin.width / 2), franskin.y - 15, '#FF6B6B');
      
      // Draw Diparque (Hero)
      // Blink rapidly if stumbling
      if (diparque.stumbleFrames % 4 < 2) {
        const dFrame = diparque.isJumping ? 0 : Math.floor(frameCount / 10) % 2;
        drawSprite(DIPARQUE_FRAMES[dFrame], diparque.x, diparque.y, SCALE);
      }
      
      drawNameTag('DIPARQUE', diparque.x + (diparque.width / 2), diparque.y - 15, '#93C5FD');
      
      // Reset text align for other text elements
      ctx.textAlign = 'left';
      
      // Danger Indicator
      const distance = diparque.x - (franskin.x + franskin.width - 30);
      if (distance < 150) {
          ctx.fillStyle = '#DC2626';
          ctx.font = '20px "Press Start 2P"';
          // Shake text slightly
          const shakeX = (Math.random() - 0.5) * 4;
          const shakeY = (Math.random() - 0.5) * 4;
          ctx.fillText('PERIGO!', diparque.x - 20 + shakeX, diparque.y - 30 + shakeY);
      }
      
      animationFrameId = requestAnimationFrame(loop);
    };
    
    animationFrameId = requestAnimationFrame(loop);
    
    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouch);
      window.removeEventListener('mousedown', handleTouch);
    };
  }, [gameState, highScore]);

  const startGame = (e: React.MouseEvent) => {
    e.stopPropagation(); // prevent jumping immediately
    setScore(0);
    setGameState('PLAYING');
  };

  return (
    <div className="relative flex flex-col items-center justify-center w-full h-full bg-neutral-900 select-none">
      
      {/* Top HUD */}
      <div className="absolute top-8 left-0 right-0 flex justify-between px-10 text-white z-10 pointer-events-none">
        <div className="text-sm md:text-xl drop-shadow-[2px_2px_0_#000]">SCORE: {score}</div>
        <div className="text-sm md:text-xl drop-shadow-[2px_2px_0_#000] text-yellow-400">HI: {highScore}</div>
      </div>

      {/* Game Canvas */}
      <canvas
        ref={canvasRef}
        width={800}
        height={400}
        className="block bg-sky-300 w-full max-w-5xl h-auto md:max-h-[600px] border-4 border-white shadow-2xl image-pixelated cursor-pointer"
      />
      
      {/* Main Menu Overlay */}
      {gameState === 'START' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20">
          <h1 className="text-3xl md:text-5xl text-blue-400 mb-8 tracking-widest text-center uppercase drop-shadow-[4px_4px_0_#2563EB] leading-tight">
            Fuga de<br/>Franskin
          </h1>
          <div className="bg-neutral-800 p-6 rounded-lg border-2 border-neutral-600 mb-8 text-center max-w-lg mx-4">
            <p className="text-white text-xs md:text-sm mb-4 leading-relaxed">
              O herói <span className="text-blue-400">Diparque</span> precisa fugir!
            </p>
            <p className="text-white text-xs md:text-sm mb-4 leading-relaxed">
              O terrível vilão <span className="text-red-500">Franskin</span> está com seu facão e corre cada vez mais rápido.
            </p>
            <p className="text-yellow-400 text-xs md:text-sm leading-relaxed mt-4">
              Pule os obstáculos para ganhar pontos e atrasá-lo.<br/>
              Se tropeçar, ele chega mais perto!
            </p>
          </div>
          <button 
            onClick={startGame}
            className="px-8 py-4 bg-green-500 text-white text-lg md:text-xl border-4 border-white hover:bg-green-400 hover:scale-105 transition-transform uppercase active:scale-95 cursor-pointer"
          >
            Jogar
          </button>
        </div>
      )}
      
      {/* Game Over Overlay */}
      {gameState === 'GAMEOVER' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-900/90 z-20">
          <h1 className="text-4xl md:text-6xl text-red-500 mb-6 tracking-widest uppercase drop-shadow-[4px_4px_0_#000]">
            Game Over
          </h1>
          <p className="text-white text-lg md:text-2xl mb-4">Franskin te pegou!</p>
          <p className="text-yellow-300 text-2xl md:text-4xl mb-10 drop-shadow-[2px_2px_0_#000]">Score: {score}</p>
          <button 
            onClick={startGame}
            className="px-8 py-4 bg-white text-black text-lg md:text-xl border-4 border-black hover:bg-gray-200 hover:scale-105 transition-transform uppercase active:scale-95 cursor-pointer"
          >
            Tentar Novamente
          </button>
        </div>
      )}
      
      {/* Controls Hint */}
      <div className="absolute bottom-6 text-gray-400 text-[10px] md:text-xs text-center px-4 pointer-events-none">
        Pressione [ESPAÇO], [SETA PARA CIMA] ou TOQUE NA TELA para pular.
      </div>
    </div>
  );
}
