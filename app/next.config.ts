import type {NextConfig} from "next";

const nextConfig: NextConfig = {
	/* config options here */
	reactCompiler: true,
	allowedDevOrigins: ["127.0.0.1", "localhost"],
	experimental: {
		authInterrupts: true,
		useLightningcss: true,
		lightningCssFeatures: {
			exclude: ["light-dark"],
		},
		serverActions: {
			bodySizeLimit: "2mb",
		},
	},
};

export default nextConfig;
