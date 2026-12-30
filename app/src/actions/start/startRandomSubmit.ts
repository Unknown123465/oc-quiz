"use server";

import crypto from "crypto";
import {redirect} from "next/navigation";
import {v7 as uuidv7} from "uuid";
import {createFakeNames} from "@/app/createFakeNames";
import {imageScanning, RETRY_MESSAGE} from "@/app/imageScanning";
import {loadQuizGame, saveGameCookie} from "@/app/quizGame";
import {PUBLIC_MODE_PUBLIC} from "@/app/r2";
import {CHARACTER_NOT_FOUND, quizSettingForm} from "@/app/validator";
import db from "@/prisma/client";
import {binToUuid, uuidToBin} from "@/prisma/uuid";

interface StartRandomFailureResult {
	success: false;
	message: string;
}

interface RandomCharacter {
	charPublicLink: Uint8Array<ArrayBuffer>;
	charName: string;
}

const MAX_ATTEMPT = 10 as const;

/* 후보가 4개뿐이라 여러 번 맞힐 수 있으면 찍어서 맞히기 쉽다. 설정값과 상관없이 1번으로 고정한다. */
const RANDOM_ANSWER_LIMIT = 1 as const;

const NO_CHARACTER_MESSAGE = "지금은 퀴즈를 시작할 수 있는 랜덤 캐릭터가 없어요. 나중에 다시 시도하거나 캐릭터 코드로 시작해 주세요." as const;

/* 이미 뽑은 캐릭터를 뺀 공개 캐릭터 중에서 하나를 무작위로 뽑는다. 남은 캐릭터가 없으면 null을 돌려준다. */
async function pickRandomCharacter(pickedLinks: Uint8Array<ArrayBuffer>[]): Promise<RandomCharacter | null> {
	const where = {
		charPublicMode: PUBLIC_MODE_PUBLIC,
		charPublicLink: {
			notIn: pickedLinks,
		},
	} as const;

	const count: number = await db.character.count({
		where,
	});

	if (count === 0) {
		return null;
	}

	return db.character.findFirst({
		where,
		select: {
			charPublicLink: true,
			charName: true,
		},
		orderBy: {
			charId: "asc",
		},
		skip: crypto.randomInt(count),
	});
}

/* 순서로 정답을 알아챌 수 없게 섞는다. */
function shuffle(names: string[]): string[] {
	const result: string[] = [...names];

	for (let index = result.length - 1; index > 0; index--) {
		const target: number = crypto.randomInt(index + 1);

		[result[index], result[target]] = [result[target], result[index]];
	}

	return result;
}

/* 성공하면 퀴즈 페이지로 이동하므로 실패했을 때만 값을 돌려준다.
   결과 화면에서 다른 캐릭터로 시도할 때는 방금 한 게임의 ID를 넘겨 같은 캐릭터가 다시 나오지 않게 한다. */
export async function startRandomSubmit(setting: unknown, previousGameId?: string): Promise<StartRandomFailureResult> {
	const check = quizSettingForm.safeParse(setting);

	if (!check.success) {
		return {
			success: false,
			message: check.error.issues[0].message,
		};
	}

	/* 캐릭터 uuid로는 프로젝트 OC의 프로필을 열 수 있어서, 주소에는 판마다 새로 만든 ID를 쓴다. */
	const gameId: string = uuidv7();
	const pickedLinks: Uint8Array<ArrayBuffer>[] = [];
	let isCreated: boolean = false;

	try {
		const previousGame = previousGameId === undefined ? null : await loadQuizGame("random", previousGameId);

		if (previousGame !== null) {
			pickedLinks.push(previousGame.charPublicLink);
		}

		while (!isCreated && pickedLinks.length < MAX_ATTEMPT) {
			const character = await pickRandomCharacter(pickedLinks);

			if (character === null) {
				break;
			}

			const {charPublicLink, charName} = character;

			pickedLinks.push(charPublicLink);

			const scanningResult = await imageScanning(binToUuid(charPublicLink));

			if (!scanningResult.success) {
				/* 안전 필터에 막혔거나 그사이 비공개, 삭제된 캐릭터면 다른 캐릭터를 뽑는다. */
				if (scanningResult.isBlocked || scanningResult.message === CHARACTER_NOT_FOUND) {
					continue;
				}

				return {
					success: false,
					message: scanningResult.message,
				};
			}

			const fakeNames = await createFakeNames(charName);

			if (fakeNames === null) {
				continue;
			}

			/* AI가 답하는 동안 공개 설정이 바뀌었을 수 있어 저장하기 직전에 다시 확인한다. */
			const publicResult = await db.character.findUnique({
				where: {
					charPublicLink,
				},
				select: {
					charPublicMode: true,
				},
			});

			if (publicResult?.charPublicMode !== PUBLIC_MODE_PUBLIC) {
				continue;
			}

			await db.quizGame.create({
				data: {
					publicId: uuidToBin(gameId),
					charPublicLink,
					mode: "random",
					questionLimit: check.data.questionLimit,
					answerLimit: RANDOM_ANSWER_LIMIT,
					candidates: shuffle([charName, ...fakeNames]),
				},
			});

			isCreated = true;
		}
	} catch (err) {
		console.error("[startRandomSubmit] 랜덤 게임 시작 실패", err);

		return {
			success: false,
			message: RETRY_MESSAGE,
		};
	}

	if (!isCreated) {
		return {
			success: false,
			message: NO_CHARACTER_MESSAGE,
		};
	}

	await saveGameCookie(gameId, "random", gameId);

	redirect(`/random/${gameId}`, "push");
}
