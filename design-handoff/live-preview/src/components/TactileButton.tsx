import React from 'react';

export interface TactileButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'hint' | 'audio' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<TactileButtonProps['size']>, string> = {
  sm: 'min-h-[40px] px-3.5 py-2 text-sm rounded-2xl gap-2',
  md: 'min-h-[48px] px-5 py-2.5 text-base rounded-2xl gap-2.5',
  lg: 'min-h-[56px] px-7 py-3.5 text-lg rounded-[22px] gap-3',
};

const AUDIO_SIZE_CLASSES: Record<NonNullable<TactileButtonProps['size']>, string> = {
  sm: 'min-h-[38px] pl-2 pr-3.5 py-1.5 text-sm rounded-full gap-2',
  md: 'min-h-[42px] pl-2.5 pr-4 py-1.5 text-sm sm:text-base rounded-full gap-2.5',
  lg: 'min-h-[46px] pl-2.5 pr-5 py-2 text-base rounded-full gap-2.5',
};

const VARIANT_STYLES: Record<
  NonNullable<TactileButtonProps['variant']>,
  React.CSSProperties
> = {
  primary: {
    backgroundColor: 'var(--brand-primary)',
    color: '#FFFFFF',
    borderColor: 'var(--brand-primary-dark)',
    boxShadow: '0 5px 0 var(--brand-primary-dark), var(--btn-gloss)',
  },
  secondary: {
    backgroundColor: 'var(--bg-surface)',
    color: 'var(--ink-primary)',
    borderColor: 'var(--border-strong)',
    boxShadow: '0 5px 0 var(--border-strong), var(--btn-gloss)',
  },
  hint: {
    backgroundColor: 'var(--accent-yellow)',
    color: 'var(--ink-primary)',
    borderColor: 'var(--accent-yellow-dark)',
    boxShadow: '0 5px 0 var(--accent-yellow-dark), var(--btn-gloss)',
  },
  audio: {
    backgroundColor: 'var(--brand-primary-soft)',
    color: 'var(--brand-primary-dark)',
    borderColor: 'var(--brand-primary)',
    boxShadow: '0 4px 0 var(--border-strong), var(--btn-gloss)',
  },
  ghost: {
    backgroundColor: 'var(--bg-surface-soft)',
    color: 'var(--ink-secondary)',
    borderColor: 'var(--border-soft)',
    boxShadow: '0 2px 0 var(--border-soft)',
  },
};

export const TactileButton: React.FC<TactileButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  children,
  className = '',
  style,
  disabled,
  type = 'button',
  ...rest
}) => {
  const isAudio = variant === 'audio';
  const sizeClass = isAudio ? AUDIO_SIZE_CLASSES[size] : SIZE_CLASSES[size];
  const baseStyle = VARIANT_STYLES[variant];

  return (
    <button
      type={type}
      disabled={disabled}
      className={`clay-btn font-display inline-flex items-center justify-center border-[2.5px] font-bold tracking-tight transition-all disabled:cursor-not-allowed disabled:opacity-55 ${sizeClass} ${className}`}
      style={{
        ...baseStyle,
        ...(disabled ? { boxShadow: 'none', transform: 'none' } : undefined),
        ...style,
      }}
      {...rest}
    >
      {icon &&
        (isAudio ? (
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
            style={{
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--brand-primary-dark)',
              boxShadow: '0 2px 0 var(--border-soft)',
            }}
          >
            {icon}
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center justify-center">
            {icon}
          </span>
        ))}
      <span>{children}</span>
    </button>
  );
};
