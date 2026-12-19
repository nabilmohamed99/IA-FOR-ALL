import { cva } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/ui";

export const buttonVariants = cva("button", {
  variants: { variant: { primary: "button-primary", outline: "button-outline", ghost: "button-ghost" } },
  defaultVariants: { variant: "outline" },
});

export function Button({ className, variant, type = "button", ...props }: ComponentProps<"button"> & { variant?: "primary" | "outline" | "ghost" }) {
  return <button type={type} className={cn(buttonVariants({ variant }), className)} {...props} />;
}
