import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-all duration-150 outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "btn-shimmer border-violet-600 bg-violet-600 text-white shadow-sm shadow-violet-600/25 hover:bg-violet-700 hover:shadow-md hover:shadow-violet-600/30 active:scale-[0.98]",
        outline:
          "border-violet-200 bg-white text-[#1e163b] shadow-xs hover:border-violet-400 hover:bg-violet-50/70 hover:text-violet-900 active:scale-[0.98]",
        secondary:
          "border-violet-100 bg-violet-50 text-violet-800 hover:bg-violet-100 hover:text-violet-950 active:scale-[0.98]",
        ghost:
          "text-muted-foreground hover:bg-violet-50 hover:text-violet-900 active:scale-[0.98]",
        destructive:
          "border-red-200 bg-red-50 text-red-700 hover:bg-red-100 hover:text-red-800 active:scale-[0.98]",
        link: "text-violet-700 underline-offset-4 hover:text-violet-800 hover:underline",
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
