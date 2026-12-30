"use server";

import {redirect} from "next/navigation";
import {CHARACTER_NOT_FOUND, characterCodeForm, INVALID_CHARACTER_CODE_MESSAGE, quizSettingForm} from "@/app/validator";
import db from "@/prisma/client";
import {uuidToBin} from "@/prisma/uuid";
import {imageScanning} from "@/app/imageScanning";
import {v7 as uuidv7} from "uuid";
import {getDBErrorMessage} from "@/app/getErrorMessage";
import {saveGameCookie} from "@/app/quizGame";

interface StartCodeFailureResult {
	success: false;
	message: string;
}




export async function startCodeSubmit(code: unknown, setting: unknown): Promise<StartCodeFailureResult> {
	const codeCheck = characterCodeForm.safeParse(code);

	if (!codeCheck.success) {
		return {
			success: false,
			message: INVALID_CHARACTER_CODE_MESSAGE,
		};
	}

	const settingCheck = quizSettingForm.safeParse(setting);

	if (!settingCheck.success) {
		return {
			success: false,
			message: settingCheck.error.issues[0].message,
		};
	}

	const characterCode: string = codeCheck.data;
	const {questionLimit, answerLimit} = settingCheck.data;

	const codeBinary = uuidToBin(characterCode);
	const gameId: string = uuidv7();

	try {
		const character = await db.character.findUnique({
			where: {
				charPublicLink: codeBinary,
				charPublicMode: {
					not: 2,
				},
			},
			select: {
				charId: true,
			},
		});

		if (character === null) {
			return {
				success: false,
				message: CHARACTER_NOT_FOUND,
			};
		}
	} catch (err) {
		console.error("[startCodeSubmit] 캐릭터 조회 실패", err);

		return {
			success: false,
			message: getDBErrorMessage(err),
		};
	}

	const scanningResult = await imageScanning(characterCode);

	if (!scanningResult.success) {
		return scanningResult;
	}

	try {
		const publicResult = await db.character.findUnique({
			where: {
				charPublicLink: codeBinary,
			},
			select: {
				charPublicMode: true,
			},
		});

		if (publicResult === null || publicResult.charPublicMode === 2) {
			return {
				success: false,
				message: CHARACTER_NOT_FOUND,
			};
		}

		await db.quizGame.create({
			data: {
				publicId: uuidToBin(gameId),
				mode: "code",
				charPublicLink: codeBinary,
				questionLimit,
				answerLimit,
			},
		});
	} catch (err) {
		console.error("[startCodeSubmit] 퀴즈 생성 실패", err);

		return {
			success: false,
			message: getDBErrorMessage(err),
		};
	}

	/* 주소에는 캐릭터 uuid만 있어서, 어느 게임인지는 쿠키에 저장한 게임 ID로 찾는다. */
	await saveGameCookie(gameId, "code", characterCode);

	redirect(`/share/${characterCode}`, "push");
}
