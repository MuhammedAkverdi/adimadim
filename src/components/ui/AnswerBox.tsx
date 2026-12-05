import type { HTMLAttributes } from "react";

export interface AnswerBoxProps {
  value: string;
  onChange: (value: string) => void;
  "aria-label": string;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
  maxLength?: number;
  className?: string;
}

export function AnswerBox({
  value,
  onChange,
  "aria-label": ariaLabel,
  inputMode = "numeric",
  placeholder = "_ _",
  disabled = false,
  id,
  name,
  maxLength,
  className = "",
}: AnswerBoxProps) {
  return (
    <input
      type="text"
      id={id}
      name={name}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      inputMode={inputMode}
      aria-label={ariaLabel}
      placeholder={placeholder}
      disabled={disabled}
      maxLength={maxLength}
      autoComplete="off"
      className={[
        "h-[80px] w-[150px] rounded-[24px] border-[3px] border-dashed border-yesil bg-yesil-acik/50 px-3 text-center font-baslik text-[36px] font-extrabold text-metin-ana placeholder:text-metin-ikincil/60 focus:outline-none focus:ring-4 focus:ring-yesil/40 disabled:cursor-not-allowed disabled:opacity-50",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}
