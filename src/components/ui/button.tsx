import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all duration-200 outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "btn-shimmer border-violet-400/40 bg-gradient-to-b from-violet-500 via-violet-600 to-purple-700 text-white shadow-[0_4px_0_0_#4c1d95,0_12px_24px_-6px_rgba(139,92,246,0.55),inset_0_1px_0_rgba(255,255,255,0.28)] hover:-translate-y-0.5 hover:from-violet-400 hover:via-violet-500 hover:to-purple-600 hover:shadow-[0_6px_0_0_#4c1d95,0_16px_32px_-4px_rgba(168,85,247,0.75),inset_0_1px_0_rgba(255,255,255,0.35)] active:translate-y-[3px] active:shadow-[0_1px_0_0_#4c1d95,0_4px_10px_-2px_rgba(139,92,246,0.4)]",
        outline:
          "border-violet-500/30 bg-[#120e22]/90 text-violet-100 shadow-[0_3px_0_0_rgba(46,28,89,0.9),0_8px_18px_-8px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.08)] hover:-translate-y-0.5 hover:border-violet-400/60 hover:bg-[#1b1434] hover:text-white hover:shadow-[0_5px_0_0_rgba(76,29,149,0.9),0_12px_24px_-6px_rgba(139,92,246,0.35)] active:translate-y-[2px] active:shadow-[0_1px_0_0_rgba(46,28,89,0.9)]",
        secondary:
          "border-violet-500/20 bg-secondary text-secondary-foreground shadow-[0_3px_0_0_#0f0a1d,inset_0_1px_0_rgba(255,255,255,0.08)] hover:-translate-y-0.5 hover:bg-violet-900/50 hover:text-white active:translate-y-[2px] active:shadow-[0_1px_0_0_#0f0a1d]",
        ghost:
          "text-muted-foreground hover:bg-violet-500/15 hover:text-violet-100 active:scale-[0.97]",
        destructive:
          "border-red-500/30 bg-gradient-to-b from-red-500/25 to-red-600/25 text-red-300 shadow-[0_3px_0_0_rgba(127,29,29,0.7)] hover:-translate-y-0.5 hover:bg-red-500/35 hover:text-red-200 active:translate-y-[2px]",
        link: "text-violet-400 underline-offset-4 hover:text-violet-300 hover:underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-3.5 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 rounded-lg px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 rounded-lg px-3 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 gap-2 rounded-xl px-5 text-sm [&_svg:not([class*='size-'])]:size-4",
        icon: "size-9",
        "icon-xs": "size-6 rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8 rounded-lg",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
