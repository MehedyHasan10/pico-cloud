import { Trans, useLingui } from "@lingui/react/macro"
import { useStore } from "@nanostores/react"
import { getPagePath } from "@nanostores/router"
import { BellIcon, ChevronRightIcon, MenuIcon, PlusIcon, SearchIcon } from "lucide-react"
import { Fragment, memo } from "react"
import { LogoMark } from "@/components/logo"
import { $router, basePath, Link } from "@/components/router"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { $activeAlerts } from "@/lib/alerts"
import { isReadOnlyUser } from "@/lib/api"
import { $alertsPanelOpen, $allSystemsById, $commandPaletteOpen } from "@/lib/stores"
import { cn } from "@/lib/utils"
import { LiveIndicator } from "./live-indicator"
import { ThemeMenu } from "./theme-menu"
import { UserMenu } from "./user-menu"

const isMac = navigator.platform.toUpperCase().indexOf("MAC") >= 0

export const Topbar = memo(function Topbar({
	onOpenMobileNav,
	onAddSystem,
}: {
	onOpenMobileNav: () => void
	onAddSystem: () => void
}) {
	const { t } = useLingui()

	return (
		<header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur-md supports-backdrop-filter:bg-background/70 sm:gap-3 sm:px-4 lg:px-6">
			<Button
				variant="ghost"
				size="icon"
				className="-ms-1 md:hidden"
				aria-label={t`Open menu`}
				onClick={onOpenMobileNav}
			>
				<MenuIcon className="size-5" />
			</Button>
			<Link href={basePath} aria-label="Pico Cloud" className="md:hidden">
				<LogoMark className="h-7" />
			</Link>

			<Breadcrumbs className="hidden md:flex" />

			<button
				type="button"
				onClick={() => $commandPaletteOpen.set(true)}
				className={cn(
					"ms-auto flex h-9 items-center gap-2 rounded-md text-sm text-muted-foreground transition-colors",
					"max-md:size-9 max-md:justify-center max-md:hover:bg-accent",
					"md:w-56 md:border md:border-input/80 md:bg-card md:px-3 md:shadow-xs md:hover:bg-accent/60 lg:w-72 dark:md:border-input dark:md:bg-input/20",
					"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
				)}
				aria-label={t`Search`}
			>
				<SearchIcon className="size-4 shrink-0 max-md:size-[1.15rem]" />
				<span className="hidden md:inline">
					<Trans>Search</Trans>…
				</span>
				<span className="ms-auto hidden items-center gap-0.5 md:flex">
					<Kbd>{isMac ? "⌘" : "Ctrl"}</Kbd>
					<Kbd>K</Kbd>
				</span>
			</button>

			<div className="flex items-center gap-1 sm:gap-1.5">
				<LiveIndicator className="hidden xl:flex me-1" />
				<AlertsButton />
				<ThemeMenu className="hidden sm:inline-flex" />
				{!isReadOnlyUser() && (
					<Button
						variant="default"
						size="sm"
						className="ms-1 gap-1.5 max-sm:size-8 max-sm:px-0"
						onClick={onAddSystem}
						onMouseEnter={() => import("@/components/add-system")}
					>
						<PlusIcon className="size-4" />
						<span className="max-sm:sr-only">
							<Trans>Add System</Trans>
						</span>
					</Button>
				)}
				<UserMenu className="ms-1.5" />
			</div>
		</header>
	)
})

function AlertsButton() {
	const { t } = useLingui()
	const activeAlerts = useStore($activeAlerts)
	const count = activeAlerts.length
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<Button
					variant="ghost"
					size="icon"
					className="relative"
					aria-label={count ? `${t`Active Alerts`} (${count})` : t`Active Alerts`}
					onClick={() => $alertsPanelOpen.set(true)}
				>
					<BellIcon className="size-[1.15rem]" />
					{count > 0 && (
						<span className="absolute top-1 end-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[0.625rem] font-semibold leading-none tabular-nums text-white ring-2 ring-background">
							{count > 99 ? "99+" : count}
						</span>
					)}
				</Button>
			</TooltipTrigger>
			<TooltipContent>
				<Trans>Active Alerts</Trans>
			</TooltipContent>
		</Tooltip>
	)
}

function Kbd({ children }: { children: React.ReactNode }) {
	return (
		<kbd className="pointer-events-none inline-flex h-5 min-w-5 select-none items-center justify-center rounded border bg-muted px-1 font-sans text-[0.6875rem] font-medium text-muted-foreground">
			{children}
		</kbd>
	)
}

/** Page location trail derived from the current route */
function Breadcrumbs({ className }: { className?: string }) {
	const { t } = useLingui()
	const page = useStore($router)
	const systems = useStore($allSystemsById)
	const route = page?.route
	const params: Record<string, string | undefined> = page?.params ?? {}

	const dashboard = { label: t`Dashboard`, href: basePath }
	let trail: { label: string; href?: string }[] = []

	switch (route) {
		case "home":
			trail = [{ label: t`Dashboard` }]
			break
		case "containers":
			trail = [{ label: t`All Containers` }]
			break
		case "proxmox":
			trail = [{ label: t`Proxmox Guests` }]
			break
		case "smart":
			trail = [{ label: "S.M.A.R.T." }]
			break
		case "monitors":
			trail = [{ label: t`Network Monitors` }]
			break
		case "system":
			trail = [dashboard, { label: systems[params.id ?? ""]?.name ?? "" }]
			break
		case "settings": {
			const sections: Record<string, string> = {
				general: t({ message: `General`, comment: "Context: General settings" }),
				notifications: t`Notifications`,
				tokens: t`Tokens & Fingerprints`,
				"api-keys": t`API Keys`,
				"alert-history": t`Alert History`,
				heartbeat: t`Heartbeat`,
				config: t`YAML Config`,
			}
			trail = [
				{ label: t`Settings`, href: getPagePath($router, "settings", { name: "general" }) },
				{ label: sections[params.name ?? "general"] ?? "" },
			]
			break
		}
	}

	return (
		<nav aria-label={t`Breadcrumb`} className={cn("min-w-0 items-center", className)}>
			<ol className="flex min-w-0 items-center gap-1.5 text-sm">
				{trail.map((item, i) => {
					const last = i === trail.length - 1
					return (
						<Fragment key={`${i}${item.label}`}>
							{i > 0 && (
								<li aria-hidden="true" className="text-muted-foreground/60">
									<ChevronRightIcon className="size-3.5 rtl:-scale-x-100" />
								</li>
							)}
							<li className={cn("min-w-0", last ? "truncate font-medium" : "shrink-0")}>
								{item.href && !last ? (
									<Link href={item.href} className="text-muted-foreground transition-colors hover:text-foreground">
										{item.label}
									</Link>
								) : (
									<span aria-current={last ? "page" : undefined}>{item.label}</span>
								)}
							</li>
						</Fragment>
					)
				})}
			</ol>
		</nav>
	)
}
