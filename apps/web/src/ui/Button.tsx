import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

type Kind = 'primary' | 'outline' | 'accent' | 'danger' | 'ghost' | 'tab';
type Size = 'md' | 'lg' | 'xl';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  kind?: Kind;
  size?: Size;
  icon?: IconName;
  trailingIcon?: IconName;
  block?: boolean;
  loading?: boolean;
  /** Só para kind="tab": aba escolhida. */
  selected?: boolean;
  children?: ReactNode;
}

/** Botão do app, com hover, clique e foco visíveis. */
export function Button({
  kind = 'outline',
  size = 'md',
  icon,
  trailingIcon,
  block,
  loading,
  selected,
  className,
  disabled,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const classes = [
    'btn',
    `btn--${kind}`,
    size !== 'md' && `btn--${size}`,
    block && 'btn--block',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      aria-pressed={kind === 'tab' ? Boolean(selected) : undefined}
      {...rest}
    >
      {loading ? (
        <span className="spinner" role="status" aria-label="Carregando" />
      ) : (
        <>
          {icon && <Icon name={icon} />}
          {children}
          {trailingIcon && <Icon name={trailingIcon} />}
        </>
      )}
    </button>
  );
}

export function IconButton({
  icon,
  label,
  kind = 'outline',
  ...rest
}: { icon: IconName; label: string; kind?: Kind } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`btn btn--icon btn--${kind}`}
      aria-label={label}
      title={label}
      {...rest}
    >
      <Icon name={icon} />
    </button>
  );
}
