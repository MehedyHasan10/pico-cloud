package migrations

import (
	"ganigeorgiev.com/pocketbase/pocketbase/core"
	m "ganigeorgiev.com/pocketbase/pocketbase/migrations"
)

// Renames the app to Pico Cloud (used in email sender names and templates).
// An app name customized by an administrator is kept.
func init() {
	m.Register(func(app core.App) error {
		settings := app.Settings()
		if settings.Meta.AppName != "Beszel" {
			return nil
		}
		settings.Meta.AppName = "Pico Cloud"
		return app.Save(settings)
	}, nil)
}
