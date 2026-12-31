"use server";

import {redirect} from "next/navigation";
import {loadQuizGame, type QuizGameData} from "@/app/quizGame";
import type {QuizMode} from "@/constants";
import db from "@/prisma/client";
import {binToUuid} from "@/prisma/uuid";
import {getCharImageURL} from "@/app/getCharImageURL";

export interface AnswerCharacter {
	characterName: string;
	characterColor: string;
	profileUuid: string;
	charImageURL: string | null;
	charPublicMode: number;
}

interface ShowAnswerSuccessResult {
	success: true;
	result: AnswerCharacter;
}

interface ShowAnswerFailureResult {
	success: false;
	message: string;
}

type ShowAnswerResult = ShowAnswerSuccessResult | ShowAnswerFailureResult;

/* 정답을 보여 준다. 정답을 본 뒤에 다시 맞힐 수 없게 기회가 남아 있어도 게임을 끝낸다. */
export async function showAnswerSubmit(mode: QuizMode, id: string): Promise<ShowAnswerResult> {
	let game: QuizGameData | null;

	try {
		game = await loadQuizGame(mode, id);

		/* 아직 정답을 외치지 않은 게임은 결과 화면이 없으므로 정답도 보여 주지 않는다. */
		if (game !== null && game.lastAnswer !== null) {
			await db.quizGame.updateMany({
				data: {
					status: "failure",
				},
				where: {
					publicId: game.publicId,
					status: "progress",
				},
			});

			const charImageURL = await getCharImageURL(game.character);

			return {
				success: true,
				result: {
					characterName: game.character.charName,
					characterColor: game.character.charColor,
					profileUuid: binToUuid(game.charPublicLink),
					charImageURL,
					charPublicMode: game.character.charPublicMode,
				},
			};
		}
	} catch (err) {
		console.error("[showAnswerSubmit] 정답 조회 실패", err);

		return {
			success: false,
			message: "정답을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
		};
	}

	redirect("/", "replace");
}
