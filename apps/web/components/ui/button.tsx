import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex h-8 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-[#2457A7] focus-visible:ring-offset-1',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-[#2457A7] text-white hover:bg-[#1D4687] shadow-sm',
        secondary: 'border-transparent bg-[#2A9D8F] text-white hover:bg-[#238276] shadow-sm',
        outline: 'border-[#E2E8F0] bg-white text-[#263548] hover:bg-[#F0F5FA] hover:text-[#2457A7]',
        ghost: 'border-transparent bg-transparent text-[#263548] hover:bg-[#F0F5FA]',
        warning: 'border-transparent bg-[#E5A84B] text-white hover:bg-[#D99A32] shadow-sm',
        destructive: 'border-transparent bg-[#D9534F] text-white hover:bg-[#C9302C] shadow-sm'
      },
      size: {
        default: 'h-8 px-3',
        sm: 'h-7 px-2 text-xs',
        icon: 'h-8 w-8 px-0'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
