import StatusBar from '@/components/StatusBar/StatusBar';
import GameBoard from '@/components/Board/GameBoard';
import TrainPanel from '@/components/Train/TrainPanel';
import StationOrderPanel from '@/components/Station/StationOrderPanel';
import StatsPanel from '@/components/StatsPanel/StatsPanel';
import DispatchResultModal from '@/components/DispatchResultModal/DispatchResultModal';
import GameOverModal from '@/components/GameOverModal/GameOverModal';
import SplitterPanel from '@/components/SplitterPanel/SplitterPanel';
import { getStationProgress } from '@/engine/contractSystem';
import useGameStore from '@/store/useGameStore';
import { Train, Candy, ArrowDown } from 'lucide-react';

export default function Home() {
  const { profile } = useGameStore();
  const { current, next, progress } = getStationProgress(profile.reputation);

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-pink-50 to-purple-50">
      <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-purple-200/30 to-transparent pointer-events-none" />

      <div className="relative max-w-6xl mx-auto p-4 sm:p-6">
        <header className="text-center mb-6">
          <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 bg-clip-text text-transparent mb-2">
            🍬 糖果列车 🚂
          </h1>
          <p className="text-gray-500 text-sm">交换糖果，装满列车，送往各地！</p>
        </header>

        {next && (
          <div className="mb-4 p-3 bg-white/60 backdrop-blur rounded-xl shadow-sm">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-gray-600">
                下一车站: <b className="text-purple-600">{next.name}</b>
              </span>
              <span className="text-gray-500">
                {profile.reputation} / {next.reputationRequired} 信誉
              </span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-400 to-pink-400 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <StatusBar />

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div>
              <div className="mb-3 flex items-center gap-2 text-gray-600">
                <Candy className="w-5 h-5" />
                <span className="font-medium">消除棋盘</span>
                <span className="text-xs text-gray-400 ml-auto">点击相邻糖果交换</span>
              </div>
              <GameBoard />
            </div>

            <div className="flex justify-center">
              <div className="flex flex-col items-center gap-1 text-gray-400">
                <ArrowDown className="w-6 h-6 animate-bounce" />
                <span className="text-xs font-medium">消除的糖果经分流道处理</span>
              </div>
            </div>

            <SplitterPanel />
          </div>

          <div className="space-y-6">
            <div>
              <div className="mb-3 flex items-center gap-2 text-gray-600">
                <Train className="w-5 h-5" />
                <span className="font-medium">列车装载</span>
              </div>
              <TrainPanel />
            </div>

            <div>
              <div className="mb-3 flex items-center gap-2 text-gray-600">
                <span className="text-xl">📍</span>
                <span className="font-medium">当前订单</span>
              </div>
              <StationOrderPanel />
            </div>
          </div>
        </div>

        <div className="mt-8 p-4 bg-white/40 backdrop-blur rounded-xl">
          <h3 className="font-bold text-gray-700 mb-2">🎮 游戏说明</h3>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• 点击两个相邻的糖果进行交换，三个或更多相同糖果连成一线即可消除</li>
            <li>• 消除的糖果首先进入分流道的三条传送带（可配置接收类型、优先车厢、溢出策略）</li>
            <li>• 传送带暂存糖果并装载到列车，暂存满时根据溢出策略丢弃、转移或堵塞</li>
            <li>• <b className="text-red-600">规则冲突或堵塞时</b>：糖果会被压坏（50%），得分降低30%！</li>
            <li>• 观察车站订单需求，决定何时发车；匹配度高获得奖励，错装会被扣除罚金</li>
            <li>• 完成订单获得信誉，解锁更多车站</li>
            <li>• 4连消生成炸弹糖（范围消除），5连消生成彩虹糖（消除同色）</li>
          </ul>
        </div>

        <footer className="mt-6 text-center text-xs text-gray-400">
          糖果列车 © 2024 | 数据存储在本地浏览器中
        </footer>
      </div>

      <StatsPanel />
      <DispatchResultModal />
      <GameOverModal />
    </div>
  );
}
