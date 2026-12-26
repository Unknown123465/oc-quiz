"use client";

import {type ReactNode, useLayoutEffect} from "react";
import {FormProvider, useForm} from "react-hook-form";
import {QUIZ_SETTING_RANGE, quizSettingForm} from "@/app/validator";

/* 숫자를 지우고 다시 입력하는 동안에는 값이 비어 있으므로 null도 받는다. */
export interface QuizSettingValues {
	questionLimit: number | null;
	answerLimit: number | null;
}

const STORAGE_KEY = "quiz-setting" as const;

export const DEFAULT_SETTING: QuizSettingValues = {
	questionLimit: QUIZ_SETTING_RANGE.questionLimit.initial,
	answerLimit: QUIZ_SETTING_RANGE.answerLimit.initial,
};

/* 저장된 값이 없거나 범위를 벗어나면 기본값을 돌려준다.
   브라우저가 저장소를 막아 두면 localStorage를 읽기만 해도 오류가 난다. */
function loadSetting(): QuizSettingValues {
	try {
		const originSetting = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");

		const check = quizSettingForm.safeParse(originSetting);

		if (check.success) {
			return check.data;
		} else {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SETTING));

			return DEFAULT_SETTING;
		}
	} catch {
		return DEFAULT_SETTING;
	}
}

/* 입력 중이라 비어 있거나 범위를 벗어난 값은 저장하지 않는다. */
function saveSetting(value: QuizSettingValues) {
	const check = quizSettingForm.safeParse(value);

	if (!check.success) {
		return;
	}

	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(check.data));
	} catch {
		/* 저장하지 못해도 지금 화면의 설정은 그대로 쓸 수 있다. */
	}
}

interface QuizSettingProviderProps {
	children: ReactNode;
}

/* 설정값은 제목, 설정 폼처럼 떨어져 있는 컴포넌트가 함께 쓰므로 바깥에서 폼을 만들어 나눠 준다. */
export default function QuizSettingProvider({children}: QuizSettingProviderProps) {
	const form = useForm<QuizSettingValues>({
		defaultValues: {
			questionLimit: null,
			answerLimit: null,
		},
	});

	const {reset, subscribe} = form;

	/* 서버에서는 localStorage를 읽을 수 없어 화면이 뜬 뒤에 저장된 값을 넣는다. */
	useLayoutEffect(() => {
		reset(loadSetting());

		return subscribe({
			formState: {values: true},
			callback: ({values}) => saveSetting(values),
		});
	}, [reset, subscribe]);

	return <FormProvider {...form}>{children}</FormProvider>;
}
