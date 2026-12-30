import {redirect} from "next/navigation";
import QuizBoard from "./QuizBoard";
import type {QuestionRecord} from "./types";
import {loadQuizGame, toStringArray} from "@/app/quizGame";
import {getQuizPath, type QuizMode} from "@/constants";

interface QuizPageProps {
	mode: QuizMode;
	id: string;
}

/* 랜덤과 캐릭터 코드의 퀴즈 페이지가 함께 쓴다.
   QuizBoard는 클라이언트 컴포넌트라 정답을 알 수 있는 값은 넘기지 않는다. */
export default async function QuizPage({mode, id}: QuizPageProps) {
	const game = await loadQuizGame(mode, id);

	if (game === null) {
		redirect("/", "replace");
	}

	if (game.status !== "progress") {
		redirect(`${getQuizPath(mode, id)}/result`, "replace");
	}

	const replies: string[] = toStringArray(game.replies);
	const questions: QuestionRecord[] = toStringArray(game.questions).map((question, index) => ({
		id: index,
		question,
		answer: replies[index],
	}));

	return (
		<QuizBoard
			mode={mode}
			id={id}
			questionLimit={game.questionLimit}
			remainingQuestion={game.questionLimit - game.questionCount}
			questions={questions}
			candidates={mode === "random" ? toStringArray(game.candidates) : undefined}
		/>
	);
}
