import type {Metadata} from "next";
import ResultPage from "@/app/_components/result/ResultPage";

/* 정답인지 오답인지는 저장된 게임을 읽어야 알 수 있어 제목은 하나로 쓴다. */
export const metadata: Metadata = {
	title: "스무고개 결과 - OC Quiz",
	description: "캐릭터의 이름을 맞혔는지 확인해 보세요.",
	robots: "noindex",
};

export default async function Page({params}: PageProps<"/random/[hex]/result">) {
	const {hex} = await params;

	return <ResultPage mode="random" id={hex} />;
}
