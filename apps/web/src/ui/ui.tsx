import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

export const colors = {
  orange: 'var(--orange)',
  green: 'var(--green)',
  error: 'var(--red)',
  muted: 'var(--text-2)',
  paper: 'var(--text)',
  blue: 'var(--blue)',
} as const;

export function Brand() {
  return (
    <span className="row" style={{ gap: 10 }}>
      <span className="logo" aria-hidden="true">
        DF
      </span>
      <span className="wordmark">Dyno Flow</span>
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  back,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  /** Link "voltar": rótulo e destino. */
  back?: { label: string; to: string };
  actions?: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <header className="page-header">
      <div className="page-header__texts">
        {back && (
          <button type="button" className="back-link" onClick={() => navigate(back.to)}>
            <Icon name="arrowBack" />
            {back.label}
          </button>
        )}
        <h1 className="page-title">{title}</h1>
        {subtitle && <div className="muted">{subtitle}</div>}
      </div>
      {actions && <div className="wrap">{actions}</div>}
    </header>
  );
}

export function Panel({
  title,
  subtitle,
  trailing,
  children,
  flush,
  footer,
  labelledBy,
}: {
  title?: string;
  subtitle?: string;
  trailing?: ReactNode;
  children: ReactNode;
  /** Sem espaçamento interno (tabelas, listas). */
  flush?: boolean;
  footer?: ReactNode;
  labelledBy?: string;
}) {
  const id = useId();
  return (
    <section className="panel" aria-labelledby={title ? id : labelledBy}>
      {title && (
        <div className="panel__head">
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 className="panel__title" id={id}>
              {title}
            </h2>
            {subtitle && <p className="panel__subtitle">{subtitle}</p>}
          </div>
          {trailing}
        </div>
      )}
      {flush ? children : <div className="panel__body">{children}</div>}
      {footer && <div className="panel__foot">{footer}</div>}
    </section>
  );
}

/** Etiqueta de status com ponto colorido. */
export function StatusTag({ label, color }: { label: string; color: string }) {
  return (
    <span className="status" style={{ '--tone': color } as CSSProperties}>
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
      {plate ? <span className="plate">{value}</span> : <span className="info__value">{value}</span>}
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
  action,
}: {
  icon: IconName;
  color?: string;
  title: string;
  detail?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="message" role={color === colors.error ? 'alert' : undefined}>
      <span style={{ color }}>
        <Icon name={icon} />
      </span>
      <p className="message__title">{title}</p>
      {detail && <p className="muted">{detail}</p>}
      {action && <div style={{ marginTop: 12 }}>{action}</div>}
    </div>
  );
}

/** Blocos cinza no lugar do conteúdo enquanto carrega. */
export function Skeleton({ count = 3, height = 120 }: { count?: number; height?: number }) {
  return (
    <div className="list" aria-busy="true" aria-label="Carregando">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton" style={{ height, opacity: 1 - i * 0.2 }} />
      ))}
    </div>
  );
}

export function PageSpinner() {
  return <div className="loading-bar" role="progressbar" aria-label="Carregando" />;
}

export function Field({
  label,
  error,
  children,
  hint,
}: {
  label: string;
  error?: string | null;
  hint?: string;
  /** Um único campo: recebe id e aria-describedby automaticamente. */
  children: ReactElement<Record<string, unknown>>;
}) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;
  const control = isValidElement(children)
    ? cloneElement(children, { id, 'aria-describedby': describedBy })
    : children;

  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {control}
      {hint && (
        <span id={hintId} className="muted" style={{ fontSize: 13 }}>
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="field__error">
          {error}
        </span>
      )}
    </div>
  );
}

/** Campo de texto com rótulo, erro e ação opcional (ex.: mostrar senha). */
export function TextField({
  label,
  error,
  hint,
  plate,
  suffix,
  action,
  className,
  id: _ignored,
  ...input
}: {
  label: string;
  error?: string | null;
  hint?: string;
  plate?: boolean;
  suffix?: string;
  action?: ReactNode;
} & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const classes = [
    'input',
    plate && 'input--plate',
    action && 'input--with-action',
    suffix && 'input--with-suffix',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="field">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <div className="input-wrap">
        <input
          id={id}
          className={classes}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...input}
        />
        {suffix && (
          <span className="input-suffix" aria-hidden="true">
            {suffix}
          </span>
        )}
        {action && <span className="input-action">{action}</span>}
      </div>
      {hint && (
        <span id={hintId} className="muted" style={{ fontSize: 13 }}>
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="field__error">
          {error}
        </span>
      )}
    </div>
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
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={onCancel}
      onClose={onCancel}
    >
      <div className="dialog__body">
        <h2 className="dialog__title" id={titleId}>
          {title}
        </h2>
        <p className="dialog__text">{text}</p>
        <div className="dialog__actions">
          <Button onClick={onCancel} autoFocus>
            Cancelar
          </Button>
          <Button kind="primary" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

export function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section className="section" aria-labelledby={id}>
      <div className="section__head">
        <h2 className="section__title" id={id}>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Rola até o primeiro campo com erro e coloca o foco nele. */
export function focusFirstError(root: ParentNode = document) {
  requestAnimationFrame(() => {
    const field = root.querySelector<HTMLElement>('[aria-invalid="true"]');
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
}
