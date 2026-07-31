import { useState } from 'react';
import { useAIStore, type AIModel } from '@/shared/store/aiStore';
import { AI_PROVIDERS, getProviderById, CUSTOM_PROVIDER_ID } from '@/shared/ai/providers';
import { toast } from '@/shared/components/toast';

interface ModelConfigModalProps {
  onClose: () => void;
}

interface FormState {
  providerId: string;
  name: string;
  model: string;
  baseUrl: string;
  apiKey: string;
  temperature: string;
  maxTokens: string;
}

const EMPTY_FORM: FormState = {
  providerId: AI_PROVIDERS[0]?.id ?? CUSTOM_PROVIDER_ID,
  name: '',
  model: '',
  baseUrl: '',
  apiKey: '',
  temperature: '',
  maxTokens: '',
};

function formFromModel(m: AIModel): FormState {
  return {
    providerId: m.providerId,
    name: m.name,
    model: m.model,
    baseUrl: m.baseUrl,
    apiKey: m.apiKey,
    temperature: m.temperature != null ? String(m.temperature) : '',
    maxTokens: m.maxTokens != null ? String(m.maxTokens) : '',
  };
}

export function ModelConfigModal({ onClose }: ModelConfigModalProps) {
  const { models, activeId, addModel, updateModel, removeModel, setActive } = useAIStore();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const startEdit = (id: string | null) => {
    if (id) {
      const m = models.find((x) => x.id === id);
      if (m) setForm(formFromModel(m));
    } else {
      setForm(EMPTY_FORM);
    }
    setEditingId(id);
  };

  const applyProvider = (providerId: string) => {
    const preset = getProviderById(providerId);
    setForm((f) => ({
      ...f,
      providerId,
      name: preset?.name ?? f.name,
      baseUrl: preset?.baseUrl ?? f.baseUrl,
      model: preset?.models[0]?.id ?? f.model,
    }));
  };

  const save = () => {
    if (!form.name.trim() || !form.model.trim()) {
      toast('请填写模型名称与模型 ID', 'error');
      return;
    }
    const payload: Omit<AIModel, 'id'> = {
      providerId: form.providerId || CUSTOM_PROVIDER_ID,
      name: form.name.trim(),
      model: form.model.trim(),
      baseUrl: form.baseUrl.trim(),
      apiKey: form.apiKey.trim(),
      temperature: form.temperature ? Number(form.temperature) : undefined,
      maxTokens: form.maxTokens ? Number(form.maxTokens) : undefined,
    };
    if (editingId) {
      updateModel(editingId, payload);
      toast('模型已更新', 'success');
    } else {
      const id = addModel(payload);
      setActive(id);
      toast('模型已添加', 'success');
    }
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const inputClass =
    'w-full px-2.5 py-1.5 rounded-md text-xs bg-zw-bg-primary border border-zw-border text-zw-text-primary focus:outline-none focus:border-zw-accent';
  const labelClass = 'block text-[0.6875rem] text-zw-text-secondary mb-1';

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-zw-bg-secondary rounded-lg border border-zw-border w-full max-w-md max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-zw-border">
          <h3 className="text-sm font-bold text-zw-gold">AI 模型配置</h3>
          <button onClick={onClose} className="text-zw-text-tertiary text-xl leading-none" aria-label="关闭">
            &times;
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {models.length > 0 && (
            <div className="space-y-1">
              {models.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-md border cursor-pointer transition-colors ${
                    activeId === m.id
                      ? 'border-zw-gold/60 bg-zw-gold/10'
                      : 'border-zw-border bg-zw-bg-primary hover:border-zw-accent/40'
                  }`}
                  onClick={() => setActive(m.id)}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zw-text-primary truncate">
                      {m.name}
                      {activeId === m.id && <span className="ml-1.5 text-zw-gold">✓ 使用中</span>}
                    </div>
                    <div className="text-[0.6875rem] text-zw-text-tertiary truncate">{m.model}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={(e) => { e.stopPropagation(); startEdit(m.id); }}
                      className="px-1.5 py-0.5 rounded text-[0.6875rem] text-zw-text-secondary border border-zw-border hover:border-zw-accent hover:text-zw-accent"
                    >
                      编辑
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        removeModel(m.id);
                        toast('模型已删除', 'success');
                      }}
                      className="px-1.5 py-0.5 rounded text-[0.6875rem] text-zw-danger border border-zw-border hover:border-zw-danger"
                    >
                      删除
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {models.length === 0 && !editingId && (
            <div className="text-xs text-zw-text-secondary text-center py-4">
              尚未配置模型，AI 将使用服务端默认模型。
              <br />可添加自己的模型后使用。
            </div>
          )}

          {editingId === null && models.length > 0 && (
            <button
              onClick={() => startEdit(null)}
              className="w-full py-2 rounded-md text-xs font-medium border border-dashed border-zw-border text-zw-text-secondary hover:text-zw-gold hover:border-zw-gold/40 transition-colors"
            >
              + 添加模型
            </button>
          )}

          {editingId !== null && (
            <div className="space-y-2 border border-zw-border rounded-md p-3 bg-zw-bg-primary">
              <div>
                <label className={labelClass}>服务商</label>
                <select
                  value={form.providerId}
                  onChange={(e) => applyProvider(e.target.value)}
                  className={inputClass}
                >
                  {AI_PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                  <option value={CUSTOM_PROVIDER_ID}>自定义</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelClass}>名称</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="如 DeepSeek"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>模型 ID</label>
                  <input
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    placeholder="如 deepseek-chat"
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label className={labelClass}>接口地址 BaseURL</label>
                <input
                  value={form.baseUrl}
                  onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
                  placeholder="https://api.deepseek.com/v1"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>API Key（本地加密存储，仅用于直连模型）</label>
                <input
                  type="password"
                  value={form.apiKey}
                  onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
                  placeholder="sk-..."
                  autoComplete="off"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelClass}>Temperature（可选）</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="2"
                    value={form.temperature}
                    onChange={(e) => setForm({ ...form, temperature: e.target.value })}
                    placeholder="0.7"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Max Tokens（可选）</label>
                  <input
                    type="number"
                    min="1"
                    value={form.maxTokens}
                    onChange={(e) => setForm({ ...form, maxTokens: e.target.value })}
                    placeholder="2048"
                    className={inputClass}
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={save}
                  className="flex-1 py-2 rounded-md text-xs font-medium bg-zw-accent text-white hover:opacity-90 transition-opacity"
                >
                  保存
                </button>
                <button
                  onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}
                  className="flex-1 py-2 rounded-md text-xs font-medium border border-zw-border text-zw-text-secondary hover:border-zw-accent/40"
                >
                  取消
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
