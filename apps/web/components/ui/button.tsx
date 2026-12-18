import * as React from "react";
import {Slot} from "@radix-ui/react-slot";
import {cva,type VariantProps} from "class-variance-authority";
import {cn} from "@/lib/utils";
export const buttonVariants = cva("inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50",{
 variants:{variant:{default:"bg-slate-900 text-white hover:bg-slate-700",secondary:"bg-slate-100 text-slate-900",outline:"border border-slate-300 bg-white text-slate-900",ghost:"text-slate-700 hover:bg-slate-100",destructive:"bg-red-700 text-white",link:"underline"},size:{default:"min-h-11 px-5",sm:"min-h-9 px-3",lg:"min-h-12 px-6",icon:"size-11"}},defaultVariants:{variant:"default",size:"default"}});
export function Button({className,variant,size,asChild=false,...props}:React.ComponentProps<"button">&VariantProps<typeof buttonVariants>&{asChild?:boolean}) {
 const Comp=asChild?Slot:"button";return <Comp className={cn(buttonVariants({variant,size}),className)} {...props}/>;
}
