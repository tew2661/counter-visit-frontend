import { useRef, useState } from 'react';
import { v4 } from 'uuid';
import SiteDialog from './SiteDialog';
import { websitesService } from '../../services/websites.service';
import type { Site } from '../../services/types';
import { ApiError, messageOf } from '../../core/http';
import { focusError, normalize } from '../../utils/forms';
import { Field } from '../../components/Field';
type Errors = Record<string, string>;
function validate(name: string, origin: string) {
  const errors: Errors = {};
  if (!normalize(name)) errors.name = 'กรุณาระบุชื่อเว็บไซต์';
  else if (normalize(name).length > 80) errors.name = 'ใช้ชื่อไม่เกิน 80 ตัวอักษร';
  try {
    const url = new URL(normalize(origin));
    if (
      !['https:', 'http:'].includes(url.protocol) ||
      url.pathname !== '/' ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      throw new Error();
  } catch {
    errors.origin = 'ระบุที่อยู่เว็บไซต์ เช่น https://shop.example.com โดยไม่ใส่ชื่อหน้าเว็บ';
  }
  return errors;
}
interface Props {
  onCreated: (site: Site) => void;
  onClose: () => void;
}
export default function NewSiteDialog({ onCreated, onClose }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [values, setValues] = useState({ name: '', origin: '' });
  const intent = useRef<{ body: string; key: string } | undefined>(undefined);
  function field(name: 'name' | 'origin') {
    return {
      name,
      required: true,
      disabled: busy,
      value: values[name],
      error: errors[name],
      onBlur: () => setValues((v) => ({ ...v, [name]: normalize(v[name]) })),
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        const next = { ...values, [name]: e.target.value };
        setValues(next);
        setError('');
        if (errors[name]) setErrors({ ...errors, [name]: validate(next.name, next.origin)[name] });
      },
    };
  }
  async function submit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const site = { name: normalize(values.name), origin: normalize(values.origin) };
    setValues(site);
    setError('');
    const invalid = validate(site.name, site.origin);
    setErrors(invalid);
    if (Object.keys(invalid).length) {
      focusError(form);
      return;
    }
    setBusy(true);
    try {
      const body = JSON.stringify(site);
      if (!globalThis.crypto?.getRandomValues) {
        setError('เบราว์เซอร์นี้สร้างรหัสคำขอไม่ได้ กรุณาใช้เบราว์เซอร์รุ่นใหม่');
        return;
      }
      if (intent.current?.body !== body) intent.current = { body, key: v4() };
      const response = await websitesService.create(site, intent.current.key);
      onCreated(response.site);
    } catch (ex) {
      if (ex instanceof ApiError && (ex.fields.name || ex.fields.origin)) {
        setErrors(ex.fields);
        focusError(form);
      } else setError(messageOf(ex));
    } finally {
      setBusy(false);
    }
  }
  return (
    <SiteDialog title="เพิ่มเว็บไซต์" onClose={onClose} busy={busy}>
      <form className="ws-form" onSubmit={submit} noValidate>
        <Field label="ชื่อเว็บไซต์" placeholder="เช่น Pine Store" {...field('name')} />
        <Field
          label="ที่อยู่เว็บไซต์"
          type="url"
          placeholder="https://shop.example.com"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby="ws-url-help"
          {...field('origin')}
        />
        <p id="ws-url-help">ระบุ http:// หรือ https:// พร้อมชื่อโดเมนและพอร์ตถ้ามี โดยไม่ใส่ชื่อหน้าเว็บ</p>
        {error && (
          <p role="alert" className="ws-error">
            {error}
          </p>
        )}
        <div className="ws-actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            ยกเลิก
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? 'กำลังบันทึก…' : 'บันทึกและรับโค้ด'}
          </button>
        </div>
      </form>
    </SiteDialog>
  );
}
