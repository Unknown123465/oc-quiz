import z from "zod";

export const characterCodeForm = z.uuid().lowercase();

export const INVALID_CHARACTER_CODE_MESSAGE = "유효한 캐릭터 코드가 아니에요. 코드를 맞게 입력했는지 확인해 주세요." as const;

/* 게임 설정의 범위와 기본값. 화면과 서버 검증에서 같이 쓴다. */
export const QUIZ_SETTING_RANGE = {
	questionLimit: {
		min: 10,
		max: 30,
		initial: 20,
	},
	answerLimit: {
		min: 1,
		max: 10,
		initial: 1,
	},
} as const;

const QUIZ_SETTING_INVALID_MESSAGE = {
	questionLimit: `질문 횟수는 ${QUIZ_SETTING_RANGE.questionLimit.min}~${QUIZ_SETTING_RANGE.questionLimit.max}번 사이로 입력해 주세요.`,
	answerLimit: `정답을 맞힐 수 있는 횟수는 ${QUIZ_SETTING_RANGE.answerLimit.min}~${QUIZ_SETTING_RANGE.answerLimit.max}번 사이로 입력해 주세요.`,
	type: "요청이 잘못되었어요. 다시 시도해 주세요.",
};

export const quizSettingForm = z.object({
	questionLimit: z
		.int(QUIZ_SETTING_INVALID_MESSAGE.type)
		.min(QUIZ_SETTING_RANGE.questionLimit.min, QUIZ_SETTING_INVALID_MESSAGE.questionLimit)
		.max(QUIZ_SETTING_RANGE.questionLimit.max, QUIZ_SETTING_INVALID_MESSAGE.questionLimit),
	answerLimit: z
		.int(QUIZ_SETTING_INVALID_MESSAGE.type)
		.min(QUIZ_SETTING_RANGE.answerLimit.min, QUIZ_SETTING_INVALID_MESSAGE.answerLimit)
		.max(QUIZ_SETTING_RANGE.answerLimit.max, QUIZ_SETTING_INVALID_MESSAGE.answerLimit),
});

export const CHARACTER_NOT_FOUND = "해당되는 캐릭터가 없어요. 코드에 오타가 있는지 확인해 주세요.";

export const quizModeForm = z.enum(["random", "code"]);

export const QUESTION_MAX_LENGTH = 100 as const;
export const REPLY_MAX_LENGTH = 30 as const;
export const ANSWER_MAX_LENGTH = 20 as const;

const ALL_CHAR_MAX_LENGTH = 1000 as const;

export const blankRegex: RegExp = /^[\u200b-\u200d\u2060\u115f-\u1160\u3164\uffa0\ufe0f\s]+|[\u200b-\u200d\u2060\u115f-\u1160\u3164\uffa0\s]+$/g;

export const onlyBlankRegex: RegExp = /[\u200b-\u200d\u2060\u115f-\u1160\u3164\uffa0\ufe0f\s]/g;

export const questionForm = z
	.string("질문을 입력해 주세요.")
	.max(ALL_CHAR_MAX_LENGTH, `질문은 ${QUESTION_MAX_LENGTH}자까지 입력할 수 있어요.`)
	.transform((value) => value.replaceAll(blankRegex, ""))
	.pipe(z.string("질문을 입력해 주세요.").min(1, "질문을 입력해 주세요.").max(QUESTION_MAX_LENGTH, `질문은 ${QUESTION_MAX_LENGTH}자까지 입력할 수 있어요.`));

export const answerForm = z
	.string("캐릭터 이름을 입력해 주세요.")
	.max(ALL_CHAR_MAX_LENGTH, `캐릭터 이름은 ${ANSWER_MAX_LENGTH}자까지 입력할 수 있어요.`)
	.transform((value) => value.replaceAll(blankRegex, ""))
	.pipe(z.string("캐릭터 이름을 입력해 주세요.").min(1, "캐릭터 이름을 입력해 주세요.").max(ANSWER_MAX_LENGTH, `캐릭터 이름은 ${ANSWER_MAX_LENGTH}자까지 입력할 수 있어요.`));
