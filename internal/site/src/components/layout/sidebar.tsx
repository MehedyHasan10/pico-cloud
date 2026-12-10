import { Trans, useLingui } from "@lingui/react/macro"
import { useStore } from "@nanostores/react"
import { getPagePath } from "@nanostores/router"
import {
	AlertOctagonIcon,
	BellIcon,
	ContainerIcon,
	DatabaseBackupIcon,
	ExternalLinkIcon,
	HardDriveIcon,
	LayoutDashboardIcon,
	LogsIcon,
	type LucideIcon,
	NetworkIcon,
	PanelLeftCloseIcon,
	PanelLeftOpenIcon,
	ServerIcon,
	SettingsIcon,
	SirenIcon,
	UsersIcon,
} from "lucide-react"
import { memo, type ReactNode, useMemo } from "react"
import { Logo, LogoMark } from "@/components/logo"
import { $router, basePath, Link, prependBasePath } from "@/components/router"
import { ProxmoxIcon } from "@/components/ui/icons"
import { StatusDot } from "@/components/ui/status"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { $activeAlerts } from "@/lib/alerts"
import { isAdmin } from "@/lib/api"
import { $alertsPanelOpen, $direction, $hasProxmox, $systems } from "@/lib/stores"
import { cn } from "@/lib/utils"

/** Max systems listed in the sidebar before linking to the full list */
const MAX_SIDEBAR_SYSTEMS = 40

const preloadHome = () => import("@/components/routes/home")
const preloadSettings = () => import("@/components/routes/settings/general")

type IconType = LucideIcon | React.FC<React.SVGProps<SVGSVGElement>>

export const Sidebar = memo(function Sidebar({
	collapsed,
	onNavigate,
	onToggleCollapse,
	className,
}: {
	collapsed: boolean
	/** Called after a navigation item is chosen (closes the mobile drawer) */
	onNavigate?: () => void
	/** Shows the collapse toggle when provided */
	onToggleCollapse?: () => void
	className?: string
}) {
	const { t } = useLingui()
	const page = useStore($router)
	const hasProxmox = useStore($hasProxmox)
	const activeAlerts = useStore($activeAlerts)
	const route = page?.route
	const settingsName: string | undefined = route === "settings" ? (page?.params?.name ?? "general") : undefined
	const systemId: string | undefined = route === "system" ? page?.params?.id : undefined

	const itemProps = { collapsed, onClick: onNavigate }

	return (
		<aside
			className={cn(
				"flex h-full flex-col bg-sidebar border-e border-sidebar-border transition-[width] duration-200 ease-out",
				className
			)}
			style={{ width: collapsed ? "var(--sidebar-width-collapsed)" : "var(--sidebar-width)" }}
		>
			<div
				className={cn(
					"flex h-14 shrink-0 items-center border-b border-sidebar-border",
					collapsed ? "justify-center" : "px-5"
				)}
			>
				<Link
					href={basePath}
					aria-label="Pico Cloud"
					className="group flex items-center rounded-md outline-offset-4"
					onMouseEnter={preloadHome}
					onClick={onNavigate}
				>
					{collapsed ? <LogoMark className="h-7" /> : <Logo className="h-10" />}
				</Link>
			</div>

			<nav
				aria-label={t`Main navigation`}
				className={cn("flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin py-3", collapsed ? "px-2.5" : "px-3")}
			>
				<NavSection label={<Trans>Monitoring</Trans>} collapsed={collapsed}>
					<NavItem
						{...itemProps}
						href={basePath}
						icon={LayoutDashboardIcon}
						label={t`Dashboard`}
						active={route === "home"}
						onMouseEnter={preloadHome}
					/>
					<NavItem
						{...itemProps}
						href={getPagePath($router, "containers")}
						icon={ContainerIcon}
						label={t`All Containers`}
						active={route === "containers"}
						onMouseEnter={() => import("@/components/routes/containers")}
					/>
					{hasProxmox && (
						<NavItem
							{...itemProps}
							href={getPagePath($router, "proxmox")}
							icon={ProxmoxIcon}
							label={t`Proxmox Guests`}
							active={route === "proxmox"}
						/>
					)}
					<NavItem
						{...itemProps}
						href={getPagePath($router, "smart")}
						icon={HardDriveIcon}
						label="S.M.A.R.T."
						active={route === "smart"}
					/>
					<NavItem
						{...itemProps}
						href={getPagePath($router, "monitors")}
						icon={NetworkIcon}
						label={t`Network Monitors`}
						active={route === "monitors"}
						onMouseEnter={() => import("@/components/routes/monitors")}
					/>
				</NavSection>

				<NavSection label={<Trans>Alerts</Trans>} collapsed={collapsed}>
					<NavItem
						{...itemProps}
						icon={SirenIcon}
						label={t`Active Alerts`}
						badge={activeAlerts.length || undefined}
						onClick={() => {
							onNavigate?.()
							$alertsPanelOpen.set(true)
						}}
					/>
					<NavItem
						{...itemProps}
						href={getPagePath($router, "settings", { name: "alert-history" })}
						icon={AlertOctagonIcon}
						label={t`Alert History`}
						active={settingsName === "alert-history"}
						onMouseEnter={preloadSettings}
					/>
					<NavItem
						{...itemProps}
						href={getPagePath($router, "settings", { name: "notifications" })}
						icon={BellIcon}
						label={t`Notifications`}
						active={settingsName === "notifications"}
						onMouseEnter={preloadSettings}
					/>
				</NavSection>

				{!collapsed && <SystemsSection activeId={systemId} onNavigate={onNavigate} />}

				{isAdmin() && (
					<NavSection label={<Trans>Admin</Trans>} collapsed={collapsed}>
						<NavItem
							{...itemProps}
							external
							href={prependBasePath("/_/#/collections?collection=users")}
							icon={UsersIcon}
							label={t`Users`}
						/>
						<NavItem
							{...itemProps}
							external
							href={prependBasePath("/_/#/collections?collection=systems")}
							icon={ServerIcon}
							label={t`Systems`}
						/>
						<NavItem {...itemProps} external href={prependBasePath("/_/#/logs")} icon={LogsIcon} label={t`Logs`} />
						<NavItem
							{...itemProps}
							external
							href={prependBasePath("/_/#/settings/backups")}
							icon={DatabaseBackupIcon}
							label={t`Backups`}
						/>
					</NavSection>
				)}
			</nav>

			<div className={cn("shrink-0 border-t border-sidebar-border py-3 grid gap-0.5", collapsed ? "px-2.5" : "px-3")}>
				<NavItem
					{...itemProps}
					href={getPagePath($router, "settings", { name: "general" })}
					icon={SettingsIcon}
					label={t`Settings`}
					active={!!settingsName && settingsName !== "alert-history" && settingsName !== "notifications"}
					onMouseEnter={preloadSettings}
				/>
				{onToggleCollapse && (
					<NavItem
						collapsed={collapsed}
						icon={collapsed ? PanelLeftOpenIcon : PanelLeftCloseIcon}
						label={collapsed ? t`Expand sidebar` : t`Collapse sidebar`}
						onClick={onToggleCollapse}
						iconClassName="rtl:-scale-x-100"
					/>
				)}
			</div>
		</aside>
	)
})

function NavSection({ label, collapsed, children }: { label: ReactNode; collapsed: boolean; children: ReactNode }) {
	return (
		<div className="mb-4 last:mb-0">
			{collapsed ? (
				<div className="mx-auto mb-2 h-px w-5 bg-sidebar-border first:hidden" aria-hidden="true" />
			) : (
				<div className="mb-1 px-2.5 text-[0.6875rem] font-medium uppercase tracking-wider text-muted-foreground/80">
					{label}
				</div>
			)}
			<div className="grid gap-0.5">{children}</div>
		</div>
	)
}

function NavItem({
	href,
	icon: Icon,
	label,
	active = false,
	collapsed,
	external = false,
	badge,
	onClick,
	onMouseEnter,
	iconClassName,
}: {
	href?: string
	icon: IconType
	label: string
	active?: boolean
	collapsed: boolean
	external?: boolean
	badge?: number
	onClick?: () => void
	onMouseEnter?: () => void
	iconClassName?: string
}) {
	const direction = useStore($direction)
	const className = cn(
		"group/nav relative flex h-9 w-full items-center gap-3 rounded-md text-sm font-medium text-muted-foreground transition-colors duration-100",
		"hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring",
		collapsed ? "justify-center px-0" : "px-2.5",
		active && "bg-accent text-foreground"
	)
	const inner = (
		<>
			<span className="relative grid place-items-center">
				<Icon
					className={cn("size-[1.1rem] shrink-0", active && "text-brand", iconClassName)}
					strokeWidth={1.75}
					aria-hidden="true"
				/>
				{collapsed && badge ? (
					<span className="absolute -top-1 -end-1.5 size-2 rounded-full bg-red-500 ring-2 ring-sidebar" />
				) : null}
			</span>
			<span className={cn("min-w-0 flex-1 truncate text-start", collapsed && "sr-only")}>{label}</span>
			{!collapsed && badge ? (
				<span className="ms-auto rounded-full bg-red-500/12 px-1.5 py-px text-[0.6875rem] font-semibold tabular-nums text-red-600 dark:text-red-400">
					{badge}
				</span>
			) : null}
			{!collapsed && external && (
				<ExternalLinkIcon
					className="ms-auto size-3.5 opacity-0 transition-opacity group-hover/nav:opacity-60"
					aria-hidden="true"
				/>
			)}
		</>
	)

	let el: ReactNode
	if (!href) {
		el = (
			<button type="button" className={className} onClick={onClick} onMouseEnter={onMouseEnter}>
				{inner}
			</button>
		)
	} else if (external) {
		el = (
			<a href={href} target="_blank" rel="noopener" className={className} onClick={onClick}>
				{inner}
			</a>
		)
	} else {
		el = (
			<Link
				href={href}
				className={className}
				aria-current={active ? "page" : undefined}
				onClick={onClick}
				onMouseEnter={onMouseEnter}
			>
				{inner}
			</Link>
		)
	}

	if (!collapsed) {
		return el
	}
	return (
		<Tooltip delayDuration={0}>
			<TooltipTrigger asChild>{el}</TooltipTrigger>
			<TooltipContent side={direction === "rtl" ? "left" : "right"} sideOffset={6}>
				{label}
				{badge ? <span className="ms-1.5 tabular-nums text-muted-foreground">({badge})</span> : null}
			</TooltipContent>
		</Tooltip>
	)
}

/** Quick-access list of systems with live status dots */
const SystemsSection = memo(function SystemsSection({
	activeId,
	onNavigate,
}: {
	activeId?: string
	onNavigate?: () => void
}) {
	const systems = useStore($systems)
	// only re-render the list when something the list shows has changed
	const key = systems.map((s) => `${s.id}${s.name}${s.status}`).join()
	return useMemo(() => {
		if (!systems.length) {
			return null
		}
		const sorted = [...systems].sort((a, b) => a.name.localeCompare(b.name))
		const shown = sorted.slice(0, MAX_SIDEBAR_SYSTEMS)
		return (
			<NavSection
				collapsed={false}
				label={
					<span className="flex items-center justify-between">
						<Trans>Systems</Trans>
						<span className="tabular-nums normal-case tracking-normal">{systems.length}</span>
					</span>
				}
			>
				{shown.map((system) => {
					const active = system.id === activeId
					return (
						<Link
							key={system.id}
							href={getPagePath($router, "system", { id: system.id })}
							aria-current={active ? "page" : undefined}
							onClick={onNavigate}
							onMouseEnter={() => import("@/components/routes/system")}
							className={cn(
								"flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[0.8125rem] text-muted-foreground transition-colors duration-100 hover:bg-accent hover:text-foreground",
								active && "bg-accent font-medium text-foreground"
							)}
						>
							<span className="grid w-[1.1rem] place-items-center">
								<StatusDot status={system.status} />
							</span>
							<span className="truncate">{system.name}</span>
						</Link>
					)
				})}
				{sorted.length > shown.length && (
					<Link
						href={basePath}
						onClick={onNavigate}
						className="flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[0.8125rem] text-muted-foreground hover:bg-accent hover:text-foreground"
					>
						<span className="w-[1.1rem]" />
						<span>
							<Trans>All Systems</Trans> <span className="tabular-nums">({sorted.length})</span>
						</span>
					</Link>
				)}
			</NavSection>
		)
	}, [key, activeId, onNavigate])
})
