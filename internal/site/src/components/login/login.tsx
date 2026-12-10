import { t } from "@lingui/core/macro"
import { Trans } from "@lingui/react/macro"
import { ActivityIcon, BellRingIcon, ContainerIcon, UsersIcon } from "lucide-react"
import { useStore } from "@nanostores/react"
import { useEffect, useMemo, useState } from "react"
import { UserAuthForm } from "@/components/login/auth-form"
import { pb } from "@/lib/api"
import { $authenticated } from "@/lib/stores"
import { Logo } from "../logo"
import { ThemeMenu } from "../layout/theme-menu"
import { $router } from "../router"
import { useTheme } from "../theme-provider"
import ForgotPassword from "./forgot-pass-form"
import { loadLogin } from "./load-login"
import { OtpRequestForm } from "./otp-forms"

export default function () {
	const page = useStore($router)
	const [login, setLogin] = useState<Awaited<ReturnType<typeof loadLogin>>>()
	const isFirstRun = login?.firstRun ?? false
	const { resolvedTheme } = useTheme()

	// Load once on mount; switching between login routes reuses the result.
	useEffect(() => {
		const controller = new AbortController()
		const autoLogin = !!globalThis.BESZEL.AUTO_LOGIN
		// keep the title neutral while automatic authentication may still succeed
		document.title = autoLogin ? "Pico Cloud" : `${t`Login`} / Pico Cloud`
		loadLogin(
			pb,
			{
				route: $router.get()?.route,
				search: window.location.search,
				loggedOut: !!sessionStorage.getItem("lo"),
				autoLogin,
			},
			controller.signal
		)
			.then((result) => {
				if (controller.signal.aborted) return
				if (result.authenticated) {
					$authenticated.set(true)
					return
				}
				document.title = `${t`Login`} / Pico Cloud`
				setLogin(result)
			})
			.catch((error) => {
				if (!controller.signal.aborted) console.error(error)
			})
		return () => controller.abort()
	}, [])

	const subtitle = useMemo(() => {
		if (isFirstRun) {
			return t`Please create an admin account`
		} else if (page?.route === "forgot_password") {
			return t`Enter email address to reset password`
		} else if (page?.route === "request_otp") {
			return t`Request a one-time password`
		} else {
			return t`Please sign in to your account`
		}
	}, [isFirstRun, page])

	const heading = useMemo(() => {
		if (page?.route === "forgot_password") {
			return t`Forgot password?`
		} else if (page?.route === "request_otp") {
			return t`One-time password`
		}
		return isFirstRun ? t`Create account` : t`Sign in`
	}, [isFirstRun, page])

	if (!login) {
		return null
	}

	return (
		<div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
			<BrandPanel />
			<main className="relative flex items-center justify-center px-4 py-12">
				<div className="absolute top-3 end-3">
					<ThemeMenu />
				</div>
				<div
					className="grid w-full gap-6 animate-enter"
					// @ts-expect-error
					style={{ maxWidth: "22rem", "--border": resolvedTheme === "light" ? "hsl(220, 13%, 84%)" : "hsl(224, 9%, 22%)" }}
				>
					<div className="text-center lg:text-start">
						<h1 className="mb-2">
							{/* Logo's aria-label provides the heading text on small screens */}
							<Logo className="h-12 mx-auto mb-6 lg:hidden" />
							<span className="hidden text-2xl font-semibold tracking-tight lg:block">{heading}</span>
						</h1>
						<p className="text-sm text-muted-foreground">{subtitle}</p>
					</div>
					{page?.route === "forgot_password" ? (
						<ForgotPassword />
					) : page?.route === "request_otp" ? (
						<OtpRequestForm />
					) : (
						<UserAuthForm isFirstRun={isFirstRun} authMethods={login.authMethods} />
					)}
				</div>
			</main>
		</div>
	)
}

/** Product panel shown beside the sign-in form on large screens */
function BrandPanel() {
	const features = [
		{ Icon: ActivityIcon, text: <Trans>Real-time and historical CPU, memory, disk, network and GPU metrics</Trans> },
		{ Icon: ContainerIcon, text: <Trans>Docker and Podman container statistics</Trans> },
		{ Icon: BellRingIcon, text: <Trans>Configurable alerts with email and webhook notifications</Trans> },
		{ Icon: UsersIcon, text: <Trans>Multi-user access with OAuth / OIDC support</Trans> },
	]
	return (
		<aside className="relative hidden overflow-hidden bg-[hsl(228_22%_7%)] p-10 text-white lg:flex lg:flex-col xl:p-14">
			<div className="bg-grid pointer-events-none absolute inset-0 text-white/40 [mask-image:radial-gradient(ellipse_at_30%_40%,black,transparent_75%)]" />
			<div className="pointer-events-none absolute -top-40 -start-32 size-[34rem] rounded-full bg-[#747bff]/30 blur-[120px]" />
			<div className="pointer-events-none absolute -bottom-48 end-[-8rem] size-[30rem] rounded-full bg-[#24eb5c]/15 blur-[120px]" />
			<Logo onDark className="relative h-12 self-start" />
			<div className="relative my-auto max-w-md py-12">
				<p className="text-3xl font-semibold leading-tight tracking-tight xl:text-4xl">
					<Trans>Lightweight server monitoring for your whole fleet.</Trans>
				</p>
				<ul className="mt-8 grid gap-4 text-[0.9375rem] text-white/75">
					{features.map(({ Icon, text }, i) => (
						<li key={i} className="flex items-start gap-3">
							<span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border border-white/10 bg-white/5">
								<Icon className="size-3.5 text-white/90" />
							</span>
							<span>{text}</span>
						</li>
					))}
				</ul>
			</div>
			<div className="relative flex items-center gap-3 text-xs text-white/50">
				<a href="https://github.com/henrygd/beszel" target="_blank" rel="noopener" className="hover:text-white/80">
					GitHub
				</a>
				<span aria-hidden="true">·</span>
				<span>Pico Cloud {globalThis.BESZEL?.HUB_VERSION}</span>
			</div>
		</aside>
	)
}
