import {type FinishReason, GoogleGenAI, type Schema, Type} from "@google/genai";
import {getChoseong} from "es-hangul";
import z from "zod";
import {getNameParts, normalizeName} from "./compareName";
import {BLOCKED_FINISH_REASONS} from "./imageScanning";
import {AI_RESPONSE_TIMEOUT, createProfilePrompt, GOOGLE_AI_MODEL, NAME_REFUSAL_REPLY, OFF_TOPIC_REPLY, type PromptCharacter, QUESTION_PROMPT, QUIZ_SYSTEM_PROMPT, SAFETY_SETTINGS} from "./prompt";
import {REPLY_MAX_LENGTH} from "./validator";

const MAX_OUTPUT_TOKENS = 300 as const;

/* 답변이 너무 길거나 이름이 들어 있을 때 다시 답하게 하는 횟수(첫 답변 포함) */
const MAX_ATTEMPT = 3 as const;

/* 다시 답하게 해도 계속 이름이 들어 있으면 답변 대신 보여 준다. */
const HIDDEN_REPLY = "그건 알려 줄 수 없어요." as const;

const REFUSAL_REPLIES = [NAME_REFUSAL_REPLY, OFF_TOPIC_REPLY, HIDDEN_REPLY] as const;

/* 이어지는 질문인지 알 수 있게 함께 보내는 앞선 질문의 수 */
const PREVIOUS_QUESTION_COUNT = 3 as const;

/* "네모난 안경이에요"의 "네"는 대답이 아니므로 뒤에 쉼표, 마침표, 공백이 있는지도 본다. */
const YES_OR_NO = /^(네|아니요)[,.\s]/;

const replyForm = z.object({
	reply: z.string().trim().min(1),
	shortReply: z.string().trim().min(1),
});

/* AI가 replyForm을 담은 JSON으로 답하게 한다. firstQuestion은 쓰지 않지만, 여러 가지를 한꺼번에 물었을 때
   답할 질문 하나를 먼저 적게 해야 나머지 질문에 답하지 않는다. 그래서 맨 앞에 와야 한다. */
const RESPONSE_SCHEMA: Schema = {
	type: Type.OBJECT,
	properties: {
		firstQuestion: {type: Type.STRING},
		reply: {type: Type.STRING},
		shortReply: {type: Type.STRING},
	},
	required: ["firstQuestion", "reply", "shortReply"],
	propertyOrdering: ["firstQuestion", "reply", "shortReply"],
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
	const choseong: string = getChoseong(characterName).replaceAll(/\s/g, "");

	return (
		normalizeName(reply).includes(normalizeName(characterName)) ||
		[characterName, ...getNameParts(characterName)].some((name) => replyText.includes(removeSymbols(name))) ||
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

/* 질문을 거절한 답변인지 확인한다.
   AI가 마침표를 빼거나 띄어쓰기를 다르게 해도 찾을 수 있게 기호와 공백을 빼고 비교한다. */
export function isRefusalReply(reply: string): boolean {
	return REFUSAL_REPLIES.some((refusalReply) => removeSymbols(reply).includes(removeSymbols(refusalReply)));
}

/* 거절한 질문을 뺀 최근 질문을 오래된 순서로 돌려준다. questions와 replies는 같은 순서로 짝이 맞는다. */
export function getPreviousQuestions(questions: string[], replies: string[]): string[] {
	return questions.filter((_, index) => !isRefusalReply(replies[index] ?? "")).slice(-PREVIOUS_QUESTION_COUNT);
}

/* 질문에 태그를 적어 프로필이나 규칙인 척하지 못하게 꺾쇠를 뺀다. */
function removeTags(question: string): string {
	return question.replaceAll(/[<>]/g, " ");
}

/* 질문 하나로 여러 답을 듣지 못하게 첫 물음표까지만 남긴다. 물음표가 없으면 그대로 돌려준다.
   "옷과 눈 색이 뭐야?"처럼 물음표로 나눌 수 없는 질문은 QUESTION_PROMPT에서 하나만 답하게 한다. */
function getFirstQuestion(question: string): string {
	return question.match(/^[?？\s]*[^?？]+[?？]/)?.[0] ?? question;
}

/* 참여자의 질문에 AI가 답한다. previousQuestions는 "색깔이 뭐야?"처럼 앞 질문에서 이어지는 질문을 알아듣는 데만 쓴다.
   질문이 안전 필터에 막히거나 짧게 답할 수 없는 질문이면 null을 돌려주고, AI 서버 오류는 그대로 던진다. */
export async function createReply(character: PromptCharacter, appearance: string, question: string, previousQuestions: string[]): Promise<string | null> {
	const {charName} = character;

	const previousQuestionText: string = previousQuestions.map((previousQuestion) => `- ${removeTags(getFirstQuestion(previousQuestion))}`).join("\n");

	let isNameIncluded: boolean = false;

	/* 앞서 만든 답변. 다시 답하게 할 때 보여 줘야 무엇을 줄이고 바꿀지 안다. */
	let previousReply: string | null = null;

	for (let attempt = 0; attempt < MAX_ATTEMPT; attempt++) {
		const contents: string[] = [createProfilePrompt(character, true), `<character-appearance>\n${appearance}\n</character-appearance>`];

		if (previousQuestions.length > 0) {
			contents.push(`<previous-questions>\n${previousQuestionText}\n</previous-questions>`);
		}

		contents.push(`<question>${removeTags(getFirstQuestion(question))}</question>`);

		if (previousReply !== null) {
			const pushContent: string = isNameIncluded
				? `앞서 만든 답변 "${previousReply}"에는 캐릭터 이름과 같은 글자가 들어 있습니다. 그 글자를 쓰지 말고 다른 말로 바꿔 답하세요.`
				: `앞서 만든 답변 "${previousReply}"은 ${previousReply.length}자라서 쓸 수 없습니다. 가장 중요한 한 가지만 남겨 ${REPLY_MAX_LENGTH}자 이내로 줄이세요.`;

			contents.push(pushContent);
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

		if (blockReason || (finishReason && BLOCKED_FINISH_REASONS.includes(finishReason))) {
			console.warn("[createReply] 안전 필터 차단", blockReason ?? finishReason);

			return null;
		}

		const replies: string[] = parseReplies(aiResponse.text ?? "");
		const safeReplies: string[] = replies.filter((reply) => !hasCharacterName(reply, charName));

		/* AI는 글자 수를 자주 넘긴다. 보통 답변이 길면 짧은 답변을 쓴다. */
		const reply: string | undefined = safeReplies.find((safeReply) => safeReply.length <= REPLY_MAX_LENGTH);

		if (reply) {
			return reply;
		} else if (replies.length > 0) {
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

	return yesOrNo ? `${yesOrNo}.` : null;
}
