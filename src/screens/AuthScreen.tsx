import React, { useState, useEffect } from 'react';
import { supabase } from '../supabase';

export default function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);

  // 检测密码重置回调
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes('type=recovery')) {
      setIsResetMode(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    if (isRegister) {
      const { error: err } = await supabase.auth.signUp({ email, password });
      if (err) {
        setError(err.message);
      } else {
        setMessage('注册成功！请检查邮箱验证链接，点击后即可登录。');
      }
    } else {
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) {
        setError(err.message);
      }
    }
    setLoading(false);
  };

  const handleResetPassword = async () => {
    if (!email) {
      setError('请先输入邮箱地址');
      return;
    }
    setError('');
    setMessage('');
    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email);
    if (err) {
      setError(err.message);
    } else {
      setMessage('密码重置邮件已发送，请检查邮箱。');
    }
    setLoading(false);
  };

  const handleSetNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    if (err) {
      setError(err.message);
    } else {
      setMessage('密码修改成功！正在跳转...');
      setTimeout(() => {
        window.location.hash = '';
        setIsResetMode(false);
        setMessage('');
      }, 1500);
    }
    setLoading(false);
  };

  // 密码重置模式：显示设新密码表单
  if (isResetMode) {
    return (
      <div className="screen lock-screen">
        <div className="lock-card">
          <div className="lock-icon">🔑</div>
          <h2 className="lock-title">设置新密码</h2>

          <form onSubmit={handleSetNewPassword} style={{ width: '100%' }}>
            <input
              type="password"
              className="lock-input"
              placeholder="新密码（至少 6 位）"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              autoFocus
              required
              minLength={6}
            />

            {error && <p className="lock-error">{error}</p>}
            {message && <p className="lock-msg">{message}</p>}

            <button className="lock-btn" type="submit" disabled={loading}>
              {loading ? '请稍候...' : '确认修改'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="screen lock-screen">
      <div className="lock-card">
        <div className="lock-icon">🇯🇵</div>
        <h2 className="lock-title">日语随身听</h2>

        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          <input
            type="email"
            className="lock-input"
            placeholder="邮箱"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setError(''); }}
            autoFocus
            required
          />
          <input
            type="password"
            className="lock-input"
            placeholder="密码（至少 6 位）"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(''); }}
            required
            minLength={6}
          />

          {error && <p className="lock-error">{error}</p>}
          {message && <p className="lock-msg">{message}</p>}

          <button className="lock-btn" type="submit" disabled={loading}>
            {loading ? '请稍候...' : isRegister ? '注册' : '登录'}
          </button>
        </form>

        <button
          className="lock-switch"
          onClick={() => { setIsRegister(!isRegister); setError(''); setMessage(''); }}
        >
          {isRegister ? '已有账号？点击登录' : '没有账号？点击注册'}
        </button>
        {!isRegister && (
          <button className="lock-switch" onClick={handleResetPassword} style={{ display: 'block', margin: '8px auto 0' }}>
            忘记密码？
          </button>
        )}
      </div>
    </div>
  );
}
