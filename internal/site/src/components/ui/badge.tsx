import { cva, type VariantProps } from "class-variance-authority"
import type * as React from "react"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
	"inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2",
	{
		variants: {
			variant: {
				default: "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
				secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
				destructive: "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
				outline: "text-foreground",
				success:
					"border-green-500/25 bg-green-500/12 text-green-700 dark:border-green-400/20 dark:bg-green-400/12 dark:text-green-300",
				danger: "border-red-500/25 bg-red-500/10 text-red-700 dark:border-red-400/20 dark:bg-red-400/12 dark:text-red-300",
				warning:
					"border-yellow-500/30 bg-yellow-400/15 text-yellow-800 dark:border-yellow-400/20 dark:bg-yellow-400/12 dark:text-yellow-200",
				muted: "border-transparent bg-muted text-muted-foreground",
			},
		},
		defaultVariants: {
			variant: "default",
		},
	}
)

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
	return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
