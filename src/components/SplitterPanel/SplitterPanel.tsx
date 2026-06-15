import useGameStore from '@/store/useGameStore';
import ConveyorBelt from './ConveyorBelt';
import { CandyType, BASIC_CANDY_TYPES } from '@/types';
import { CANDY_CONFIG, SPLITTER_CONFIG } from '@/data/config';
import { GitBranch, AlertOctagon, PackageX, ArrowDownToLine, TrendingDown, RefreshCw } from 'lucide-react';

export default function SplitterPanel() {
  const {
    splitter,
    train,
    toggleBeltCandyType,
    setBeltOverflowStrategy,
    setBeltPriorityCarriage,
    clearBeltJam,
    flushBuffers,
  } = useGameStore();

  const jammedCount = splitter.jammedBelts.length;
  const totalBufferUsed = splitter.belts.reduce((s, b) => s + b.currentBufferTotal, 0);
  const totalBufferCapacity = splitter.belts.reduce((s, b) => s + b.bufferCapacity, 0);
  const crushedEntries = (Object.keys(splitter.crushedCandies) as CandyType[])
    .filter(t => splitter.crushedCandies[t] > 0 && BASIC_CANDY_TYPES.includes(t));

  return (
    <div className="rounded-2xl bg-white/70 backdrop-blur-sm shadow-lg border border-white/80 p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center shadow-md">
            <GitBranch className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-gray-800">糖果分流道</h3>
            <p className="text-xs text-gray-500">配置三条传送带，消除的糖果先经此处理</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {jammedCount > 0 && (
            <div className="flex items-center gap-1 bg-red-100 text-red-700 px-2 py-1 rounded-lg text-xs font-semibold animate-pulse">
              <AlertOctagon className="w-3.5 h-3.5" />
              {jammedCount}条堵塞
            </div>
          )}
          {splitter.totalCrushed > 0 && (
            <div className="flex items-center gap-1 bg-orange-100 text-orange-700 px-2 py-1 rounded-lg text-xs font-semibold">
              <PackageX className="w-3.5 h-3.5" />
              压坏 {splitter.totalCrushed}
            </div>
          )}
          {splitter.scorePenaltyRate > 0 && (
            <div className="flex items-center gap-1 bg-yellow-100 text-yellow-700 px-2 py-1 rounded-lg text-xs font-semibold">
              <TrendingDown className="w-3.5 h-3.5" />
              -{Math.round(splitter.scorePenaltyRate * 100)}%
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-1.5 text-xs text-gray-600">
          <ArrowDownToLine className="w-3.5 h-3.5 text-gray-500" />
          <span>
            暂存总计 <b className="text-gray-800">{totalBufferUsed}</b>/{totalBufferCapacity}
            <span className="text-gray-400 ml-1">
              （容量 {SPLITTER_CONFIG.BELT_BUFFER_CAPACITY}/条）
            </span>
          </span>
        </div>
        {totalBufferUsed > 0 && (
          <button
            onClick={flushBuffers}
            className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 hover:bg-indigo-100 font-medium transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            快速装载
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {splitter.belts.map((belt, idx) => (
          <ConveyorBelt
            key={belt.config.id}
            belt={belt}
            carriages={train.carriages}
            beltIndex={idx}
            onToggleCandyType={(type) => toggleBeltCandyType(belt.config.id, type)}
            onSetOverflowStrategy={(strategy) => setBeltOverflowStrategy(belt.config.id, strategy)}
            onSetPriorityCarriage={(cid) => setBeltPriorityCarriage(belt.config.id, cid)}
            onClearJam={() => clearBeltJam(belt.config.id)}
          />
        ))}
      </div>

      {jammedCount > 0 && (
        <div className="mt-4 p-3 bg-gradient-to-r from-red-50 to-orange-50 rounded-xl border border-red-100">
          <div className="flex items-center gap-2 mb-2">
            <AlertOctagon className="w-4 h-4 text-red-500" />
            <h4 className="text-sm font-bold text-red-700">传送带堵塞</h4>
            <button
              onClick={() => clearBeltJam()}
              className="ml-auto text-xs px-2.5 py-1 rounded-lg bg-red-500 text-white hover:bg-red-600 font-medium transition-colors"
            >
              清除全部堵塞
            </button>
          </div>
          <div className="space-y-1.5">
            {splitter.belts.filter(b => b.isJammed).map(belt => (
              <p key={belt.config.id} className="text-xs text-red-600">
                ⚠️ <b>{belt.config.name}</b>：{belt.jammedReason}
              </p>
            ))}
            <p className="text-xs text-red-500 mt-1">
              堵塞期间消除糖果会有 {Math.round(SPLITTER_CONFIG.CRUSH_ON_JAM_RATE * 100)}% 被压坏，得分降低 {Math.round(SPLITTER_CONFIG.JAM_PENALTY_RATE * 100)}%
            </p>
          </div>
        </div>
      )}

      {crushedEntries.length > 0 && (
        <div className="mt-4 p-3 bg-gradient-to-r from-orange-50 to-yellow-50 rounded-xl border border-orange-100">
          <div className="flex items-center gap-2 mb-2">
            <PackageX className="w-4 h-4 text-orange-500" />
            <h4 className="text-sm font-bold text-orange-700">压坏记录</h4>
            {splitter.scorePenaltyRate > 0 && (
              <span className="ml-2 flex items-center gap-1 bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-lg text-xs font-semibold">
                <TrendingDown className="w-3 h-3" />
                得分 -{Math.round(splitter.scorePenaltyRate * 100)}%
              </span>
            )}
          </div>
          <div className="flex items-center flex-wrap gap-2">
            <span className="text-xs text-orange-700">💥 已压坏糖果：</span>
            {crushedEntries.map(type => (
              <span
                key={type}
                className="flex items-center gap-0.5 bg-white/70 px-1.5 py-0.5 rounded-full text-xs text-orange-700"
              >
                {CANDY_CONFIG[type].emoji} ×{splitter.crushedCandies[type]}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="p-2.5 bg-purple-50/70 rounded-xl text-xs">
          <div className="font-semibold text-purple-700 mb-1">📋 接收糖果</div>
          <p className="text-purple-600/80">点击传送带展开，勾选该带接收的糖果类型</p>
        </div>
        <div className="p-2.5 bg-indigo-50/70 rounded-xl text-xs">
          <div className="font-semibold text-indigo-700 mb-1">🎯 优先车厢</div>
          <p className="text-indigo-600/80">指定传送带糖果优先装载的车厢</p>
        </div>
        <div className="p-2.5 bg-teal-50/70 rounded-xl text-xs">
          <div className="font-semibold text-teal-700 mb-1">🌀 溢出策略</div>
          <p className="text-teal-600/80">暂存满时：丢弃 / 转其他带 / 暂存（可能堵塞）</p>
        </div>
      </div>
    </div>
  );
}
