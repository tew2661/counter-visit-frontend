import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hiddenLabel?: boolean;
  actions?: ReactNode;
};
export function Field({ label, hiddenLabel, error, actions, type = 'text', ...props }: Props) {
  const id = useId();
  const [reveal, setReveal] = useState(false);
  return (
    <div className="form-field">
      <label htmlFor={id} className={hiddenLabel ? 'sr-only' : ''}>
        <span>
          {label}
          {props.required && (
            <span className="text-red-700" aria-hidden>
              {' '}
              *
            </span>
          )}
        </span>
      </label>
      <div className="relative flex items-center gap-1">
        <input
          {...props}
          id={id}
          type={type === 'password' && reveal ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={error ? id + '-error' : props['aria-describedby']}
        />
        {type === 'password' && (
          <button
            type="button"
            className="absolute right-2 grid size-8 place-items-center"
            aria-label={reveal ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
            onClick={() => setReveal(!reveal)}
          >
            {reveal ? <EyeOff /> : <Eye />}
          </button>
        )}
        {actions}
      </div>
      {error && (
        <span id={id + '-error'} className="error text-sm" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
