import type { ButtonHTMLAttributes, ReactNode } from "react";

/**
 * 按钮 —— 直接映射 DNDL 3.0 的 .d3-btn 组件，不在此处重写颜色或高度。
 * 变体与尺寸只做语义别名，具体外观由固定层 dndl.css 决定。
 */
type Variant =
  | "default" | "primary" | "solid"
  | "secondary" | "soft"
  | "outline" | "ghost" | "link"
  | "destructive" | "danger";

type Size = "default" | "sm" | "lg" | "icon";

const VARIANT_CLASS: Record<string, string> = {
  default: "d3-btn d3-btn--primary",
  primary: "d3-btn d3-btn--primary",
  solid: "d3-btn d3-btn--primary",
  secondary: "d3-btn",
  soft: "d3-btn d3-btn--ghost",
  outline: "d3-btn d3-btn--outline",
  ghost: "d3-btn d3-btn--ghost",
  link: "d3-btn d3-btn--ghost",
  destructive: "d3-btn d3-btn--danger",
  danger: "d3-btn d3-btn--danger",
};

const SIZE_CLASS: Record<string, string> = {
  sm: "d3-btn--sm",
  default: "",
  lg: "d3-btn--lg",
  icon: "d3-btn--icon",
};

interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "color"> {
  variant?: Variant | string;
  size?: Size | string;
  loading?: boolean;
  iconOnly?: boolean;
  /** Radix 时代的遗留属性，本组件忽略（颜色由语义 variant 决定） */
  color?: string;
  children?: ReactNode;
}

const Button = ({
  variant = "primary",
  size = "default",
  loading,
  disabled,
  iconOnly,
  color: _color,
  className = "",
  children,
  ...props
}: ButtonProps) => {
  const classes = [
    VARIANT_CLASS[variant] ?? VARIANT_CLASS.primary,
    SIZE_CLASS[iconOnly ? "icon" : size] ?? "",
    className,
  ].filter(Boolean).join(" ");

  return (
    <button
      type="button"
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? "处理中…" : children}
    </button>
  );
};
Button.displayName = "Button";

export { Button };
export type { ButtonProps };
export default Button;
