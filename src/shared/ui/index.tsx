/**
 * Design-system primitives. Every screen is built from these,
 * so restyling happens here + styles/app.css, not in each page.
 */
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Info,
  Minus,
  Plus,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import React, { useEffect } from 'react';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'brand';

const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(' ');

/* Button ------------------------------------------------------------ */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  block?: boolean;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
}
export function Button({
  variant = 'primary',
  size = 'md',
  block,
  icon: Icon,
  iconRight: IconRight,
  className,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const iconSize = size === 'sm' ? 14 : 16;
  return (
    <button
      type={type}
      className={cx('btn', `btn-${variant}`, size !== 'md' && `btn-${size}`, block && 'btn-block', className)}
      {...rest}
    >
      {Icon && <Icon size={iconSize} />}
      {children}
      {IconRight && <IconRight size={iconSize} />}
    </button>
  );
}

/* Card -------------------------------------------------------------- */
export function Card({
  children,
  className,
  pad,
  ...rest
}: React.HTMLAttributes<HTMLDivElement> & { pad?: boolean }) {
  return (
    <div className={cx('card', pad && 'card-pad', className)} {...rest}>
      {children}
    </div>
  );
}
export function CardHeader({ title, subtitle, action }: { title: React.ReactNode; subtitle?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="card-head row-between">
      <div>
        <h3>{title}</h3>
        {subtitle && <p className="subtle" style={{ marginTop: 2 }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* Badge ------------------------------------------------------------- */
export function Badge({ tone = 'neutral', icon: Icon, children }: { tone?: Tone; icon?: LucideIcon; children: React.ReactNode }) {
  return (
    <span className={cx('badge', tone !== 'neutral' && `badge-${tone}`)}>
      {Icon && <Icon size={12} />}
      {children}
    </span>
  );
}

/* Alert ------------------------------------------------------------- */
const alertIcons: Record<string, LucideIcon> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
};
export function Alert({
  tone = 'info',
  title,
  children,
  action,
}: {
  tone?: 'info' | 'success' | 'warning' | 'danger';
  title?: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const Icon = alertIcons[tone];
  return (
    <div className={`alert alert-${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon size={18} />
      <div className="grow">
        {title && <div className="alert-title">{title}</div>}
        {children && <div>{children}</div>}
      </div>
      {action}
    </div>
  );
}

/* Page header ------------------------------------------------------- */
export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  back?: { label: string; onClick: () => void };
}) {
  return (
    <div>
      {back && (
        <button className="back-link" onClick={back.onClick}>
          <ArrowLeft size={16} /> {back.label}
        </button>
      )}
      <div className="page-head">
        <div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        {actions && <div className="row wrap">{actions}</div>}
      </div>
    </div>
  );
}

/* Empty state ------------------------------------------------------- */
export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon size={24} /></div>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}

/* Form fields ------------------------------------------------------- */
export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: Array<{ value: T; label: string }>; onChange: (v: T) => void; label: string }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function QuantityStepper({ value, onChange, min = 1, max = 99 }: { value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  const set = (n: number) => onChange(Math.min(max, Math.max(min, Number.isFinite(n) ? Math.floor(n) : min)));
  return (
    <div className="qty">
      <button type="button" aria-label="Decrease" onClick={() => set(value - 1)} disabled={value <= min}><Minus size={16} /></button>
      <input aria-label="Quantity" inputMode="numeric" value={value} onChange={(e) => set(Number(e.target.value))} />
      <button type="button" aria-label="Increase" onClick={() => set(value + 1)} disabled={value >= max}><Plus size={16} /></button>
    </div>
  );
}

export function Choice({
  checked,
  disabled,
  onSelect,
  icon: Icon,
  title,
  description,
  aside,
}: {
  checked: boolean;
  disabled?: boolean;
  onSelect: () => void;
  icon?: LucideIcon;
  title: React.ReactNode;
  description?: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      className="choice"
      aria-checked={checked}
      aria-disabled={disabled}
      onClick={() => !disabled && onSelect()}
    >
      {Icon && <span className="choice-icon"><Icon size={20} /></span>}
      <span className="grow">
        <span style={{ display: 'block', fontWeight: 600 }}>{title}</span>
        {description && <span className="subtle" style={{ display: 'block', marginTop: 2 }}>{description}</span>}
      </span>
      {aside}
    </button>
  );
}

/* Stepper ----------------------------------------------------------- */
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="steps" style={{ listStyle: 'none', padding: 0 }}>
      {steps.map((label, i) => (
        <li key={label} className={cx('step', i < current && 'is-done', i === current && 'is-active')}>
          <span className="step-dot">{i < current ? <Check size={14} /> : i + 1}</span>
          <span className="step-label">{label}</span>
          {i < steps.length - 1 && <span className="step-line" />}
        </li>
      ))}
    </ol>
  );
}

/* Stat -------------------------------------------------------------- */
export function Stat({ label, value, icon: Icon, hint }: { label: string; value: React.ReactNode; icon?: LucideIcon; hint?: React.ReactNode }) {
  return (
    <Card className="stat">
      <div className="stat-label">{Icon && <Icon size={16} />} {label}</div>
      <div className="stat-value">{value}</div>
      {hint && <div className="subtle" style={{ marginTop: 4 }}>{hint}</div>}
    </Card>
  );
}

/* Toast ------------------------------------------------------------- */
export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [message, onClose]);
  return (
    <div className="toast" role="alert">
      <XCircle size={18} color="#ff8a8a" />
      <span>{message}</span>
      <button aria-label="Dismiss" onClick={onClose}><X size={16} /></button>
    </div>
  );
}
