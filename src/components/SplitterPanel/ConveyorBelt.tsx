import { useState } from 'react';
import { ConveyorBeltState, CandyType, OverflowStrategy, Carriage, BASIC_CANDY_TYPES } from '@/types';
import { CANDY_CONFIG, OVERFLOW_STRATEGY_LABELS, OVERFLOW_STRATEGY_DESCRIPTIONS } from '@/data/config';
import { ChevronDown, ChevronUp, AlertTriangle, Settings } from 'lucide-react';

interface ConveyorBeltProps {
  belt: ConveyorBeltState;
  carriages: Carriage[];
  onToggleCandyType: (candyType: CandyType) => void;
  onSetOverflowStrategy: (strategy: OverflowStrategy) => void;
  onSetPriorityCarriage: (carriageId: string | null) => void;
  onClearJam: () => void;
  beltIndex: number;
}

const BELT_COLORS = [
  { bg: 'from-rose-50 to-rose-100', border: 'border-rose-200', accent: 'bg-rose-500', light: 'bg-rose-100', text: 'text-rose-700' },
  { bg: 'from-sky-50 to-sky-100', border: 'border-sky-200', accent: 'bg-sky-500', light: 'bg-sky-100', text: 'text-sky-700' },
  { bg: 'from-amber-50 to-amber-100', border: 'border-amber-200', accent: 'bg-amber-500', light: 'bg-amber-100', text: 'text-amber-700' },
];

export default function ConveyorBelt({
  belt,
  carriages,
  onToggleCandyType,
  onSetOverflowStrategy,
  onSetPriorityCarriage,
  onClearJam,
  beltIndex,
}: ConveyorBeltProps) {
  const [expanded, setExpanded] = useState(false);
  const colors = BELT_COLORS[beltIndex % BELT_COLORS.length];
  const bufferPercent = (belt.currentBufferTotal / belt.bufferCapacity) * 100;

  const bufferCandyEntries = (Object.keys(belt.buffer) as CandyType[])
    .filter(type => belt.buffer[type] > 0 && BASIC_CANDY_TYPES.includes(type));

  return (
    <div
      className={`relative rounded-xl border-2 ${colors.border} bg-gradient-to-b ${colors.bg} shadow-sm overflow-hidden transition-all duration-300 ${belt.isJammed ? 'ring-2 ring-red-400 ring-opacity-75' : ''}`}
    >
      {belt.isJammed && (
        <div className="absolute top-0 left-0 right-0 bg-red-500 text-white text-xs px-3 py-1 flex items-center gap-1 z-10">
          <AlertTriangle className="w-3 h-3 animate-pulse" />
          <span className="font-semibold">已堵塞</span>
          <button
            onClick={onClearJam}
            className="ml-auto bg-white/20 hover:bg-white/30 px-2 py-0.5 rounded text-xs font-medium transition-colors"
          >
            清除
          </button>
        </div>
      )}

      <div className={`${belt.isJammed ? 'pt-7' : ''} p-3`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full ${colors.accent} flex items-center justify-center text-white font-bold text-sm shadow`}>
              {beltIndex + 1}
            </div>
            <div>
              <h4 className={`font-bold text-sm ${colors.text}`}>{belt.config.name}</h4>
              <p className="text-xs text-gray-500">
                暂存 {belt.currentBufferTotal}/{belt.bufferCapacity}
              </p>
            </div>
          </div>
          <button
            onClick={() => setExpanded(!expanded)}
            className={`p-1.5 rounded-lg ${colors.light} hover:brightness-95 transition-all`}
          >
            {expanded ? (
              <ChevronUp className={`w-4 h-4 ${colors.text}`} />
            ) : (
              <ChevronDown className={`w-4 h-4 ${colors.text}`} />
            )}
          </button>
        </div>

        <div className="w-full h-2 bg-white/60 rounded-full overflow-hidden mb-2">
          <div
            className={`h-full rounded-full transition-all duration-500 ${colors.accent}`}
            style={{
              width: `${Math.min(bufferPercent, 100)}%`,
              opacity: bufferPercent > 80 ? 1 : 0.7,
            }}
          />
        </div>

        <div className="flex flex-wrap gap-1 mb-2 min-h-[24px]">
          {bufferCandyEntries.length === 0 ? (
            <span className="text-xs text-gray-400 italic">暂存区为空</span>
          ) : (
            bufferCandyEntries.map(type => (
              <div
                key={type}
                className="flex items-center gap-1 bg-white/70 rounded-full px-2 py-0.5 text-xs"
              >
                <span>{CANDY_CONFIG[type].emoji}</span>
                <span className="font-semibold text-gray-700">×{belt.buffer[type]}</span>
              </div>
            ))
          )}
        </div>

        {expanded && (
          <div className="mt-3 pt-3 border-t border-gray-200/60 space-y-3 animate-fade-in">
            <div>
              <div className="flex items-center gap-1 mb-1.5">
                <Settings className="w-3 h-3 text-gray-500" />
                <label className="text-xs font-semibold text-gray-600">接收糖果类型</label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {BASIC_CANDY_TYPES.map(type => {
                  const isActive = belt.config.acceptedCandyTypes.includes(type);
                  const config = CANDY_CONFIG[type];
                  return (
                    <button
                      key={type}
                      onClick={() => onToggleCandyType(type)}
                      className={`flex items-center gap-1 px-2 py-1 rounded-lg border-2 text-xs font-medium transition-all ${isActive
                          ? 'border-transparent shadow-sm scale-105'
                          : 'bg-white/50 border-gray-200 text-gray-400 hover:border-gray-300'
                        }`}
                      style={isActive ? { backgroundColor: config.color + '30', borderColor: config.color } : {}}
                    >
                      <span className="text-base">{config.emoji}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                优先车厢
              </label>
              <select
                value={belt.config.priorityCarriageId || ''}
                onChange={e => onSetPriorityCarriage(e.target.value || null)}
                className="w-full px-2 py-1.5 text-xs rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple-300"
              >
                <option value="">无优先（自动匹配）</option>
                {carriages.map(car => {
                  const config = CANDY_CONFIG[car.candyType];
                  return (
                    <option key={car.id} value={car.id}>
                      {config.emoji} {config.name}车厢 ({car.id})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                溢出处理
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(['discard', 'redistribute', 'hold'] as OverflowStrategy[]).map(strategy => {
                  const isActive = belt.config.overflowStrategy === strategy;
                  return (
                    <button
                      key={strategy}
                      onClick={() => onSetOverflowStrategy(strategy)}
                      title={OVERFLOW_STRATEGY_DESCRIPTIONS[strategy]}
                      className={`px-1.5 py-1.5 text-xs rounded-lg border-2 font-medium transition-all ${isActive
                          ? `${colors.accent} text-white border-transparent shadow-sm`
                          : 'bg-white/50 border-gray-200 text-gray-500 hover:border-gray-300'
                        }`}
                    >
                      {OVERFLOW_STRATEGY_LABELS[strategy]}
                    </button>
                  );
                })}
              </div>
            </div>

            {belt.config.overflowStrategy && (
              <p className="text-[10px] text-gray-500 bg-white/50 rounded p-2 leading-relaxed">
                💡 {OVERFLOW_STRATEGY_DESCRIPTIONS[belt.config.overflowStrategy]}
              </p>
            )}

            {belt.jammedReason && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-2">
                <div className="flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-red-600">{belt.jammedReason}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div
        className={`h-1.5 ${colors.accent} opacity-60`}
        style={{
          animation: belt.currentBufferTotal > 0 && !belt.isJammed ? 'conveyorMove 1s linear infinite' : 'none',
          backgroundImage: `repeating-linear-gradient(90deg, transparent, transparent 8px, rgba(255,255,255,0.4) 8px, rgba(255,255,255,0.4) 16px)`,
        }}
      />
      <style>{`
        @keyframes conveyorMove {
          0% { background-position: 0 0; }
          100% { background-position: 16px 0; }
        }
      `}</style>
    </div>
  );
}
