import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatHistoryState {
  messagesByContext: Record<string, ChatMessage[]>;
  getMessages: (contextKey: string) => ChatMessage[];
  saveMessages: (contextKey: string, messages: ChatMessage[]) => void;
  clearMessages: (contextKey: string) => void;
  clearAll: () => void;
}

const MAX_MESSAGES = 100;
const MAX_CONTEXTS = 80;

export const useChatHistoryStore = create<ChatHistoryState>()(
  persist(
    (set, get) => ({
      messagesByContext: {},
      getMessages: (contextKey) => get().messagesByContext[contextKey] ?? [],
      saveMessages: (contextKey, messages) =>
        set((state) => {
          const entries = Object.entries(state.messagesByContext);
          let next = state.messagesByContext;
          if (!(contextKey in state.messagesByContext) && entries.length >= MAX_CONTEXTS) {
            const oldestKey = entries[0][0];
            next = { ...next };
            delete next[oldestKey];
          }
          return {
            messagesByContext: {
              ...next,
              [contextKey]: messages.slice(-MAX_MESSAGES),
            },
          };
        }),
      clearMessages: (contextKey) =>
        set((state) => {
          const next = { ...state.messagesByContext };
          delete next[contextKey];
          return { messagesByContext: next };
        }),
      clearAll: () => set({ messagesByContext: {} }),
    }),
    { name: 'ziwei-chat-history' }
  )
);
