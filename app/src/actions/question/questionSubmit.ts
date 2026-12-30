"use server";

import {refresh} from "next/cache";
import {redirect} from "next/navigation";
import {createReply, getPreviousQuestions, isRefusalReply} from "@/app/createReply";
import {loadQuizGame, type QuizGameData, toStringArray} from "@/app/quizGame";
import {questionForm} from "@/app/validator";
import {getQuizPath, type QuizMode} from "@/constants";
import db from "@/prisma/client";

interface QuestionSuccessResult {
	success: true;
}

interface QuestionFailureResult {
	success: false;
	message: string;
}

type QuestionResult = QuestionSuccessResult | QuestionFailureResult;

const RETRY_MESSAGE = "답변을 받지 못했어요. 질문 횟수는 줄지 않았으니 다시 시도해 주세요." as const;

/* 질문과 답변은 화면에 바로 넘기지 않고 DB에 저장한 뒤, refresh()로 페이지가 다시 읽게 한다. */
export async function questionSubmit(mode: QuizMode, id: string, question: unknown): Promise<QuestionResult> {
	const check = questionForm.safeParse(question);

	if (!check.success) {
		return {
			success: false,
			message: check.error.issues[0].message,
		};
	}

	let currentGame: QuizGameData | null = null;

	try {
		currentGame = await loadQuizGame(mode, id);
	} catch (err) {
		console.error("[questionSubmit] 게임 조회 실패", err);

		return {
			success: false,
			message: RETRY_MESSAGE,
		};
	}

	if (currentGame === null) {
		redirect("/", "replace");
	} else if (currentGame.status !== "progress") {
		redirect(`${getQuizPath(mode, id)}/result`, "replace");
	}

	const {publicId, questionCount, questionLimit, character} = currentGame;

	if (questionCount >= questionLimit) {
		return {
			success: false,
			message: "질문을 모두 썼어요. 이제 정답을 외쳐 보세요.",
		};
	}

	try {
		const questions: string[] = toStringArray(currentGame.questions);
		const replies: string[] = toStringArray(currentGame.replies);

		const reply = await createReply(character, character.quizAnalysis?.appearance ?? "", check.data, getPreviousQuestions(questions, replies));

		if (reply === null) {
			return {
				success: false,
				message: "AI가 답하기 어려운 질문이에요. 더 짧고 구체적으로 질문해 주세요.",
			};
		}

		/* 답변을 받는 동안 다른 탭에서 질문했거나 게임이 끝났으면 저장하지 않는다.
		   읽었을 때의 횟수를 조건에 넣어야 동시에 질문해도 제한을 넘거나 기록이 사라지지 않는다. */
		const {count} = await db.quizGame.updateMany({
			data: {
				questionCount: questionCount + 1,
				questions: [...questions, check.data],
				replies: [...replies, reply],
			},
			where: {
				publicId,
				status: "progress",
				questionCount,
			},
		});

		refresh();

		if (count === 0) {
			return {
				success: false,
				message: "다른 창에서 게임이 먼저 진행됐어요. 확인하고 다시 질문해 주세요.",
			};
		}

		/* 거절한 질문도 횟수와 기록에는 남기고, 입력 칸 밑에 거절한 이유를 보여 준다. */
		if (isRefusalReply(reply)) {
			return {
				success: false,
				message: reply,
			};
		}

		return {
			success: true,
		};
	} catch (err) {
		console.error("[questionSubmit] 답변 생성 실패", err);

		return {
			success: false,
			message: RETRY_MESSAGE,
		};
	}
}
