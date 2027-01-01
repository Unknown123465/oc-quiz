"use server";

import {refresh} from "next/cache";
import {redirect} from "next/navigation";
import type {QuizHint} from "@/app/_components/quiz/types";
import {createHint, getQuizHint} from "@/app/createHint";
import {loadQuizGame, type QuizGameData} from "@/app/quizGame";
import {getQuizPath, type QuizMode} from "@/constants";
import db from "@/prisma/client";

interface HintSuccessResult {
	success: true;
	result?: QuizHint;
}

interface HintFailureResult {
	success: false;
	message: string;
}

type HintResult = HintSuccessResult | HintFailureResult;

/* 캐릭터 코드는 힌트를 돌려주고, 랜덤은 refresh()로 페이지가 오답 하나를 뺀 보기를 다시 읽게 한다. */
export async function hintSubmit(mode: QuizMode, id: string): Promise<HintResult> {
	let game: QuizGameData | null;

	try {
		game = await loadQuizGame(mode, id);

		if (game?.status === "progress") {
			/* 이미 힌트를 요청한 게임이면 새로 만들지 않고 저장된 값을 쓴다. */
			const hint: string = game.hint ?? createHint(game);

			if (game.hint === null) {
				/* 여러 탭에서 동시에 요청해도 오답이 두 개 지워지지 않게 힌트가 없을 때만 저장한다. */
				const {count} = await db.quizGame.updateMany({
					data: {
						hint,
					},
					where: {
						publicId: game.publicId,
						status: "progress",
						hint: null,
					},
				});

				if (count === 0) {
					refresh();

					return {
						success: false,
						message: "다른 창에서 게임이 먼저 진행됐어요. 바뀐 화면을 확인해 주세요.",
					};
				}
			}

			if (mode === "random") {
				refresh();
			}

			return {
				success: true,
				result: getQuizHint(mode, hint),
			};
		}
	} catch (err) {
		console.error("[hintSubmit] 힌트 저장 실패", err);

		return {
			success: false,
			message: "힌트를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.",
		};
	}

	redirect(game === null ? "/" : `${getQuizPath(mode, id)}/result`, "replace");
}
