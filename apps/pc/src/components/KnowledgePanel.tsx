import { useState } from 'react';
import {
  ALL_STARS,
  ALL_TOPICS,
  STAR_BRIEF_SEO,
  getKnowledge,
} from '@/core/seo/knowledge';
import { TOPIC_LABEL, type TopicKey } from '@/core/ziwei/db-analysis';

export function KnowledgePanel() {
  const [selectedStar, setSelectedStar] = useState<string>(ALL_STARS[0]);
  const [selectedTopic, setSelectedTopic] = useState<TopicKey>('overview');

  const knowledge = getKnowledge(selectedStar, selectedTopic);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
      {/* 主星列表 */}
      <div className="lg:col-span-1 rounded-xl border border-zw-border bg-zw-bg-secondary p-4">
        <h3 className="text-sm font-semibold text-zw-text-primary mb-3">十四主星</h3>
        <div className="grid grid-cols-4 lg:grid-cols-2 gap-2">
          {ALL_STARS.map((star) => (
            <button
              key={star}
              onClick={() => setSelectedStar(star)}
              className={`px-2 py-2 rounded-lg text-sm border transition-colors ${
                selectedStar === star
                  ? 'border-zw-accent bg-zw-accent/10 text-zw-accent'
                  : 'border-zw-border bg-zw-bg-primary text-zw-text-secondary hover:border-zw-border-focus'
              }`}
            >
              {star}
            </button>
          ))}
        </div>
      </div>

      {/* 内容区 */}
      <div className="lg:col-span-3 rounded-xl border border-zw-border bg-zw-bg-secondary p-4 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-zw-text-primary">{selectedStar}星</h2>
          <p className="text-sm text-zw-text-secondary mt-1">
            {STAR_BRIEF_SEO[selectedStar]}
          </p>
        </div>

        {/* 主题标签 */}
        <div className="flex flex-wrap gap-2">
          {ALL_TOPICS.map((topic) => (
            <button
              key={topic}
              onClick={() => setSelectedTopic(topic)}
              className={`px-3 py-1 rounded-full text-xs border transition-colors ${
                selectedTopic === topic
                  ? 'border-zw-accent bg-zw-accent/10 text-zw-accent'
                  : 'border-zw-border text-zw-text-secondary hover:border-zw-border-focus'
              }`}
            >
              {TOPIC_LABEL[topic]}
            </button>
          ))}
        </div>

        {/* 知识内容 */}
        <div className="p-4 rounded-lg border border-zw-border bg-zw-bg-primary">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium text-zw-text-primary">
              {selectedStar} · {knowledge.topicLabel}
            </h3>
            <span className="text-xs text-zw-text-tertiary">
              对应宫位：{knowledge.palaceName}
            </span>
          </div>

          {!knowledge.exists ? (
            <p className="text-sm text-zw-text-secondary">
              当前为开源占位版本，该主题详细论断内容未包含。后续可通过内容库补充或接入命理解读。
            </p>
          ) : (
            <div className="space-y-3 text-sm text-zw-text-secondary leading-relaxed">
              {knowledge.parsed.dingdiao && (
                <div>
                  <span className="text-zw-accent font-medium">一句话定调：</span>
                  {knowledge.parsed.dingdiao}
                </div>
              )}
              {knowledge.parsed.lundian && (
                <div>
                  <span className="text-zw-accent font-medium">核心论断：</span>
                  {knowledge.parsed.lundian}
                </div>
              )}
              {knowledge.parsed.yiju && (
                <div>
                  <span className="text-zw-accent font-medium">命盘依据：</span>
                  {knowledge.parsed.yiju}
                </div>
              )}
              {knowledge.parsed.chuchu && (
                <div>
                  <span className="text-zw-accent font-medium">经典出处：</span>
                  {knowledge.parsed.chuchu}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
