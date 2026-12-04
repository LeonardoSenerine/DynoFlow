import {
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

export const colors = {
  orange: 'var(--orange)',
  green: 'var(--green)',
  error: 'var(--error)',
  muted: 'var(--muted)',
  paper: 'var(--paper)',
} as const;

export function Brand() {
  return <span className="brand">DYNO FLOW</span>;
}

export function PageHeader({
  title,
  subtitle,
  back,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  /** Botão "voltar": rótulo e destino. */
  back?: { label: string; to: string };
  actions?: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <>
      {back && (
        <div className="back-row">
          <Button icon="arrowBack" onClick={() => navigate(back.to)}>
            {back.label}
          </Button>
        </div>
      )}
      <header className="page-header">
        <div className="page-header__texts">
          <Brand />
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
        {actions && <div className="wrap">{actions}</div>}
      </header>
    </>
  );
}

export function Panel({
  title,
  subtitle,
  trailing,
  children,
  flush,
}: {
  title?: string;
  subtitle?: string;
  trailing?: ReactNode;
  children: ReactNode;
  /** Sem espaçamento interno (tabelas). */
  flush?: boolean;
}) {
  return (
    <section className="panel">
      {title && (
        <div className="panel__head">
          <div style={{ flex: 1 }}>
            <h2 className="panel__title">{title}</h2>
            {subtitle && <p className="panel__subtitle">{subtitle}</p>}
          </div>
          {trailing}
        </div>
      )}
      {flush ? children : <div className="panel__body">{children}</div>}
    </section>
  );
}

export function StatusTag({ label, color }: { label: string; color: string }) {
  return (
    <span className="tag" style={{ '--tag': color } as CSSProperties}>
      {label}
    </span>
  );
}

export function Info({
  label,
  value,
  plate,
}: {
  label: string;
  value: ReactNode;
  plate?: boolean;
}) {
  return (
    <div className="info">
      <span className="label">{label}</span>
      {plate ? (
        <span className="plate">{value}</span>
      ) : (
        <span className="info__value">{value}</span>
      )}
    </div>
  );
}

export function When({ children }: { children: ReactNode }) {
  return (
    <span className="when">
      <Icon name="schedule" />
      {children}
    </span>
  );
}

export function Message({
  icon,
  color = colors.muted,
  title,
  detail,
}: {
  icon: IconName;
  color?: string;
  title: string;
  detail?: ReactNode;
}) {
  return (
    <div className="message">
      <span style={{ color }}>
        <Icon name={icon} />
      </span>
      <p className="message__title">{title}</p>
      {detail && <p className="muted">{detail}</p>}
    </div>
  );
}

export function PageSpinner() {
  return <div className="spinner spinner--page" role="status" aria-label="Carregando" />;
}

export function Field({
  label,
  error,
  children,
  htmlFor,
}: {
  label: string;
  error?: string | null;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="field">
      <label className="label" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
      {error && (
        <span className="field__error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

/** Campo de texto com rótulo acima e mensagem de erro abaixo. */
export function TextField({
  label,
  error,
  plate,
  suffix,
  action,
  className,
  ...input
}: {
  label: string;
  error?: string | null;
  plate?: boolean;
  suffix?: string;
  action?: ReactNode;
} & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const classes = [
    'input',
    plate && 'input--plate',
    action && 'input--with-action',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <Field label={label} error={error} htmlFor={id}>
      <div className="input-wrap">
        <input id={id} className={classes} aria-invalid={Boolean(error)} {...input} />
        {suffix && <span className="input-suffix">{suffix}</span>}
        {action && <span className="input-action">{action}</span>}
      </div>
    </Field>
  );
}

export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className="dialog" onCancel={onCancel} onClose={onCancel}>
      <div className="dialog__body">
        <h2 className="dialog__title">{title}</h2>
        <p className="dialog__text">{text}</p>
        <div className="dialog__actions">
          <Button onClick={onCancel}>Cancelar</Button>
          <Button kind="primary" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

export function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="section-heading">
      <div className="section-heading__row">
        <span className="square" />
        <h2 className="section-heading__title">{title}</h2>
        <span className="section-heading__line" />
      </div>
      <p>{subtitle}</p>
    </div>
  );
}
