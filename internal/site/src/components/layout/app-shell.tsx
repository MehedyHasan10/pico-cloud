import { Trans } from "@lingui/react/macro"
import { useStore } from "@nanostores/react"
import { lazy, type ReactNode, Suspense, useCallback, useEffect, useState } from "react"
import { FooterRepoLink } from "@/components/footer-repo-link"
import { $router } from "@/components/router"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import {
	$commandPaletteOpen,
	$direction,
	$sidebarCollapsed,
	$userSettings,
	defaultLayoutWidth,
	setSidebarCollapsed,
} from "@/lib/stores"
import { Sidebar } from "./sidebar"
import { Topbar } from "./topbar"

const CommandPalette = lazy(() => import("@/components/command-palette"))
const ActiveAlertsPanel = lazy(() => import("@/components/alerts/active-alerts-panel"))
// only needed once someone adds a system, so keep it out of the main bundle
const AddSystemDialog = lazy(() => import("@/components/add-system").then((m) => ({ default: m.AddSystemDialog })))

function useMediaQuery(query: string) {
	const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
	useEffect(() => {
		const media = window.matchMedia(query)
		const onChange = (e: MediaQueryListEvent) => setMatches(e.matches)
		media.addEventListener("change", onChange)
		return () => media.removeEventListener("change", onChange)
	}, [query])
	return matches
}

/**
 * Authenticated application frame: collapsible sidebar (icon rail on tablets, drawer on phones),
 * sticky top bar and the main content column.
 */
export function AppShell({ children }: { children: ReactNode }) {
	const collapsedPref = useStore($sidebarCollapsed)
	const direction = useStore($direction)
	const commandPaletteOpen = useStore($commandPaletteOpen)
	const { layoutWidth } = useStore($userSettings, { keys: ["layoutWidth"] })
	const isDesktop = useMediaQuery("(min-width: 1024px)")
	const [mobileNavOpen, setMobileNavOpen] = useState(false)
	const [addSystemOpen, setAddSystemOpen] = useState(false)
	const [addSystemMounted, setAddSystemMounted] = useState(false)

	// tablets always get the compact rail; desktops follow the saved preference
	const collapsed = isDesktop ? collapsedPref : true

	// close the drawer when the route changes (e.g. via command palette)
	useEffect(() => $router.listen(() => setMobileNavOpen(false)), [])

	const closeMobileNav = useCallback(() => setMobileNavOpen(false), [])
	const openMobileNav = useCallback(() => setMobileNavOpen(true), [])
	const openAddSystem = useCallback(() => {
		setAddSystemMounted(true)
		setAddSystemOpen(true)
	}, [])
	const toggleCollapsed = useCallback(() => setSidebarCollapsed(!$sidebarCollapsed.get()), [])

	return (
		<div
			className="min-h-svh"
			style={
				{
					"--sidebar-w": collapsed ? "var(--sidebar-width-collapsed)" : "var(--sidebar-width)",
					"--container": `${layoutWidth ?? defaultLayoutWidth}px`,
				} as React.CSSProperties
			}
		>
			<a
				href="#main"
				className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-100 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-elevated"
			>
				<Trans>Skip to content</Trans>
			</a>

			<Sidebar
				collapsed={collapsed}
				onToggleCollapse={isDesktop ? toggleCollapsed : undefined}
				className="fixed inset-y-0 start-0 z-40 hidden md:flex"
			/>

			<Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
				<SheetContent
					side={direction === "rtl" ? "right" : "left"}
					className="w-72 max-w-[85vw] gap-0 p-0 sm:max-w-72 [&>button:last-child]:top-3.5"
				>
					<SheetTitle className="sr-only">
						<Trans>Main navigation</Trans>
					</SheetTitle>
					<SheetDescription className="sr-only">Pico Cloud</SheetDescription>
					<Sidebar collapsed={false} onNavigate={closeMobileNav} className="w-full! border-e-0" />
				</SheetContent>
			</Sheet>

			<div className="flex min-h-svh min-w-0 flex-col transition-[padding] duration-200 ease-out md:ps-(--sidebar-w)">
				<Topbar onOpenMobileNav={openMobileNav} onAddSystem={openAddSystem} />
				<main id="main" tabIndex={-1} className="container w-full min-w-0 flex-1 py-5 outline-none sm:py-6 lg:py-7">
					{children}
				</main>
				<div className="container w-full">
					<FooterRepoLink />
				</div>
			</div>

			<Suspense>
				<CommandPalette open={commandPaletteOpen} setOpen={$commandPaletteOpen.set} />
			</Suspense>
			<Suspense>
				<ActiveAlertsPanel />
			</Suspense>
			{addSystemMounted && (
				<Suspense>
					<AddSystemDialog open={addSystemOpen} setOpen={setAddSystemOpen} />
				</Suspense>
			)}
		</div>
	)
}
