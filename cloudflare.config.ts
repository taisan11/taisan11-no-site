import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "taisan11-dev",
		compatibilityDate: "2026-05-01",
		compatibilityFlags: [
			"nodejs_compat",
			"global_fetch_strictly_public",
		],
		observability: {
			enabled: true,
		},
		assets: {
			notFoundHandling: "404-page",
		},
		domains: [
			"taisan11.dev",
		],
		env: {
			visitor_counter: bindings.kv({
				id: "95f9bd0ecf4a4cccb67358e2c5339447",
			}),
		},
	},
});
