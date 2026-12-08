import * as React from "react";
import { cn } from "src/renderer/lib/utils";

/** 输入框 —— 复用 DNDL 3.0 的 .d3-input / .d3-textarea，不在产品层重写外观。 */
const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => (
    <input ref={ref} type={type} className={cn("d3-input", className)} {...props} />
  ),
);
Input.displayName = "Input";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn("d3-textarea", className)} {...props} />
));
Textarea.displayName = "Textarea";

interface FieldProps {
  label?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
  /** 输入控件的 id，用于把 label 与控件关联 */
  htmlFor?: string;
}

function Field({ label, hint, error, children, className = "", htmlFor }: FieldProps) {
  return (
    <div className={cn("d3-field", className)}>
      {label && (
        <label htmlFor={htmlFor} className="d3-label">
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="d3-field__hint">{hint}</p>}
      {error && (
        <p className="d3-field__error" role="alert">{error}</p>
      )}
    </div>
  );
}

export { Input, Textarea, Field };
