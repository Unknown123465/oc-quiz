"use server";

import {redirect} from "next/navigation";
import {getCloseType, normalizeName} from "@/app/compareName";
import {hasExtraChance, loadQuizGame, type QuizGameData, toStringArray} from "@/app/quizGame";
import {answerForm} from "@/app/validator";
import {getQuizPath, type QuizMode} from "@/constants";
import db from "@/prisma/client";

interface AnswerFailureResult {
	success: false;
	message: string;
}

const RETRY_MESSAGE = "정답을 확인하지 못했어요. 잠시 후 다시 시도해 주세요." as const;

type AnswerStatus = "progress" | "success" | "failure";

/* 이번에 외친 이름을 반영한 게임 상태를 정한다. */
function getNextStatus(game: QuizGameData, answer: string): AnswerStatus {
	const {charName} = game.character;

	if (normalizeName(charName) === normalizeName(answer)) {
		return "success";
	}

	/* 한 번 더 받은 기회까지 틀렸다. */
	if (hasExtraChance(game)) {
		return "failure";
	}

	if (game.answerCount + 1 < game.answerLimit) {
		return "progress";
	}

	/* 정답 횟수가 1번인 캐릭터 코드 게임은 비슷하게 틀리면 한 번 더 맞힐 수 있다. */
	const canGetExtraChance: boolean = game.mode === "code" && game.answerLimit === 1 && getCloseType(charName, answer) !== null;

	return canGetExtraChance ? "progress" : "failure";
}

/* 정답인지 확인하고 결과 페이지로 이동하므로 확인하지 못했을 때만 값을 돌려준다. */
export async function answerSubmit(mode: QuizMode, id: string, answer: unknown): Promise<AnswerFailureResult> {
	const check = answerForm.safeParse(answer);

	if (!check.success) {
		return {
			success: false,
			message: check.error.issues[0].message,
		};
	}

	let game: QuizGameData | null;

	try {
		game = await loadQuizGame(mode, id);

		if (game?.status === "progress") {
			/* 힌트로 지운 오답도 보기에 없는 이름으로 본다. */
			if (game.mode === "random" && (check.data === game.hint || !toStringArray(game.candidates).includes(check.data))) {
				return {
					success: false,
					message: "보기에 있는 이름을 골라 주세요.",
				};
			}

			const isExtraChance: boolean = hasExtraChance(game);

			/* 읽었을 때의 횟수를 조건에 넣어야 여러 탭에서 동시에 외쳐도 제한을 넘지 않는다. */
			const {count} = await db.quizGame.updateMany({
				where: {
					publicId: game.publicId,
					status: "progress",
					answerCount: game.answerCount,
					retryUsed: game.retryUsed,
				},
				data: {
					status: getNextStatus(game, check.data),
					lastAnswer: check.data,
					answerCount: isExtraChance ? game.answerCount : game.answerCount + 1,
					retryUsed: isExtraChance ? 1 : game.retryUsed,
				},
			});

			if (count === 0) {
				return {
					success: false,
					message: "다른 창에서 정답을 먼저 외쳤어요. 새로고침하고 확인해 주세요.",
				};
			}
		}
	} catch (err) {
		console.error("[answerSubmit] 정답 확인 실패", err);

		return {
			success: false,
			message: RETRY_MESSAGE,
		};
	}

	/* 이미 끝난 게임이면 정답을 확인하지 않고 저장된 결과를 보여 준다. */
	redirect(game === null ? "/" : `${getQuizPath(mode, id)}/result`, "replace");
}
