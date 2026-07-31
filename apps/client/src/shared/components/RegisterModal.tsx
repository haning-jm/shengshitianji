import { useState, useEffect } from 'react';
import { register, login } from '@/shared/api/auth';

interface RegisterModalProps {
  onSuccess: () => void;
  onClose: () => void;
}

export function RegisterModal({ onSuccess, onClose }: RegisterModalProps) {
  const [tab, setTab] = useState<'register' | 'login'>('register');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  const handleRegister = async () => {
    const u = username.trim();
    if (!u) { setMessage('请输入用户名'); return; }
    if (u.length < 2) { setMessage('用户名至少 2 个字符'); return; }
    if (password.length < 6) { setMessage('密码至少 6 位'); return; }
    if (password !== confirmPassword) { setMessage('两次密码不一致'); return; }

    setLoading(true);
    setMessage('');
    try {
      await register(u, password);
      setSuccess(true);
      setMessage('注册成功！');
      setTimeout(() => onSuccess(), 600);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '注册失败');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    const u = username.trim();
    if (!u) { setMessage('请输入用户名'); return; }
    if (!password) { setMessage('请输入密码'); return; }

    setLoading(true);
    setMessage('');
    try {
      await login(u, password);
      setSuccess(true);
      setMessage('登录成功！');
      setTimeout(() => onSuccess(), 600);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '登录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'register') {
      handleRegister();
    } else {
      handleLogin();
    }
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-zw-bg-secondary rounded-xl border border-zw-border p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-zw-text">
            注册账号
          </h3>
          <button
            onClick={onClose}
            className="text-zw-text-secondary hover:text-zw-text text-xl leading-none p-1"
            aria-label="关闭"
          >
            &times;
          </button>
        </div>
        <p className="text-xs text-zw-text-secondary text-center">
          注册即享 5 次免费解读
        </p>

        {/* Tabs */}
        <div className="flex rounded-lg bg-zw-bg border border-zw-border p-0.5">
          <button
            onClick={() => { setTab('register'); setMessage(''); }}
            className={`flex-1 py-2 text-sm rounded-md font-medium transition-colors ${
              tab === 'register' ? 'bg-zw-accent text-white' : 'text-zw-text-secondary'
            }`}
          >
            注册
          </button>
          <button
            onClick={() => { setTab('login'); setMessage(''); }}
            className={`flex-1 py-2 text-sm rounded-md font-medium transition-colors ${
              tab === 'login' ? 'bg-zw-accent text-white' : 'text-zw-text-secondary'
            }`}
          >
            登录
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs text-zw-text-secondary mb-1">用户名</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="2-20位，支持中文"
              className="w-full px-3 py-2 rounded-md bg-zw-bg-secondary border border-zw-border text-sm text-zw-text placeholder:text-zw-text-tertiary focus:outline-none focus:border-zw-accent"
              autoComplete="username"
            />
          </div>

          <div>
            <label className="block text-xs text-zw-text-secondary mb-1">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tab === 'register' ? '至少 6 位密码' : '输入密码'}
              className="w-full px-3 py-2 rounded-md bg-zw-bg-secondary border border-zw-border text-sm text-zw-text placeholder:text-zw-text-tertiary focus:outline-none focus:border-zw-accent"
              autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
            />
          </div>

          {tab === 'register' && (
            <div>
              <label className="block text-xs text-zw-text-secondary mb-1">确认密码</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="再次输入密码"
                className="w-full px-3 py-2 rounded-md bg-zw-bg-secondary border border-zw-border text-sm text-zw-text placeholder:text-zw-text-tertiary focus:outline-none focus:border-zw-accent"
                autoComplete="new-password"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-md bg-zw-accent text-white font-medium active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {loading ? '处理中...' : tab === 'register' ? '注册' : '登录'}
          </button>
        </form>

        {message && (
          <p className={`text-xs text-center ${success ? 'text-zw-success' : 'text-zw-danger'}`}>
            {message}
          </p>
        )}
      </div>
    </div>
  );
}