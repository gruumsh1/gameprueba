import { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine } from './game/Engine';

interface GameStats {
  health: number;
  maxHealth: number;
  mana: number;
  maxMana: number;
  level: number;
  exp: number;
  expToNext: number;
  gold: number;
  attack: number;
  defense: number;
}

interface CombatLogEntry {
  message: string;
  type: 'damage' | 'heal' | 'info' | 'loot' | 'levelup';
  id: number;
}

interface MinimapData {
  playerPos: { x: number; z: number };
  enemies: { x: number; z: number; alive: boolean; type: string }[];
}

function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [stats, setStats] = useState<GameStats>({
    health: 100, maxHealth: 100, mana: 50, maxMana: 50,
    level: 1, exp: 0, expToNext: 100, gold: 0, attack: 15, defense: 5
  });
  const [combatLog, setCombatLog] = useState<CombatLogEntry[]>([]);
  const [minimapData, setMinimapData] = useState<MinimapData>({
    playerPos: { x: 0, z: 0 }, enemies: []
  });
  const [showControls, setShowControls] = useState(true);
  const [gameStarted, setGameStarted] = useState(false);
  const logIdRef = useRef(0);

  const handleStatsUpdate = useCallback((newStats: GameStats) => {
    setStats(newStats);
  }, []);

  const handleCombatLog = useCallback((message: string, type: CombatLogEntry['type']) => {
    logIdRef.current++;
    setCombatLog(prev => [
      { message, type, id: logIdRef.current },
      ...prev.slice(0, 20)
    ]);
  }, []);

  const handleMinimapUpdate = useCallback((playerPos: { x: number; z: number }, enemies: MinimapData['enemies']) => {
    setMinimapData({ playerPos, enemies });
  }, []);

  useEffect(() => {
    if (!gameStarted || !containerRef.current) return;

    const engine = new GameEngine(containerRef.current, {
      onStatsUpdate: handleStatsUpdate,
      onCombatLog: handleCombatLog,
      onMinimapUpdate: handleMinimapUpdate
    });
    
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.stop();
      if (containerRef.current) {
        const canvas = containerRef.current.querySelector('canvas');
        if (canvas) containerRef.current.removeChild(canvas);
      }
    };
  }, [gameStarted, handleStatsUpdate, handleCombatLog, handleMinimapUpdate]);

  useEffect(() => {
    const timer = setTimeout(() => setShowControls(false), 8000);
    return () => clearTimeout(timer);
  }, [gameStarted]);

  const healthPercent = (stats.health / stats.maxHealth) * 100;
  const manaPercent = (stats.mana / stats.maxMana) * 100;
  const expPercent = (stats.exp / stats.expToNext) * 100;

  if (!gameStarted) {
    return (
      <div className="w-screen h-screen bg-gradient-to-b from-[#0a1628] via-[#1a3a5c] to-[#0d2137] flex items-center justify-center overflow-hidden relative">
        {/* Animated background particles */}
        <div className="absolute inset-0 overflow-hidden">
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-yellow-400/20 animate-pulse"
              style={{
                width: `${4 + Math.random() * 8}px`,
                height: `${4 + Math.random() * 8}px`,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 3}s`
              }}
            />
          ))}
        </div>

        <div className="text-center z-10 px-4">
          {/* Title */}
          <div className="mb-8">
            <h1 className="text-6xl md:text-8xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-600 drop-shadow-lg tracking-wider"
              style={{ fontFamily: 'Georgia, serif', textShadow: '0 0 40px rgba(255,200,0,0.3)' }}>
              PIRATE LEGENDS
            </h1>
            <p className="text-xl md:text-2xl text-blue-200 mt-3 tracking-wide">
              ⚔️ Isla de la Aventura ⚔️
            </p>
            <p className="text-sm text-blue-300/60 mt-2">
              Un RPG de acción 2.5D inspirado en Tales of Pirates
            </p>
          </div>

          {/* Ship illustration */}
          <div className="text-6xl mb-8 animate-bounce" style={{ animationDuration: '3s' }}>
            🏴‍☠️
          </div>

          {/* Start button */}
          <button
            onClick={() => setGameStarted(true)}
            className="px-12 py-4 bg-gradient-to-r from-amber-500 to-yellow-600 text-black font-bold text-xl rounded-lg
              hover:from-amber-400 hover:to-yellow-500 transform hover:scale-105 transition-all duration-200
              shadow-lg shadow-amber-500/30 border-2 border-yellow-400/50"
          >
            ⚓ COMENZAR AVENTURA ⚓
          </button>

          {/* Features */}
          <div className="mt-8 grid grid-cols-3 gap-4 max-w-lg mx-auto text-sm text-blue-200/80">
            <div className="bg-white/5 rounded-lg p-3 backdrop-blur-sm">
              <div className="text-2xl mb-1">⚔️</div>
              <div>Combate en Tiempo Real</div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 backdrop-blur-sm">
              <div className="text-2xl mb-1">🗺️</div>
              <div>Mundo Abierto 2.5D</div>
            </div>
            <div className="bg-white/5 rounded-lg p-3 backdrop-blur-sm">
              <div className="text-2xl mb-1">📈</div>
              <div>Sistema de Niveles</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-screen h-screen overflow-hidden relative bg-black select-none">
      {/* Game Canvas Container */}
      <div ref={containerRef} className="absolute inset-0" />

      {/* HUD Overlay */}
      <div className="absolute inset-0 pointer-events-none">
        
        {/* Top Left - Player Stats */}
        <div className="absolute top-4 left-4 pointer-events-auto">
          <div className="bg-black/70 backdrop-blur-sm rounded-lg p-3 border border-amber-500/30 min-w-[250px]">
            {/* Level & Name */}
            <div className="flex items-center gap-2 mb-2">
              <div className="bg-gradient-to-r from-amber-500 to-yellow-600 text-black font-bold px-2 py-0.5 rounded text-sm">
                Lv.{stats.level}
              </div>
              <span className="text-amber-200 font-bold text-sm">Pirata Aventurero</span>
            </div>

            {/* HP Bar */}
            <div className="mb-1.5">
              <div className="flex justify-between text-xs mb-0.5">
                <span className="text-red-400 font-bold">HP</span>
                <span className="text-red-300">{stats.health}/{stats.maxHealth}</span>
              </div>
              <div className="h-4 bg-gray-800 rounded-full overflow-hidden border border-red-900/50">
                <div 
                  className="h-full bg-gradient-to-r from-red-700 to-red-500 transition-all duration-300 rounded-full relative"
                  style={{ width: `${healthPercent}%` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent rounded-full" />
                </div>
              </div>
            </div>

            {/* MP Bar */}
            <div className="mb-1.5">
              <div className="flex justify-between text-xs mb-0.5">
                <span className="text-blue-400 font-bold">MP</span>
                <span className="text-blue-300">{Math.floor(stats.mana)}/{stats.maxMana}</span>
              </div>
              <div className="h-3 bg-gray-800 rounded-full overflow-hidden border border-blue-900/50">
                <div 
                  className="h-full bg-gradient-to-r from-blue-700 to-blue-400 transition-all duration-300 rounded-full relative"
                  style={{ width: `${manaPercent}%` }}
                >
                  <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent rounded-full" />
                </div>
              </div>
            </div>

            {/* EXP Bar */}
            <div>
              <div className="flex justify-between text-xs mb-0.5">
                <span className="text-yellow-400 font-bold">EXP</span>
                <span className="text-yellow-300">{stats.exp}/{stats.expToNext}</span>
              </div>
              <div className="h-2 bg-gray-800 rounded-full overflow-hidden border border-yellow-900/50">
                <div 
                  className="h-full bg-gradient-to-r from-yellow-600 to-yellow-400 transition-all duration-300 rounded-full"
                  style={{ width: `${expPercent}%` }}
                />
              </div>
            </div>

            {/* Stats */}
            <div className="flex gap-3 mt-2 text-xs text-gray-300">
              <span>⚔️ ATK: {stats.attack}</span>
              <span>🛡️ DEF: {stats.defense}</span>
              <span>💰 {stats.gold}g</span>
            </div>
          </div>
        </div>

        {/* Top Right - Minimap */}
        <div className="absolute top-4 right-4 pointer-events-auto">
          <div className="bg-black/70 backdrop-blur-sm rounded-lg p-2 border border-amber-500/30">
            <div className="text-xs text-amber-300 text-center mb-1 font-bold">🗺️ Mapa</div>
            <div className="w-32 h-32 bg-green-900/50 rounded border border-green-700/50 relative overflow-hidden">
              {/* Water border */}
              <div className="absolute inset-0 rounded-full border-4 border-blue-800/30" />
              
              {/* Grid lines */}
              <div className="absolute inset-0 opacity-20">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={`h${i}`} className="absolute w-full h-px bg-green-400" style={{ top: `${(i + 1) * 20}%` }} />
                ))}
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={`v${i}`} className="absolute h-full w-px bg-green-400" style={{ left: `${(i + 1) * 20}%` }} />
                ))}
              </div>

              {/* Enemies */}
              {minimapData.enemies.map((enemy, i) => (
                enemy.alive && (
                  <div
                    key={i}
                    className={`absolute w-2 h-2 rounded-full ${
                      enemy.type === 'boss' ? 'bg-purple-500 w-3 h-3' :
                      enemy.type === 'skeleton' ? 'bg-gray-300' :
                      enemy.type === 'crab' ? 'bg-red-500' :
                      'bg-blue-400'
                    }`}
                    style={{
                      left: `${50 + (enemy.x / 50) * 50}%`,
                      top: `${50 + (enemy.z / 50) * 50}%`,
                      transform: 'translate(-50%, -50%)'
                    }}
                  />
                )
              ))}

              {/* Player */}
              <div
                className="absolute w-3 h-3 bg-yellow-400 rounded-full border border-yellow-200 shadow-lg shadow-yellow-400/50"
                style={{
                  left: `${50 + (minimapData.playerPos.x / 50) * 50}%`,
                  top: `${50 + (minimapData.playerPos.z / 50) * 50}%`,
                  transform: 'translate(-50%, -50%)'
                }}
              />
            </div>
          </div>
        </div>

        {/* Bottom Center - Action Bar */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-auto">
          <div className="bg-black/70 backdrop-blur-sm rounded-lg p-2 border border-amber-500/30 flex gap-2">
            {/* Attack */}
            <div className="relative group">
              <div className="w-14 h-14 bg-gradient-to-b from-red-700 to-red-900 rounded-lg border-2 border-red-500/50 flex items-center justify-center text-2xl cursor-pointer hover:border-red-400 transition-colors">
                ⚔️
              </div>
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs text-gray-400">ESPACIO</div>
            </div>

            {/* Skill */}
            <div className="relative group">
              <div className="w-14 h-14 bg-gradient-to-b from-blue-700 to-blue-900 rounded-lg border-2 border-blue-500/50 flex items-center justify-center text-2xl cursor-pointer hover:border-blue-400 transition-colors">
                🌊
              </div>
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs text-gray-400">K / E</div>
            </div>

            {/* Heal */}
            <div className="relative group">
              <div className="w-14 h-14 bg-gradient-to-b from-green-700 to-green-900 rounded-lg border-2 border-green-500/50 flex items-center justify-center text-2xl cursor-pointer hover:border-green-400 transition-colors">
                💚
              </div>
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs text-gray-400">H</div>
            </div>

            {/* Separator */}
            <div className="w-px bg-amber-500/30 mx-1" />

            {/* Info */}
            <div className="flex flex-col justify-center px-2 text-xs text-gray-400">
              <div>WASD: Mover</div>
              <div>Click: Atacar</div>
            </div>
          </div>
        </div>

        {/* Bottom Left - Combat Log */}
        <div className="absolute bottom-20 left-4 pointer-events-auto">
          <div className="bg-black/50 backdrop-blur-sm rounded-lg p-2 border border-gray-700/30 w-72 max-h-36 overflow-hidden">
            <div className="text-xs text-amber-400 font-bold mb-1">📜 Registro de Combate</div>
            <div className="space-y-0.5 overflow-y-auto max-h-24">
              {combatLog.slice(0, 8).map((entry) => (
                <div
                  key={entry.id}
                  className={`text-xs ${
                    entry.type === 'damage' ? 'text-red-300' :
                    entry.type === 'heal' ? 'text-green-300' :
                    entry.type === 'loot' ? 'text-yellow-300' :
                    entry.type === 'levelup' ? 'text-purple-300' :
                    'text-blue-300'
                  }`}
                >
                  {entry.message}
                </div>
              ))}
              {combatLog.length === 0 && (
                <div className="text-xs text-gray-500 italic">Explora la isla y combate enemigos...</div>
              )}
            </div>
          </div>
        </div>

        {/* Controls Help (auto-hide) */}
        {showControls && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-auto animate-pulse">
            <div className="bg-black/80 backdrop-blur-md rounded-xl p-6 border border-amber-500/40 text-center">
              <h3 className="text-amber-400 font-bold text-lg mb-3">🎮 Controles</h3>
              <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                <div className="text-gray-300 text-right">WASD / Flechas</div>
                <div className="text-amber-200 text-left">Mover</div>
                <div className="text-gray-300 text-right">ESPACIO / Click</div>
                <div className="text-amber-200 text-left">Atacar</div>
                <div className="text-gray-300 text-right">K / E</div>
                <div className="text-amber-200 text-left">Habilidad (AoE)</div>
                <div className="text-gray-300 text-right">H</div>
                <div className="text-amber-200 text-left">Curar (20 MP)</div>
              </div>
              <p className="text-xs text-gray-500 mt-3">Derrota enemigos para ganar EXP y oro</p>
            </div>
          </div>
        )}

        {/* Location name */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2">
          <div className="bg-black/50 backdrop-blur-sm rounded-full px-4 py-1 border border-amber-500/20">
            <span className="text-amber-300 text-sm font-bold">🏝️ Isla del Pirata - Puerto Esperanza</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
