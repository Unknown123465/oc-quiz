import {type FinishReason, GoogleGenAI, type Schema, Type} from "@google/genai";
import z from "zod";
import {BLOCKED_FINISH_REASONS} from "./imageScanning";
import {FAKE_NAME_PROMPT, GOOGLE_AI_MODEL, SAFETY_SETTINGS} from "./prompt";

const MAX_OUTPUT_TOKENS = 500 as const;

/* 정답과 같은 이름이 섞이는 등 쓸 수 없는 답변이 왔을 때 다시 만들어 보는 횟수 */
const MAX_ATTEMPT = 3 as const;

const fakeName = z.string().trim().min(1).max(20);

const fakeNamesForm = z.object({
	otherLanguage: fakeName,
	sameLanguage: fakeName,
	sameOrigin: fakeName,
});

/* AI가 fakeNamesForm과 같은 모양의 JSON으로 답하게 한다. */
const RESPONSE_SCHEMA: Schema = {
	type: Type.OBJECT,
	properties: {
		otherLanguage: {type: Type.STRING},
		sameLanguage: {type: Type.STRING},
		sameOrigin: {type: Type.STRING},
	},
	required: ["otherLanguage", "sameLanguage", "sameOrigin"],
};

const ai = new GoogleGenAI({
	apiKey: process.env.GOOGLE_AI_API_KEY,
});

interface NameScript {
	label: string;
	pattern: RegExp;
}

const NAME_SCRIPTS: readonly NameScript[] = [
	{label: "한글", pattern: /\p{Script=Hangul}/u},
	{label: "로마자", pattern: /\p{Script=Latin}/u},
	{label: "일본 문자(한자, 가나)", pattern: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u},
];

/* 이름에 쓰인 문자의 종류. 후보 중 정답만 문자가 다르면 바로 드러나므로 가짜 이름도 여기에 맞춘다. */
function getScriptLabels(name: string): string[] {
	return NAME_SCRIPTS.filter(({pattern}) => pattern.test(name)).map(({label}) => label);
}

/* 띄어쓰기나 대소문자만 다른 이름은 같은 이름으로 본다. */
function normalizeName(name: string): string {
	return name.normalize("NFC").replaceAll(/\s/g, "").toLowerCase();
}

function parseFakeNames(text: string, answerName: string): string[] | null {
	let json: unknown;

	try {
		json = JSON.parse(text);
	} catch {
		return null;
	}

	const check = fakeNamesForm.safeParse(json);

	if (!check.success) {
		return null;
	}

	const fakeNames: string[] = Object.values(check.data);
	const uniqueNames = new Set([answerName, ...fakeNames].map(normalizeName));


	if (uniqueNames.size !== fakeNames.length + 1) {
		return null;
	}

	/* 숫자나 기호로만 된 이름은 맞출 문자가 없으므로 검사하지 않는다. */
	const answerScripts: string[] = getScriptLabels(answerName);
	const isSameScript: boolean = answerScripts.length === 0 || fakeNames.every((name) => getScriptLabels(name).every((label) => answerScripts.includes(label)));

	return isSameScript ? fakeNames : null;
}

/* 정답과 함께 보여 줄 가짜 이름 3개를 만든다.
   정답 이름이 안전 필터에 막히면 null을 돌려주고, AI 서버 오류는 그대로 던진다. */
export async function createFakeNames(answerName: string): Promise<string[] | null> {
	const nameScript: string = getScriptLabels(answerName).join(", ") || "정답과 비슷한 문자";

	for (let attempt = 0; attempt < MAX_ATTEMPT; attempt += 1) {
		const aiResponse = await ai.models.generateContent({
			model: GOOGLE_AI_MODEL.fakeName,
			contents: `<answer-name>${answerName}</answer-name>\n<name-script>${nameScript}</name-script>`,
			config: {
				systemInstruction: FAKE_NAME_PROMPT,
				safetySettings: SAFETY_SETTINGS,
				maxOutputTokens: MAX_OUTPUT_TOKENS,
				responseMimeType: "application/json",
				responseSchema: RESPONSE_SCHEMA,
			},
		});

		const blockReason = aiResponse.promptFeedback?.blockReason;
		const finishReason: FinishReason | undefined = aiResponse.candidates?.[0]?.finishReason;

		if (blockReason !== undefined || (finishReason !== undefined && BLOCKED_FINISH_REASONS.includes(finishReason))) {
			console.warn("[createFakeNames] 안전 필터 차단", blockReason ?? finishReason);

			return null;
		}

		const fakeNames = parseFakeNames(aiResponse.text ?? "", answerName);

		if (fakeNames !== null) {
			return fakeNames;
		}

		console.warn("[createFakeNames] 쓸 수 없는 답변", attempt + 1);
	}

	throw new Error(`쓸 수 있는 가짜 이름을 ${MAX_ATTEMPT}번 안에 만들지 못함.`);
}
