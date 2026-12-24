import type {Metadata} from "next";
import "./globals.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import localFont from "next/font/local";
import {InlineScript} from "@/components/InlineScript";
import Header from "@/components/layout/header/Header";
import Footer from "@/components/layout/footer/Footer";

const pretendard = localFont({
	src: "./fonts/PretendardStdVariable.woff2",
	display: "swap",
	weight: "45 920",
});

export const metadata: Metadata = {
	title: "OC Quiz",
	description: "질문을 주고받으며 자작 캐릭터의 이름을 맞혀 보세요.",
};

export default function RootLayout({children}: LayoutProps<"/">) {
	return (
		<html lang="ko" className={pretendard.className} suppressHydrationWarning>
			<head>
				{/* 저장해 둔 테마를 화면이 그려지기 전에 적용해 첫 화면이 번쩍이지 않게 한다. */}
				<InlineScript
					html={`(function(){
					try {
						const value = localStorage.getItem("color-theme");
						if(value === "dark" || value === "light") {
							document.documentElement.dataset.theme = value;
						}
					} catch (e) {}
					})()`}
				/>
			</head>

			<body>
				<Header />
				{children}
				<Footer />
			</body>
		</html>
	);
}
