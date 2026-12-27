"use server";

import {redirect} from "next/navigation";
import {CHARACTER_NOT_FOUND, characterCodeForm, INVALID_CHARACTER_CODE_MESSAGE, quizSettingForm} from "./validator";
import db from "@/prisma/client";
import {uuidToBin} from "@/prisma/uuid";
import {PrismaClientKnownRequestError} from "@prisma/client/runtime/client";
import {imageScanning} from "./imageScanning";
import {v7 as uuidv7} from "uuid";

interface StartCodeFailureResult {
	success: false;
	message: string;
}

/* 잠시 뒤에 풀릴 수 있는 오류.
   P1001 연결 실패, P1008 시간 초과, P1017 연결 끊김, P2037 연결 수 초과,
   P2039 그 밖의 DB 오류(연결 풀에서 연결을 얻지 못하면 원인과 상관없이 이 코드로 온다) */
const TEMPORARY_ERROR_CODES: readonly string[] = ["P1001", "P1008", "P1017", "P2037", "P2039"];

/* 다시 시도해도 풀리지 않아 개발자가 고쳐야 하는 오류.
   P1000 로그인 실패, P1003 DB 없음, P1010 권한 없음, P2021 테이블 없음, P2022 컬럼 없음 */
const SETTING_ERROR_CODES: readonly string[] = ["P1000", "P1003", "P1010", "P2021", "P2022"];

function getErrorMessage(err: unknown): string {
	if (err instanceof PrismaClientKnownRequestError) {
		if (TEMPORARY_ERROR_CODES.includes(err.code)) {
			return "지금은 캐릭터 정보에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.";
		}

		if (SETTING_ERROR_CODES.includes(err.code)) {
			return "사이트에 문제가 생겨서 캐릭터를 불러올 수 없어요. 나중에 다시 이용해 주세요.";
		}
	}

	return "캐릭터를 불러오는데 실패했어요. 다시 시도해 주세요.";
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
			message: getErrorMessage(err),
		};
	}

	const scanningResult = await imageScanning(characterCode);

	if (!scanningResult.success) {
		return scanningResult;
	}

	await db.quizGame.create({
		data: {
			publicId: uuidToBin(uuidv7()),
			mode: "code",
			charPublicLink: codeBinary,
			questionLimit,
			answerLimit,
		},
	});

	redirect(`/share/${characterCode}`, "push");
}
