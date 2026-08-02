import React, { useState } from 'react';
import { useAppState } from '../AppContext';
import { saveSettings } from '../db';

interface Props {
  onUnlock: () => void;
}

export default function PasswordScreen({ onUnlock }: Props) {
  const { settings, refresh } = useAppState();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [step, setStep] = useState<'enter' | 'set'>(
    settings.password ? 'enter' : 'set'
  );

  const handleEnter = () => {
    if (password === settings.password) {
      onUnlock();
    } else {
      setError('密码错误');
      setPassword('');
    }
  };

  const handleSetPassword = async () => {
    if (password.length < 4) {
      setError('密码至少 4 位');
      return;
    }
    if (password !== confirm) {
      setError('两次输入不一致');
      return;
    }
    await saveSettings({ ...settings, password });
    refresh();
    onUnlock();
  };

  return (
    <div className="screen lock-screen">
      <div className="lock-card">
        <div className="lock-icon">🔒</div>
        <h2 className="lock-title">日语随身听</h2>

        {step === 'enter' && (
          <>
            <p className="lock-desc">请输入密码</p>
            <input
              type="password"
              className="lock-input"
              placeholder="输入密码"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleEnter()}
              autoFocus
            />
            {error && <p className="lock-error">{error}</p>}
            <button className="lock-btn" onClick={handleEnter}>解锁</button>
          </>
        )}

        {step === 'set' && (
          <>
            <p className="lock-desc">首次使用，请设置密码</p>
            <input
              type="password"
              className="lock-input"
              placeholder="设置密码（至少4位）"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(''); }}
              autoFocus
            />
            <input
              type="password"
              className="lock-input"
              placeholder="确认密码"
              value={confirm}
              onChange={(e) => { setConfirm(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleSetPassword()}
            />
            {error && <p className="lock-error">{error}</p>}
            <button className="lock-btn" onClick={handleSetPassword}>设置密码</button>
          </>
        )}
      </div>
    </div>
  );
}
