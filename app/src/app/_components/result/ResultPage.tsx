import {redirect} from "next/navigation";
import CharacterResult from "./CharacterResult";
import FailureResult from "./FailureResult";
import {getCloseType} from "@/app/compareName";
import {hasExtraChance, loadQuizGame} from "@/app/quizGame";
import {getQuizPath, type QuizMode} from "@/constants";
import {binToUuid} from "@/prisma/uuid";

interface ResultPageProps {
	mode: QuizMode;
	id: string;
}

/* 랜덤과 캐릭터 코드의 결과 페이지가 함께 쓴다.
   주소로는 결과를 정할 수 없게, 접속할 때마다 저장된 게임을 읽어 보여 줄 화면을 고른다. */
export default async function ResultPage({mode, id}: ResultPageProps) {
	const game = await loadQuizGame(mode, id);

	if (game === null) {
		redirect("/");
	}

	const {status, lastAnswer, answerLimit, answerCount, questionLimit, character} = game;

	/* 아직 정답을 외치지 않았으면 보여 줄 결과가 없다. */
	if (lastAnswer === null) {
		redirect(getQuizPath(mode, id));
	}

	if (status === "success") {
		return <CharacterResult mode={mode} id={id} questionLimit={questionLimit} isCorrect characterName={character.charName} profileUuid={binToUuid(game.charPublicLink)} />;
	}

	return (
		<FailureResult
			mode={mode}
			id={id}
			questionLimit={questionLimit}
			answer={lastAnswer}
			closeType={mode === "code" ? getCloseType(character.charName, lastAnswer) : null}
			remainingAnswer={status === "progress" ? answerLimit - answerCount : 0}
			hasExtraChance={hasExtraChance(game)}
		/>
	);
}
