import {redirect} from "next/navigation";
import QuizBoard from "./QuizBoard";
import type {QuestionRecord} from "./types";
import {getQuizHint} from "@/app/createHint";
import {hasExtraChance, loadQuizGame, toStringArray} from "@/app/quizGame";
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

	const remainingQuestion: number = game.questionLimit - game.questionCount;
	const remainingAnswer: number = hasExtraChance(game) ? 1 : game.answerLimit - game.answerCount;
	const lowRemainingAnswer: boolean = Math.ceil(game.answerLimit / 4) >= remainingAnswer;

	/* 랜덤에서 힌트를 썼으면 저장된 오답을 보기에서 뺀다. */
	const candidates: string[] = toStringArray(game.candidates).filter((name) => name !== game.hint);

	return (
		<QuizBoard
			mode={mode}
			id={id}
			questionLimit={game.questionLimit}
			remainingQuestion={remainingQuestion}
			remainingAnswer={remainingAnswer}
			lowRemainingAnswer={lowRemainingAnswer}
			questions={questions}
			savedHint={getQuizHint(mode, game.hint)}
			candidates={mode === "random" ? candidates : undefined}
		/>
	);
}
