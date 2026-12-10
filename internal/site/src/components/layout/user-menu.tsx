import { Trans, useLingui } from "@lingui/react/macro"
import { getPagePath } from "@nanostores/router"
import {
	DatabaseBackupIcon,
	LogOutIcon,
	LogsIcon,
	ServerIcon,
	SettingsIcon,
	SunMoonIcon,
	UsersIcon,
} from "lucide-react"
import { $router, navigate, prependBasePath } from "@/components/router"
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { isAdmin, logOut, pb } from "@/lib/api"
import { cn } from "@/lib/utils"
import { ThemeRadioItems } from "./theme-menu"

/** Links to the PocketBase admin UI, shown to admins */
export function AdminLinks() {
	return (
		<DropdownMenuGroup>
			<DropdownMenuItem asChild>
				<a href={prependBasePath("/_/#/collections?collection=users")} target="_blank" rel="noopener">
					<UsersIcon className="me-2.5 size-4" />
					<Trans>Users</Trans>
				</a>
			</DropdownMenuItem>
			<DropdownMenuItem asChild>
				<a href={prependBasePath("/_/#/collections?collection=systems")} target="_blank" rel="noopener">
					<ServerIcon className="me-2.5 size-4" />
					<Trans>Systems</Trans>
				</a>
			</DropdownMenuItem>
			<DropdownMenuItem asChild>
				<a href={prependBasePath("/_/#/logs")} target="_blank" rel="noopener">
					<LogsIcon className="me-2.5 size-4" />
					<Trans>Logs</Trans>
				</a>
			</DropdownMenuItem>
			<DropdownMenuItem asChild>
				<a href={prependBasePath("/_/#/settings/backups")} target="_blank" rel="noopener">
					<DatabaseBackupIcon className="me-2.5 size-4" />
					<Trans>Backups</Trans>
				</a>
			</DropdownMenuItem>
		</DropdownMenuGroup>
	)
}

export function UserMenu({ className }: { className?: string }) {
	const { t } = useLingui()
	const email: string = pb.authStore.record?.email ?? ""
	const role: string | undefined = pb.authStore.record?.role
	const initial = (email.trim()[0] ?? "?").toUpperCase()

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				aria-label={t`User Actions`}
				onMouseEnter={() => import("@/components/routes/settings/general")}
				className={cn(
					"grid size-8 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#747bff] to-[#24c08a] text-[0.8125rem] font-semibold text-white shadow-xs ring-2 ring-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
					className
				)}
			>
				<span aria-hidden="true">{initial}</span>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="min-w-56">
				<DropdownMenuLabel className="grid gap-0.5 font-normal">
					<span className="truncate font-medium">{email}</span>
					{role && <span className="text-xs capitalize text-muted-foreground">{role}</span>}
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuItem onSelect={() => navigate(getPagePath($router, "settings", { name: "general" }))}>
					<SettingsIcon className="me-2.5 size-4" />
					<Trans>Settings</Trans>
				</DropdownMenuItem>
				<DropdownMenuSub>
					<DropdownMenuSubTrigger>
						<SunMoonIcon className="me-2.5 size-4" />
						<Trans>Switch theme</Trans>
					</DropdownMenuSubTrigger>
					<DropdownMenuSubContent className="min-w-36">
						<ThemeRadioItems />
					</DropdownMenuSubContent>
				</DropdownMenuSub>
				{isAdmin() && (
					<>
						<DropdownMenuSeparator />
						<DropdownMenuLabel className="py-1 text-xs font-medium text-muted-foreground">
							<Trans>Admin</Trans>
						</DropdownMenuLabel>
						<AdminLinks />
					</>
				)}
				<DropdownMenuSeparator />
				<DropdownMenuItem onSelect={logOut}>
					<LogOutIcon className="me-2.5 size-4" />
					<Trans>Log Out</Trans>
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	)
}
