import z from "zod";

export const characterCodeForm = z.uuid().lowercase();

export const INVALID_CHARACTER_CODE_MESSAGE = "유효한 캐릭터 코드가 아니에요. 코드를 맞게 입력했는지 확인해 주세요." as const;

/* 게임 설정의 범위와 기본값. 화면과 서버 검증에서 같이 쓴다. */
export const QUIZ_SETTING_RANGE = {
	questionLimit: {min: 10, max: 30, initial: 20},
	answerLimit: {min: 1, max: 10, initial: 1},
} as const;

export const quizSettingForm = z.object({
	questionLimit: z.int().min(QUIZ_SETTING_RANGE.questionLimit.min).max(QUIZ_SETTING_RANGE.questionLimit.max),
	answerLimit: z.int().min(QUIZ_SETTING_RANGE.answerLimit.min).max(QUIZ_SETTING_RANGE.answerLimit.max),
});

export const CHARACTER_NOT_FOUND = "해당되는 캐릭터가 없어요. 코드에 오타가 있는지 확인해 주세요.";
