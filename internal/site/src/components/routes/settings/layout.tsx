import { t } from "@lingui/core/macro"
import { Trans, useLingui } from "@lingui/react/macro"
import { useStore } from "@nanostores/react"
import { getPagePath, redirectPage } from "@nanostores/router"
import {
	AlertOctagonIcon,
	BellIcon,
	FileSlidersIcon,
	FingerprintIcon,
	HeartPulseIcon,
	KeyRoundIcon,
	SettingsIcon,
} from "lucide-react"
import { lazy, useEffect } from "react"
import { $router } from "@/components/router.tsx"
import { PageHeader } from "@/components/layout/page-header.tsx"
import { Card } from "@/components/ui/card.tsx"
import { toast } from "@/components/ui/use-toast.ts"
import { saveUserSettings } from "@/lib/api"
import { $userSettings } from "@/lib/stores.ts"
import type { UserSettings } from "@/types"
import { SidebarNav } from "./sidebar-nav.tsx"

const generalSettingsImport = () => import("./general.tsx")
const notificationsSettingsImport = () => import("./notifications.tsx")
const configYamlSettingsImport = () => import("./config-yaml.tsx")
const fingerprintsSettingsImport = () => import("./tokens-fingerprints.tsx")
const alertsHistoryDataTableSettingsImport = () => import("./alerts-history-data-table.tsx")
const heartbeatSettingsImport = () => import("./heartbeat.tsx")
const apiKeysSettingsImport = () => import("./api-keys.tsx")

const GeneralSettings = lazy(generalSettingsImport)
const NotificationsSettings = lazy(notificationsSettingsImport)
const ConfigYamlSettings = lazy(configYamlSettingsImport)
const FingerprintsSettings = lazy(fingerprintsSettingsImport)
const AlertsHistoryDataTableSettings = lazy(alertsHistoryDataTableSettingsImport)
const HeartbeatSettings = lazy(heartbeatSettingsImport)
const ApiKeysSettings = lazy(apiKeysSettingsImport)

export async function saveSettings(newSettings: Partial<UserSettings>) {
	try {
		await saveUserSettings(newSettings)
		toast({
			title: t`Settings saved`,
			description: t`Your user settings have been updated.`,
		})
	} catch (e) {
		console.error("save settings", e)
		toast({
			title: t`Failed to save settings`,
			description: t`Check logs for more details.`,
			variant: "destructive",
		})
	}
}

export default function SettingsLayout() {
	const { t } = useLingui()

	const sidebarNavItems = [
		{
			title: t({ message: `General`, comment: "Context: General settings" }),
			href: getPagePath($router, "settings", { name: "general" }),
			icon: SettingsIcon,
		},
		{
			title: t`Notifications`,
			href: getPagePath($router, "settings", { name: "notifications" }),
			icon: BellIcon,
			preload: notificationsSettingsImport,
		},
		{
			title: t`Tokens & Fingerprints`,
			href: getPagePath($router, "settings", { name: "tokens" }),
			icon: FingerprintIcon,
			noReadOnly: true,
			preload: fingerprintsSettingsImport,
		},
		{
			title: t`API Keys`,
			href: getPagePath($router, "settings", { name: "api-keys" }),
			icon: KeyRoundIcon,
			preload: apiKeysSettingsImport,
		},
		{
			title: t`Alert History`,
			href: getPagePath($router, "settings", { name: "alert-history" }),
			icon: AlertOctagonIcon,
			preload: alertsHistoryDataTableSettingsImport,
		},
		{
			title: t`Heartbeat`,
			href: getPagePath($router, "settings", { name: "heartbeat" }),
			icon: HeartPulseIcon,
			admin: true,
			preload: heartbeatSettingsImport,
		},
		{
			title: t`YAML Config`,
			href: getPagePath($router, "settings", { name: "config" }),
			icon: FileSlidersIcon,
			admin: true,
			preload: configYamlSettingsImport,
		},
	]

	const page = useStore($router)

	// biome-ignore lint/correctness/useExhaustiveDependencies: no dependencies
	useEffect(() => {
		document.title = `${t`Settings`} / Pico Cloud`
		// @ts-expect-error redirect to account page if no page is specified
		if (!page?.params?.name) {
			redirectPage($router, "settings", { name: "general" })
		}
	}, [])

	return (
		<div className="grid gap-5 mb-14">
			<PageHeader
				title={<Trans>Settings</Trans>}
				description={<Trans>Manage display and notification preferences.</Trans>}
			/>
			<div className="grid gap-4 md:grid-cols-[12.5rem_minmax(0,1fr)] md:gap-6 lg:gap-8">
				<aside className="min-w-0">
					<SidebarNav items={sidebarNavItems} />
				</aside>
				<Card className="min-w-0 min-h-96 px-4 pt-5 pb-8 sm:px-7 sm:pt-6 animate-enter">
					{/* @ts-ignore */}
					<SettingsContent name={page?.params?.name ?? "general"} />
				</Card>
			</div>
		</div>
	)
}

function SettingsContent({ name }: { name: string }) {
	const userSettings = useStore($userSettings)

	switch (name) {
		case "general":
			return <GeneralSettings userSettings={userSettings} />
		case "notifications":
			return <NotificationsSettings userSettings={userSettings} />
		case "config":
			return <ConfigYamlSettings />
		case "tokens":
			return <FingerprintsSettings />
		case "alert-history":
			return <AlertsHistoryDataTableSettings />
		case "heartbeat":
			return <HeartbeatSettings />
		case "api-keys":
			return <ApiKeysSettings />
	}
}
