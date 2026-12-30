export function normalize(value: string, trim = true) {
  return trim ? value.trim() : value;
}
export function focusError(form: HTMLFormElement) {
  requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}
