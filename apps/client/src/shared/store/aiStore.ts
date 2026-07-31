import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  createSecureStorage,
  migrateApiKeyToSecureStore,
  isEncrypted,
} from '@/shared/store/api-key-secure';

export interface AIModel {
  id: string;
  providerId: string; // 服务商 ID，'custom' 表示自定义
  name: string;
  model: string;
  baseUrl: string;
  apiKey: string;
  temperature?: number;
  maxTokens?: number;
}

interface AIState {
  models: AIModel[];
  activeId: string | null;
  addModel: (model: Omit<AIModel, 'id'>) => string;
  updateModel: (id: string, model: Partial<AIModel>) => void;
  removeModel: (id: string) => void;
  setActive: (id: string) => void;
  getActiveModel: () => AIModel | undefined;
  /** 把 localStorage 中残留的明文 apiKey 加密迁移，返回迁移数量 */
  secureMigrate: () => Promise<number>;
}

export const useAIStore = create<AIState>()(
  persist(
    (set, get) => ({
      models: [],
      activeId: null,
      addModel: (model) => {
        const id = crypto.randomUUID();
        set((state) => ({ models: [...state.models, { ...model, id }] }));
        return id;
      },
      updateModel: (id, model) => {
        set((state) => ({
          models: state.models.map((m) => (m.id === id ? { ...m, ...model } : m)),
        }));
      },
      removeModel: (id) => {
        set((state) => {
          const models = state.models.filter((m) => m.id !== id);
          let activeId = state.activeId;
          if (activeId === id) {
            activeId = models[0]?.id ?? null;
          }
          return { models, activeId };
        });
      },
      setActive: (id) => set({ activeId: id }),
      getActiveModel: () => {
        const state = get();
        // 统一兜底：activeId 失效时回退到 models[0]，保证所有调用方取模型逻辑一致
        // in-memory 始终持有明文 apiKey（由 createSecureStorage 的 getItem 解密）
        return state.models.find((m) => m.id === state.activeId) ?? state.models[0];
      },
      secureMigrate: async () => {
        // 直接操作 localStorage 把明文 apiKey 加密；与 store 解耦，避免双写竞争
        return migrateApiKeyToSecureStore();
      },
    }),
    {
      name: 'ziwei-ai-models',
      version: 2,
      // 安全存储适配器：getItem 解密 apiKey，setItem 加密 apiKey
      // in-memory 始终为明文，localStorage 始终为密文
      storage: createJSONStorage(() => createSecureStorage()),
      migrate: (persisted: unknown) => {
        // 兼容旧版数据：给缺少 providerId 的模型补上
        const p = persisted as { models?: Array<Record<string, unknown>>; activeId?: string | null };
        if (p?.models) {
          p.models = p.models.map((m) => ({
            ...m,
            providerId: (m.providerId as string) || 'custom',
            // 修复历史错误的默认模型名（deepseek-v4-flash 不存在）
            model: m.model === 'deepseek-v4-flash' ? 'deepseek-chat' : m.model,
          }));
        }
        return p as typeof persisted;
      },
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // 清理内置默认模型：id='default' 且未填写 apiKey 的 DeepSeek 预设配置
        state.models = state.models.filter(
          (m) =>
            !(
              m.id === 'default' &&
              m.providerId === 'deepseek' &&
              m.model === 'deepseek-chat' &&
              !m.apiKey
            ),
        );
        // rehydrate 后修正失效的 activeId，防止"设置页显示丢失但 AI 仍能用"的不一致
        if (state.models.length > 0) {
          const exists = state.models.some((m) => m.id === state.activeId);
          if (!exists) {
            state.activeId = state.models[0].id;
          }
        } else {
          state.activeId = null;
        }
        // 自动迁移：检测到 localStorage 中残留明文 apiKey 时异步加密（不阻塞 UI）
        // in-memory 已由 getItem 解密为明文，此处仅修正 localStorage 落盘的密文化
        try {
          const raw = localStorage.getItem('ziwei-ai-models');
          if (raw) {
            const parsed = JSON.parse(raw);
            const models = parsed?.state?.models ?? parsed?.models;
            if (Array.isArray(models)) {
              const hasPlaintext = models.some(
                (m: { apiKey?: string }) => m?.apiKey && !isEncrypted(m.apiKey),
              );
              if (hasPlaintext) {
                // 异步加密迁移，不阻塞当前渲染
                void migrateApiKeyToSecureStore();
              }
            }
          }
        } catch {
          // 读取/解析失败时忽略，不影响主流程
        }
      },
    }
  )
);
