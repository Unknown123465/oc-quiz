import type {Metadata} from "next";
import QuizBoard from "@/app/_components/quiz/QuizBoard";
import {SAMPLE_CANDIDATES, SAMPLE_HINT, SAMPLE_QUESTIONS, SAMPLE_REMAINING_QUESTION} from "@/app/_components/sampleData";

export const metadata: Metadata = {
	title: "스무고개 시작! - OC Quiz",
	description: "질문을 주고받으며 캐릭터의 이름을 맞혀 보세요.",
	robots: "noindex",
};

export default function Page() {
	return <QuizBoard remainingQuestion={SAMPLE_REMAINING_QUESTION} questions={SAMPLE_QUESTIONS} hint={SAMPLE_HINT} candidates={SAMPLE_CANDIDATES} />;
}
