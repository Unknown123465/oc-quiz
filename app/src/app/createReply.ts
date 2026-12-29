import {type FinishReason, GoogleGenAI, type Schema, Type} from "@google/genai";
import {getChoseong} from "es-hangul";
import z from "zod";
import {normalizeName} from "./compareName";
import {BLOCKED_FINISH_REASONS} from "./imageScanning";
import {AI_RESPONSE_TIMEOUT, createProfilePrompt, GOOGLE_AI_MODEL, type PromptCharacter, QUESTION_PROMPT, QUIZ_SYSTEM_PROMPT, SAFETY_SETTINGS} from "./prompt";
import {REPLY_MAX_LENGTH} from "./validator";

const MAX_OUTPUT_TOKENS = 200 as const;

/* 답변이 너무 길거나 이름이 들어 있을 때 다시 답하게 하는 횟수(첫 답변 포함) */
const MAX_ATTEMPT = 3 as const;

/* 다시 답하게 해도 계속 이름이 들어 있으면 답변 대신 보여 준다. */
const HIDDEN_REPLY = "그건 알려 줄 수 없어요." as const;

/* "네모난 안경이에요"의 "네"는 대답이 아니므로 뒤에 쉼표, 마침표, 공백이 있는지도 본다. */
const YES_OR_NO = /^(네|아니요)[,.\s]/;

const replyForm = z.object({
	reply: z.string().trim().min(1),
	shortReply: z.string().trim().min(1),
});

/* AI가 replyForm과 같은 모양의 JSON으로 답하게 한다. */
const RESPONSE_SCHEMA: Schema = {
	type: Type.OBJECT,
	properties: {
		reply: {type: Type.STRING},
		shortReply: {type: Type.STRING},
	},
	required: ["reply", "shortReply"],
};

const ai = new GoogleGenAI({
	apiKey: process.env.GOOGLE_AI_API_KEY,
	httpOptions: {
		timeout: AI_RESPONSE_TIMEOUT,
	},
});

/* "히-후-미"처럼 기호를 끼워 넣은 이름도 찾을 수 있게 글자와 숫자만 남긴다.
   "★"처럼 기호로만 된 이름은 남는 글자가 없으므로 기호를 그대로 둔다. */
function removeSymbols(text: string): string {
	const normalized: string = normalizeName(text);

	return normalized.replaceAll(/[^\p{L}\p{N}]/gu, "") || normalized;
}

/* 답변에 캐릭터 이름, 띄어 쓴 이름의 일부(성, 이름), 초성 중 하나라도 들어 있는지 확인한다. */
export function hasCharacterName(reply: string, characterName: string): boolean {
	const replyText: string = removeSymbols(reply);

	/* 성이 한 글자면 평범한 답변에도 자주 들어 있어 일부를 찾을 때는 두 글자부터 확인한다. */
	const nameParts: string[] = characterName.split(/\s+/).filter((part) => removeSymbols(part).length >= 2);
	const choseong: string = getChoseong(characterName).replaceAll(/\s/g, "");

	return (
		normalizeName(reply).includes(normalizeName(characterName)) ||
		[characterName, ...nameParts].some((name) => replyText.includes(removeSymbols(name))) ||
		(choseong.length >= 2 && replyText.includes(choseong))
	);
}

/* 보통 답변과 짧은 답변을 순서대로 돌려준다. 쓸 수 없는 응답이면 빈 배열이다. */
function parseReplies(text: string): string[] {
	try {
		const check = replyForm.safeParse(JSON.parse(text));

		return check.success ? [check.data.reply, check.data.shortReply] : [];
	} catch {
		return [];
	}
}

/* 참여자의 질문에 AI가 답한다.
   질문이 안전 필터에 막히거나 짧게 답할 수 없는 질문이면 null을 돌려주고, AI 서버 오류는 그대로 던진다. */
export async function createReply(character: PromptCharacter, appearance: string, question: string): Promise<string | null> {
	const {charName} = character;

	/* 질문에 태그를 적어 프로필이나 규칙인 척하지 못하게 꺾쇠를 뺀다. */
	const questionText: string = question.replaceAll(/[<>]/g, " ");

	let isNameIncluded: boolean = false;

	/* 앞서 만든 답변. 다시 답하게 할 때 보여 줘야 무엇을 줄이고 바꿀지 안다. */
	let previousReply: string | null = null;

	for (let attempt = 0; attempt < MAX_ATTEMPT; attempt++) {
		const contents: string[] = [
			createProfilePrompt(character),
			`<character-appearance>\n${appearance}\n</character-appearance>`,
			`<question>${questionText}</question>`,
		];

		if (previousReply !== null) {
			contents.push(
				isNameIncluded
					? `앞서 만든 답변 "${previousReply}"에는 캐릭터 이름과 같은 글자가 들어 있습니다. 그 글자를 쓰지 말고 다른 말로 바꿔 답하세요.`
					: `앞서 만든 답변 "${previousReply}"은 ${previousReply.length}자라서 쓸 수 없습니다. 가장 중요한 한 가지만 남겨 ${REPLY_MAX_LENGTH}자 이내로 줄이세요.`
			);
		}

		const aiResponse = await ai.models.generateContent({
			model: GOOGLE_AI_MODEL.question,
			contents,
			config: {
				systemInstruction: `${QUIZ_SYSTEM_PROMPT}\n\n${QUESTION_PROMPT}`,
				safetySettings: SAFETY_SETTINGS,
				maxOutputTokens: MAX_OUTPUT_TOKENS,
				responseMimeType: "application/json",
				responseSchema: RESPONSE_SCHEMA,
			},
		});

		const blockReason = aiResponse.promptFeedback?.blockReason;
		const finishReason: FinishReason | undefined = aiResponse.candidates?.[0]?.finishReason;

		if (blockReason !== undefined || (finishReason !== undefined && BLOCKED_FINISH_REASONS.includes(finishReason))) {
			console.warn("[createReply] 안전 필터 차단", blockReason ?? finishReason);

			return null;
		}

		const replies: string[] = parseReplies(aiResponse.text ?? "");
		const safeReplies: string[] = replies.filter((reply) => !hasCharacterName(reply, charName));

		/* AI는 글자 수를 자주 넘긴다. 보통 답변이 길면 짧은 답변을 쓴다. */
		const reply: string | undefined = safeReplies.find((safeReply) => safeReply.length <= REPLY_MAX_LENGTH);

		if (reply !== undefined) {
			return reply;
		}

		if (replies.length > 0) {
			isNameIncluded = safeReplies.length === 0;
			previousReply = replies[0];
		}

		console.warn("[createReply] 쓸 수 없는 답변", attempt + 1, isNameIncluded ? "이름 포함" : "길이 또는 형식 오류");
	}

	if (isNameIncluded) {
		return HIDDEN_REPLY;
	}

	/* 끝까지 길게 답해도 "네"나 "아니요"로 시작하면 뒤에 덧붙인 말을 떼고 답한다. */
	const yesOrNo: string | undefined = previousReply?.match(YES_OR_NO)?.[1];

	return yesOrNo !== undefined ? `${yesOrNo}.` : null;
}
