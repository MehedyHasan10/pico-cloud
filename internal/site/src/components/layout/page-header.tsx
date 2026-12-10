import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Consistent page title block with optional description and trailing actions */
export function PageHeader({
	title,
	description,
	actions,
	className,
}: {
	title: ReactNode
	description?: ReactNode
	actions?: ReactNode
	className?: string
}) {
	return (
		<div className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-3", className)}>
			<div className="min-w-0">
				<h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
				{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
			</div>
			{actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
		</div>
	)
}
