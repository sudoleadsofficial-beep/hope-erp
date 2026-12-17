import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-8 w-full rounded-md border border-[#E2E8F0] bg-white px-2.5 text-sm text-[#263548] placeholder-[#718096] outline-none transition-colors focus:border-[#2457A7] focus:ring-1 focus:ring-[#2457A7] disabled:cursor-not-allowed disabled:bg-[#F1F5F9]',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';
