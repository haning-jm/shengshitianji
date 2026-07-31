import { useState } from 'react';
import { MessageSquareIcon, SparklesIcon, HomeIcon, StarIcon } from './layout/icons';
import type { ZiweiChart, Palace, Star } from '../core/ziwei/types';
import { buildSiHuaOverlay } from './TimeNav';
import { PatternList } from './PatternList';
import { PalaceDetail } from './PalaceDetail';
import { StarWiki } from './StarWiki';
import { ZiweiAIChat } from '@/shared/components/ZiweiAIChat';

interface MingPanTabsProps {
  chart: ZiweiChart;
  selectedPalace: Palace | null;
  selectedStar: Star | null;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  onSelectPalace?: (palace: Palace | null) => void;
}

const TABS = [
  { id: 'ai', label: '命理解读', icon: MessageSquareIcon },
  { id: 'patterns', label: '格局', icon: SparklesIcon },
  { id: 'palace', label: '宫位', icon: HomeIcon },
  { id: 'star', label: '星曜', icon: StarIcon },
];

export function MingPanTabs({ chart, selectedPalace, selectedStar, activeTab, onTabChange }: MingPanTabsProps) {
  const [internalTab, setInternalTab] = useState('ai');
  const currentTab = activeTab ?? internalTab;
  const setTab = onTabChange ?? setInternalTab;

  // P2-6补全：与 ChartBoard 一致地计算运限四化叠加数据，并传入 PalaceDetail
  const overlayStarSiHua: Record<string, string> = (() => {
    if (chart.scopeInfo && chart.scopeInfo.view !== 'mingpan') {
      return buildSiHuaOverlay(chart.scopeInfo.stemIndex);
    }
    return {};
  })();

  return (
    <div className="h-full flex flex-col rounded-xl border border-zw-border bg-zw-bg-secondary overflow-hidden">
      <div className="flex border-b border-zw-border">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setTab(tab.id)}
              className={[
                'flex-1 flex items-center justify-center gap-1 py-2 text-xs transition-colors',
                currentTab === tab.id
                  ? 'text-zw-gold border-b-2 border-zw-gold bg-zw-bg-primary'
                  : 'text-zw-text-secondary hover:text-zw-text-primary hover:bg-zw-bg-tertiary',
              ].join(' ')}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto p-4">
        <div style={{ display: currentTab === 'ai' ? 'block' : 'none' }} className="h-full">
          <ZiweiAIChat chart={chart} />
        </div>
        <div style={{ display: currentTab === 'patterns' ? 'block' : 'none' }} className="h-full">
          <PatternList chart={chart} />
        </div>
        <div style={{ display: currentTab === 'palace' ? 'block' : 'none' }} className="h-full">
          <PalaceDetail palace={selectedPalace} chart={chart} overlayStarSiHua={overlayStarSiHua} />
        </div>
        <div style={{ display: currentTab === 'star' ? 'block' : 'none' }} className="h-full">
          <StarWiki star={selectedStar} />
        </div>
      </div>
    </div>
  );
}
