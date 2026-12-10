import { Trans, useLingui } from "@lingui/react/macro"
import { MonitorIcon, MoonStarIcon, SunIcon, SunMoonIcon } from "lucide-react"
import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

type Theme = "light" | "dark" | "system"

const triggerIcons = { light: SunIcon, dark: MoonStarIcon, system: SunMoonIcon } as const

/** Radio items for choosing light, dark or system theme. Shared by the theme menu and the user menu. */
export function ThemeRadioItems() {
	const { theme, setTheme } = useTheme()
	return (
		<DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as Theme)}>
			<DropdownMenuRadioItem value="light" onSelect={(e) => e.preventDefault()} className="gap-2">
				<SunIcon className="size-4" />
				<Trans comment="Theme option">Light</Trans>
			</DropdownMenuRadioItem>
			<DropdownMenuRadioItem value="dark" onSelect={(e) => e.preventDefault()} className="gap-2">
				<MoonStarIcon className="size-4" />
				<Trans comment="Theme option">Dark</Trans>
			</DropdownMenuRadioItem>
			<DropdownMenuRadioItem value="system" onSelect={(e) => e.preventDefault()} className="gap-2">
				<MonitorIcon className="size-4" />
				<Trans comment="Theme option: follow operating system">System</Trans>
			</DropdownMenuRadioItem>
		</DropdownMenuRadioGroup>
	)
}

export function ThemeMenu({ className }: { className?: string }) {
	const { t } = useLingui()
	const { theme } = useTheme()
	const Icon = triggerIcons[theme] ?? SunMoonIcon

	return (
		<DropdownMenu>
			<Tooltip>
				<TooltipTrigger asChild>
					<DropdownMenuTrigger asChild>
						<Button variant="ghost" size="icon" aria-label={t`Switch theme`} className={className}>
							<Icon key={theme} className={cn("animate-in fade-in spin-in-[-30deg] duration-200 size-[1.15rem]")} />
						</Button>
					</DropdownMenuTrigger>
				</TooltipTrigger>
				<TooltipContent>
					<Trans>Switch theme</Trans>
				</TooltipContent>
			</Tooltip>
			<DropdownMenuContent align="end" className="min-w-36">
				<ThemeRadioItems />
			</DropdownMenuContent>
		</DropdownMenu>
	)
}
