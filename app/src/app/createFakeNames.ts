import {type FinishReason, GoogleGenAI, type Schema, Type} from "@google/genai";
import z from "zod";
import {BLOCKED_FINISH_REASONS} from "./imageScanning";
import {AI_RESPONSE_TIMEOUT, FAKE_NAME_PROMPT, GOOGLE_AI_MODEL, SAFETY_SETTINGS} from "./prompt";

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
	httpOptions: {
		timeout: AI_RESPONSE_TIMEOUT,
	},
});

interface NameScript {
	label: string;
	pattern: RegExp;
}

/* \p{Script=값}은 유니코드에서 그 문자로 분류된 글자 하나를 찾는다(u 플래그 필수).
   언어가 아니라 문자가 기준이라, 한글로 적은 "올리버"는 영어 이름이어도 Hangul이다. */
const NAME_SCRIPTS: readonly NameScript[] = [
	{label: "한글", pattern: /\p{Script=Hangul}/u},
	/* 영어뿐 아니라 프랑스어, 독일어, 스페인어처럼 é, ü, ñ이 들어간 이름도 로마자다. */
	{label: "로마자", pattern: /\p{Script=Latin}/u},
	{label: "키릴 문자", pattern: /\p{Script=Cyrillic}/u},
	{label: "그리스 문자", pattern: /\p{Script=Greek}/u},
	{label: "일본 문자(한자, 가나)", pattern: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u},
];

/* 이름에 한 글자라도 쓰인 문자의 라벨을 모두 돌려준다. "루나 Luna"면 ["한글", "로마자"]다.
   후보 중 정답만 문자가 다르면 바로 드러나므로 가짜 이름도 여기에 맞춘다. */
function getScriptLabels(name: string): string[] {
	return NAME_SCRIPTS.filter(({pattern}) => pattern.test(name)).map(({label}) => label);
}

/* 띄어쓰기나 대소문자만 다른 이름은 같은 이름으로 본다.
   "하"는 한 글자(하)로도, 자모를 이은 두 글자(ᄒ+ᅡ)로도 저장될 수 있고 둘은 ===로 비교하면 다르다.
   normalize("NFC")는 이런 글자를 합쳐진 형태로 통일한다. */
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

	return uniqueNames.size === fakeNames.length + 1 ? fakeNames : null;
}

/* 가짜 이름 3개에 쓰인 문자의 종류가 모두 정답과 똑같은지 확인한다.
   정답이 "루나 Luna"면 한글만 쓴 "하루카"도 정답을 눈에 띄게 하므로 통과시키지 않는다.
   라벨은 항상 NAME_SCRIPTS 순서로 나오므로 이어 붙인 문자열끼리 비교하면 된다.
   숫자나 기호로만 된 정답은 맞출 문자가 없으므로 검사하지 않는다. */
function isSameScript(fakeNames: string[], answerName: string): boolean {
	const answerScripts: string = getScriptLabels(answerName).join();

	return answerScripts === "" || fakeNames.every((name) => getScriptLabels(name).join() === answerScripts);
}

/* 정답과 함께 보여 줄 가짜 이름 3개를 만든다.
   정답 이름이 안전 필터에 막히면 null을 돌려주고, AI 서버 오류는 그대로 던진다. */
export async function createFakeNames(answerName: string): Promise<string[] | null> {
	const nameScript: string = getScriptLabels(answerName).join(", ") || "정답과 비슷한 문자";

	/* 문자만 정답과 다른 이름. 끝까지 맞는 이름을 받지 못하면 게임을 막는 대신 이 이름을 쓴다. */
	let fallbackNames: string[] | null = null;

	for (let attempt = 0; attempt < MAX_ATTEMPT; attempt++) {
		const aiResponse = await ai.models.generateContent({
			model: GOOGLE_AI_MODEL.fakeName,
			/* 태그는 AI가 값을 구분하고, 이름에 섞인 명령을 지시로 읽지 않게 하려고 붙인 이름표다. */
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
			if (isSameScript(fakeNames, answerName)) {
				return fakeNames;
			}

			fallbackNames = fakeNames;
		}

		console.warn("[createFakeNames] 쓸 수 없는 답변", attempt + 1);
	}

	if (fallbackNames !== null) {
		return fallbackNames;
	}

	throw new Error(`쓸 수 있는 가짜 이름을 ${MAX_ATTEMPT}번 안에 만들지 못함.`);
}
