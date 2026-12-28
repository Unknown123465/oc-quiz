import {ApiError, FinishReason, GoogleGenAI} from "@google/genai";
import db from "@/prisma/client";
import {uuidToBin} from "@/prisma/uuid";
import {createProfilePrompt, IMAGE_SCANNING_PROMPT, GOOGLE_AI_MODEL, QUIZ_SYSTEM_PROMPT, SAFETY_SETTINGS, AI_RESPONSE_TIMEOUT} from "./prompt";
import {CHARACTER_NOT_FOUND, characterCodeForm, INVALID_CHARACTER_CODE_MESSAGE} from "./validator";
import {charImageBucket, charImageKey, readCharImage} from "./r2";

interface ImageScanningSuccessResult {
	success: true;
}

interface ImageScanningFailureResult {
	success: false;
	message: string;
	/* 안전 필터에 막혔을 때만 true. 서버 오류처럼 다시 시도하면 되는 실패와 구분한다. */
	isBlocked: boolean;
}

type ImageScanningResult = ImageScanningSuccessResult | ImageScanningFailureResult;

export const BLOCKED_FINISH_REASONS: FinishReason[] = [FinishReason.SAFETY, FinishReason.PROHIBITED_CONTENT, FinishReason.BLOCKLIST, FinishReason.SPII];

const MAX_OUTPUT_TOKENS = 4000 as const;

const BLOCKED_MESSAGE = "이 캐릭터는 AI가 다룰 수 없어서 퀴즈를 할 수 없어요." as const;

export const RETRY_MESSAGE = "퀴즈를 준비하다가 문제가 생겼어요. 잠시 후 다시 시도해 주세요." as const;

const ai = new GoogleGenAI({
	apiKey: process.env.GOOGLE_AI_API_KEY,
	httpOptions: {
		timeout: AI_RESPONSE_TIMEOUT,
	},
});

export async function imageScanning(uuid: unknown): Promise<ImageScanningResult> {
	const check = characterCodeForm.safeParse(uuid);

	if (!check.success) {
		return {
			success: false,
			message: INVALID_CHARACTER_CODE_MESSAGE,
			isBlocked: false,
		};
	}

	const characterCode: string = check.data;

	try {
		const codeBinary = uuidToBin(characterCode);

		const character = await db.character.findUnique({
			where: {
				charPublicLink: codeBinary,
				charPublicMode: {
					not: 2,
				},
			},
			select: {
				charName: true,
				charMessage: true,
				charKind: true,
				charAge: true,
				charBirthday: true,
				charHeight: true,
				charBirthplace: true,
				charMbti: true,
				charPersonality: true,
				charLike: true,
				charHate: true,
				charTmi: true,
				charPublicMode: true,
				charUploaderId: true,
				charImage: true,
				quizAnalysis: {
					select: {
						charImage: true,
						blockedCount: true,
						appearance: true,
					},
				},
			},
		});

		if (character === null) {
			return {
				success: false,
				message: CHARACTER_NOT_FOUND,
				isBlocked: false,
			};
		}

		const {quizAnalysis} = character;

		const isSameImage: boolean = quizAnalysis?.charImage === character.charImage;

		if (quizAnalysis !== null && isSameImage && quizAnalysis.blockedCount >= 10) {
			return {
				success: false,
				message: BLOCKED_MESSAGE,
				isBlocked: true,
			};
		} else if (isSameImage && quizAnalysis?.appearance) {
			return {
				success: true,
			};
		}

		const imageBody = await readCharImage(charImageBucket(character.charPublicMode), charImageKey(character.charUploaderId, character.charImage));

		const aiResponse = await ai.models.generateContent({
			model: GOOGLE_AI_MODEL.imageScanning,
			contents: [
				QUIZ_SYSTEM_PROMPT,
				createProfilePrompt(character),
				IMAGE_SCANNING_PROMPT,
				{
					inlineData: {
						data: await imageBody.transformToString("base64"),
						mimeType: "image/png",
					},
				},
			],
			config: {
				safetySettings: SAFETY_SETTINGS,
				maxOutputTokens: MAX_OUTPUT_TOKENS,
			},
		});

		const blockReason = aiResponse.promptFeedback?.blockReason;
		const finishReason: FinishReason | undefined = aiResponse.candidates?.[0]?.finishReason;

		if (blockReason !== undefined || (finishReason !== undefined && BLOCKED_FINISH_REASONS.includes(finishReason))) {
			console.warn("[imageScanning] 안전 필터 차단", blockReason ?? finishReason);

			await db.quizAnalysis.upsert({
				create: {
					charImage: character.charImage,
					blockedCount: 1,
					charPublicLink: codeBinary,
				},
				update: {
					charImage: character.charImage,
					blockedCount: isSameImage ? {increment: 1} : 1,
					appearance: null,
				},
				where: {
					charPublicLink: codeBinary,
				},
			});

			return {
				success: false,
				message: BLOCKED_MESSAGE,
				isBlocked: true,
			};
		}

		if (finishReason === undefined || finishReason !== FinishReason.STOP) {
			throw new Error(`알 수 없는 종료 사유: ${finishReason}`);
		}

		const appearance = aiResponse.text?.trim();

		if (!appearance) {
			throw new Error("AI 분석 응답이 비어있음.");
		}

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
				isBlocked: false,
			};
		}

		await db.quizAnalysis.upsert({
			create: {
				charImage: character.charImage,
				blockedCount: 0,
				charPublicLink: codeBinary,
				appearance,
			},
			update: {
				charImage: character.charImage,
				blockedCount: 0,
				appearance,
			},
			where: {
				charPublicLink: codeBinary,
			},
		});

		return {
			success: true,
		};
	} catch (err) {
		console.error("[imageScanning] 이미지 분석 실패", err);

		return {
			success: false,
			message: err instanceof ApiError && err.status === 429 ? "지금은 요청이 밀려 있어요. 잠시 뒤에 다시 시도해 주세요." : RETRY_MESSAGE,
			isBlocked: false,
		};
	}
}
