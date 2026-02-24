/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Timer, RotateCcw, Play, Info, X, ChevronRight } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Block, GameMode, GameState } from './types';
import { 
  GRID_COLS, 
  GRID_ROWS, 
  INITIAL_ROWS, 
  TARGET_MIN, 
  TARGET_MAX, 
  BLOCK_MIN, 
  BLOCK_MAX, 
  TIME_LIMIT 
} from './constants';

const generateId = () => Math.random().toString(36).substr(2, 9);

const createRow = (rowIdx: number): Block[] => {
  return Array.from({ length: GRID_COLS }, (_, colIdx) => ({
    id: generateId(),
    value: Math.floor(Math.random() * (BLOCK_MAX - BLOCK_MIN + 1)) + BLOCK_MIN,
    row: rowIdx,
    col: colIdx,
  }));
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    grid: [],
    target: 0,
    score: 0,
    selectedIds: [],
    gameOver: false,
    mode: 'classic',
    timeLeft: TIME_LIMIT,
    level: 1,
  });
  const [gameStarted, setGameStarted] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const generateTarget = useCallback((grid: Block[]) => {
    if (grid.length === 0) return Math.floor(Math.random() * (TARGET_MAX - TARGET_MIN + 1)) + TARGET_MIN;
    const possibleSum = grid
      .sort(() => 0.5 - Math.random())
      .slice(0, 3)
      .reduce((sum, b) => sum + b.value, 0);
    return Math.max(TARGET_MIN, Math.min(TARGET_MAX, possibleSum || 15));
  }, []);

  const addNewRow = useCallback(() => {
    setGameState(prev => {
      const isGameOver = prev.grid.some(b => b.row === 0);
      if (isGameOver) return { ...prev, gameOver: true };
      const movedBlocks = prev.grid.map(b => ({ ...b, row: b.row - 1 }));
      const newRow = createRow(GRID_ROWS - 1);
      return {
        ...prev,
        grid: [...movedBlocks, ...newRow],
        timeLeft: TIME_LIMIT,
      };
    });
  }, []);

  const initGame = (mode: GameMode) => {
    const initialGrid: Block[] = [];
    for (let r = GRID_ROWS - INITIAL_ROWS; r < GRID_ROWS; r++) {
      initialGrid.push(...createRow(r));
    }
    setGameState({
      grid: initialGrid,
      target: generateTarget(initialGrid),
      score: 0,
      selectedIds: [],
      gameOver: false,
      mode,
      timeLeft: TIME_LIMIT,
      level: 1,
    });
    setGameStarted(true);
  };

  useEffect(() => {
    if (gameStarted && !gameState.gameOver && gameState.mode === 'time') {
      timerRef.current = setInterval(() => {
        setGameState(prev => {
          if (prev.timeLeft <= 1) return prev; 
          return { ...prev, timeLeft: prev.timeLeft - 1 };
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [gameStarted, gameState.gameOver, gameState.mode]);

  useEffect(() => {
    if (gameState.mode === 'time' && gameState.timeLeft <= 0 && !gameState.gameOver) {
      addNewRow();
    }
  }, [gameState.timeLeft, gameState.mode, gameState.gameOver, addNewRow]);

  const [isProcessing, setIsProcessing] = useState(false);

  const handleBlockClick = (id: string) => {
    if (gameState.gameOver || isProcessing) return;

    setGameState(prev => {
      const isSelected = prev.selectedIds.includes(id);
      const newSelectedIds = isSelected
        ? prev.selectedIds.filter(sid => sid !== id)
        : [...prev.selectedIds, id];
      
      const currentSum = prev.grid
        .filter(b => newSelectedIds.includes(b.id))
        .reduce((sum, b) => sum + b.value, 0);

      if (currentSum === prev.target) {
        setIsProcessing(true);
        confetti({
          particleCount: 60,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#d4af37', '#f9e29c', '#ffffff']
        });

        setTimeout(() => {
          setGameState(latest => {
            const remainingGrid = latest.grid.filter(b => !newSelectedIds.includes(b.id));
            const newScore = latest.score + (newSelectedIds.length * 10);
            
            if (latest.mode === 'classic' && remainingGrid.some(b => b.row === 0)) {
              return { ...latest, gameOver: true };
            }

            let nextGrid = remainingGrid;
            if (latest.mode === 'classic') {
              nextGrid = nextGrid.map(b => ({ ...b, row: b.row - 1 }));
              nextGrid.push(...createRow(GRID_ROWS - 1));
            }

            setIsProcessing(false);
            return {
              ...latest,
              grid: nextGrid,
              score: newScore,
              selectedIds: [],
              target: generateTarget(nextGrid),
              timeLeft: TIME_LIMIT,
            };
          });
        }, 300);

        return { ...prev, selectedIds: newSelectedIds };
      } else if (currentSum > prev.target) {
        return { ...prev, selectedIds: [] };
      }

      return { ...prev, selectedIds: newSelectedIds };
    });
  };

  const currentSum = gameState.grid
    .filter(b => gameState.selectedIds.includes(b.id))
    .reduce((sum, b) => sum + b.value, 0);

  if (!gameStarted) {
    return (
      <div className="min-h-screen casino-gradient flex items-center justify-center p-4 font-sans text-white">
        <div className="max-w-md w-full bg-wood border-4 border-gold p-8 shadow-[0_20px_50px_rgba(0,0,0,0.5)] rounded-3xl relative overflow-hidden">
          {/* Decorative felt pattern */}
          <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '20px 20px' }} />
          
          <div className="relative z-10 text-center">
            <h1 className="text-6xl font-serif font-black uppercase tracking-tighter mb-2 italic text-gold drop-shadow-lg">数字大满贯</h1>
            <p className="text-xs font-mono opacity-80 mb-10 uppercase tracking-[0.3em] text-gold-light">CASINO NUMBER PUZZLE</p>
            
            <div className="space-y-6">
              <button 
                onClick={() => initGame('classic')}
                className="w-full group relative flex items-center justify-between p-6 bg-felt border-2 border-gold rounded-2xl hover:bg-felt-dark transition-all duration-300 shadow-xl"
              >
                <div className="text-left">
                  <span className="block text-2xl font-serif font-bold text-gold-light">经典模式</span>
                  <span className="text-xs opacity-70 text-white">每次成功消除后新增一行</span>
                </div>
                <div className="w-10 h-10 rounded-full border-2 border-gold flex items-center justify-center group-hover:bg-gold group-hover:text-felt transition-colors">
                  <ChevronRight />
                </div>
              </button>

              <button 
                onClick={() => initGame('time')}
                className="w-full group relative flex items-center justify-between p-6 bg-felt border-2 border-gold rounded-2xl hover:bg-felt-dark transition-all duration-300 shadow-xl"
              >
                <div className="text-left">
                  <span className="block text-2xl font-serif font-bold text-gold-light">计时模式</span>
                  <span className="text-xs opacity-70 text-white">在倒计时结束前完成求和</span>
                </div>
                <div className="w-10 h-10 rounded-full border-2 border-gold flex items-center justify-center group-hover:bg-gold group-hover:text-felt transition-colors">
                  <ChevronRight />
                </div>
              </button>

              <button 
                onClick={() => setShowInstructions(true)}
                className="w-full flex items-center justify-center gap-2 p-3 text-sm font-medium text-gold-light opacity-80 hover:opacity-100 transition-opacity"
              >
                <Info size={18} />
                游戏规则
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {showInstructions && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 z-50"
            >
              <motion.div 
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="bg-felt border-4 border-gold max-w-sm w-full p-8 rounded-3xl shadow-[0_0_50px_rgba(212,175,55,0.3)]"
              >
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-3xl font-serif font-black text-gold italic">玩法说明</h2>
                  <button onClick={() => setShowInstructions(false)} className="text-gold hover:scale-110 transition-transform"><X /></button>
                </div>
                <ul className="space-y-5 text-sm text-white/90">
                  <li className="flex gap-4">
                    <div className="w-8 h-8 rounded-full border-2 border-gold text-gold flex items-center justify-center flex-shrink-0 font-bold">1</div>
                    <p>点击筹码，使其数字之和等于顶部的 <strong className="text-gold-light">目标值</strong>。</p>
                  </li>
                  <li className="flex gap-4">
                    <div className="w-8 h-8 rounded-full border-2 border-gold text-gold flex items-center justify-center flex-shrink-0 font-bold">2</div>
                    <p>筹码无需相邻，您可以选择棋盘上任意位置的数字。</p>
                  </li>
                  <li className="flex gap-4">
                    <div className="w-8 h-8 rounded-full border-2 border-gold text-gold flex items-center justify-center flex-shrink-0 font-bold">3</div>
                    <p>如果筹码堆积到最顶层，则 <strong className="text-red-400">游戏结束</strong>。</p>
                  </li>
                  <li className="flex gap-4">
                    <div className="w-8 h-8 rounded-full border-2 border-gold text-gold flex items-center justify-center flex-shrink-0 font-bold">4</div>
                    <p><strong className="text-gold-light">经典模式</strong>：每次消除后底部新增一行。<br/><strong className="text-gold-light">计时模式</strong>：倒计时结束强制新增一行。</p>
                  </li>
                </ul>
                <button 
                  onClick={() => setShowInstructions(false)}
                  className="w-full mt-10 p-4 bg-gold text-felt font-black uppercase tracking-widest rounded-xl hover:bg-gold-light transition-colors shadow-lg"
                >
                  开始挑战
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="min-h-screen casino-gradient flex flex-col items-center font-sans text-white p-4">
      {/* Header Info Bar */}
      <div className="w-full max-w-[420px] mb-8 flex flex-col gap-6">
        <div className="flex justify-between items-center bg-black/30 p-4 rounded-2xl border border-gold/30 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gold rounded-lg text-felt">
              <Trophy size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-gold-light opacity-60">当前得分</p>
              <p className="text-2xl font-black font-mono leading-none">{gameState.score.toLocaleString()}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-widest text-gold-light opacity-60">{gameState.mode === 'classic' ? '经典模式' : '计时模式'}</p>
            <h1 className="text-xl font-serif font-black text-gold italic">数字大满贯</h1>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="bg-felt-dark border-2 border-gold p-5 rounded-2xl shadow-xl flex flex-col items-center relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-1 bg-gold/30" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-gold-light mb-2">目标值</span>
            <span className="text-5xl font-black font-mono text-gold drop-shadow-[0_0_10px_rgba(212,175,55,0.5)]">{gameState.target}</span>
          </div>
          <div className="bg-felt-dark border-2 border-gold p-5 rounded-2xl shadow-xl flex flex-col items-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gold/30" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-gold-light mb-2">当前总和</span>
            <span className={`text-5xl font-black font-mono transition-colors duration-300 ${currentSum > gameState.target ? 'text-red-500' : currentSum === gameState.target ? 'text-emerald-400' : 'text-white'}`}>
              {currentSum}
            </span>
          </div>
        </div>

        {gameState.mode === 'time' && (
          <div className="w-full h-3 bg-black/40 rounded-full border border-gold/30 overflow-hidden p-0.5">
            <motion.div 
              className="h-full bg-gold rounded-full shadow-[0_0_10px_rgba(212,175,55,0.8)]"
              initial={{ width: '100%' }}
              animate={{ width: `${(gameState.timeLeft / TIME_LIMIT) * 100}%` }}
              transition={{ duration: 1, ease: 'linear' }}
            />
          </div>
        )}
      </div>

      {/* Game Board Table */}
      <div 
        className="relative bg-felt border-[12px] border-wood rounded-[40px] shadow-[0_30px_60px_rgba(0,0,0,0.6),inset_0_0_100px_rgba(0,0,0,0.4)] overflow-hidden"
        style={{ 
          width: 'min(92vw, 420px)', 
          height: 'min(130vw, 540px)',
          display: 'grid',
          gridTemplateColumns: `repeat(${GRID_COLS}, 1fr)`,
          gridTemplateRows: `repeat(${GRID_ROWS}, 1fr)`,
        }}
      >
        {/* Table Felt Texture */}
        <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
        
        {/* Danger Zone Indicator */}
        <div className="absolute top-0 left-0 w-full h-[10%] bg-red-600/10 pointer-events-none border-b-2 border-dashed border-red-500/30 flex items-center justify-center">
          <span className="text-[10px] font-bold text-red-500/40 tracking-[0.5em] uppercase">DANGER ZONE</span>
        </div>

        <AnimatePresence mode="popLayout">
          {gameState.grid.map((block) => (
            <motion.button
              key={block.id}
              layout
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1, x: 0, y: 0 }}
              exit={{ scale: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              onClick={() => handleBlockClick(block.id)}
              className={`
                absolute flex items-center justify-center text-2xl font-black font-mono transition-all duration-200
                rounded-full m-1 border-4 chip-shadow
                ${gameState.selectedIds.includes(block.id) 
                  ? 'bg-gold text-felt border-white scale-110 z-20 shadow-[0_0_20px_rgba(255,255,255,0.5)]' 
                  : 'bg-white text-felt border-gray-200 hover:scale-105 hover:border-gold'
                }
                ${block.row === 0 ? 'animate-pulse ring-4 ring-red-500 ring-opacity-50' : ''}
              `}
              style={{
                width: `calc(${100 / GRID_COLS}% - 8px)`,
                height: `calc(${100 / GRID_ROWS}% - 8px)`,
                left: `calc(${(block.col / GRID_COLS) * 100}% + 4px)`,
                top: `calc(${(block.row / GRID_ROWS) * 100}% + 4px)`,
              }}
            >
              <div className="absolute inset-1 rounded-full border-2 border-dashed border-current opacity-20" />
              {block.value}
            </motion.button>
          ))}
        </AnimatePresence>

        {/* Game Over Overlay */}
        <AnimatePresence>
          {gameState.gameOver && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-black/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-8 text-white text-center"
            >
              <motion.div
                initial={{ scale: 0.5, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="bg-wood border-4 border-gold p-10 rounded-[40px] shadow-2xl"
              >
                <h2 className="text-5xl font-serif font-black text-gold italic mb-4">游戏结束</h2>
                <div className="mb-10">
                  <p className="text-xs font-mono text-gold-light opacity-60 uppercase tracking-widest mb-1">最终得分</p>
                  <p className="text-6xl font-black font-mono text-white">{gameState.score}</p>
                </div>
                
                <div className="flex flex-col gap-4">
                  <button 
                    onClick={() => initGame(gameState.mode)}
                    className="flex items-center justify-center gap-3 bg-gold text-felt p-5 rounded-2xl font-black uppercase tracking-widest hover:bg-gold-light transition-all shadow-lg active:scale-95"
                  >
                    <RotateCcw size={24} /> 再来一局
                  </button>
                  <button 
                    onClick={() => setGameStarted(false)}
                    className="flex items-center justify-center gap-3 border-2 border-gold text-gold p-5 rounded-2xl font-black uppercase tracking-widest hover:bg-gold/10 transition-all active:scale-95"
                  >
                    返回主页
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Controls */}
      <div className="mt-10 flex gap-6">
        <button 
          onClick={() => setGameStarted(false)}
          className="w-14 h-14 flex items-center justify-center bg-black/30 border-2 border-gold rounded-full text-gold hover:bg-gold hover:text-felt transition-all shadow-lg active:scale-90"
          title="退出"
        >
          <X size={24} />
        </button>
        <button 
          onClick={() => initGame(gameState.mode)}
          className="w-14 h-14 flex items-center justify-center bg-black/30 border-2 border-gold rounded-full text-gold hover:bg-gold hover:text-felt transition-all shadow-lg active:scale-90"
          title="重置"
        >
          <RotateCcw size={24} />
        </button>
      </div>
    </div>
  );
}
