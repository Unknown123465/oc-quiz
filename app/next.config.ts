import type {NextConfig} from "next";

/* 공개 프로필 이미지가 있는 R2 버킷의 도메인. 일부 공개 이미지는 최적화하지 않으므로 넣지 않아도 된다.
   배포할 때는 빌드하는 시점에 이 환경 변수가 있어야 한다. */
const r2PublicURL: string | undefined = process.env.R2_PUBLIC_URL;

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
	images: {
		/* next/image는 여기에 있는 주소의 이미지만 최적화한다. */
		remotePatterns: r2PublicURL ? [new URL(`${r2PublicURL}/characters/**`)] : [],
	},
};

export default nextConfig;
