import type {Metadata} from "next";
import QuizPage from "@/app/_components/quiz/QuizPage";

export const metadata: Metadata = {
	title: "스무고개 시작! - OC Quiz",
	description: "질문을 주고받으며 캐릭터의 이름을 맞혀 보세요.",
	robots: "noindex",
};

export default async function Page({params}: PageProps<"/random/[hex]">) {
	const {hex} = await params;

	return <QuizPage mode="random" id={hex} />;
}
