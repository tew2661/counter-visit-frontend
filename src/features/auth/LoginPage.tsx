import { useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import { Brand } from '../../components/Brand';
import { focusError, normalize } from '../../utils/forms';
import { Field } from '../../components/Field';
import type { LoginState } from './useAuth';
export function LoginPage({
  state,
  onLogin,
}: {
  state: LoginState;
  onLogin: (password?: string) => void;
}) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  return (
    <div className="entry">
      <form
        className="panel"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (state.busy) return;
          if (state.login && !password) {
            setError('กรุณาระบุรหัสผ่าน');
            focusError(e.currentTarget);
            return;
          }
          onLogin(state.login ? normalize(password, false) : undefined);
        }}
      >
        <Brand />
        <h1>เข้าสู่ระบบผู้ดูแล</h1>
        {state.login && (
          <>
            <Field label="ชื่อผู้ใช้" autoComplete="username" readOnly value="admin" />
            <Field
              label="รหัสผ่าน"
              type="password"
              required
              autoComplete="current-password"
              name="password"
              value={password}
              error={error}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
            />
          </>
        )}
        {state.error && (
          <p role="alert" className="error">
            {state.error}
          </p>
        )}
        <button className="btn primary" disabled={state.busy}>
          <LockKeyhole />
          {state.login ? 'เข้าสู่ระบบ' : 'เชื่อมต่ออีกครั้ง'}
        </button>
        <div className="mt-5 flex justify-center gap-5 text-sm">
          {[1, 2, 3].map((i) => (
            <a className="link" href={'/web' + i + '/'} key={i}>
              Web {i}
            </a>
          ))}
        </div>
      </form>
    </div>
  );
}
