"use client";

import {useId} from "react";
import {useForm, useFormContext} from "react-hook-form";
import styles from "./CodeForm.module.css";
import {SubmitButton} from "@/components/ui/button";
import {TextInput} from "@/components/ui/input";
import {startCodeSubmit} from "@/app/startCodeSubmit";
import {unstable_rethrow} from "next/navigation";
import {QuizSettingValues} from "./QuizSettingProvider";
import {quizSettingForm} from "@/app/validator";

interface CodeFormValues {
	characterCode: string;
}

/* 서버 액션의 응답을 받지 못했을 때(인터넷 끊김, 서버 중단 등) 보여 준다. */
const REQUEST_FAILURE_MESSAGE = "코드를 확인하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요." as const;

export default function CodeForm() {
	const errorId: string = useId();
	const {
		control,
		formState: {isSubmitting, errors},
		handleSubmit,
		setError,
	} = useForm<CodeFormValues>({
		defaultValues: {characterCode: ""},
	});
	const settingForm = useFormContext<QuizSettingValues>();

	const codeSubmit = async (data: CodeFormValues) => {
		try {
			const questionLimit = settingForm.getValues("questionLimit");
			const answerLimit = settingForm.getValues("answerLimit");

			const setting = {questionLimit, answerLimit};

			const check = quizSettingForm.safeParse(setting);

			if (!check.success) {
				throw new Error(check.error.issues[0].message, {cause: true});
			}

			const result = await startCodeSubmit(data.characterCode, check.data);

			if (!result.success) {
				throw new Error(result.message, {cause: true});
			}
		} catch (err) {
			unstable_rethrow(err);

			setError("characterCode", {
				message: err instanceof Error && err.cause ? err.message : REQUEST_FAILURE_MESSAGE,
			});
		}
	};

	return (
		<form className={styles.form} onSubmit={handleSubmit(codeSubmit)} noValidate>
			<TextInput
				name="characterCode"
				control={control}
				label="또는 캐릭터 코드 입력"
				placeholder="캐릭터 코드를 입력해 주세요"
				autoComplete="off"
				maxLength={36}
				spellCheck={false}
				describedBy={errors.characterCode && errorId}
				style={{flex: 1, minWidth: 0}}
			/>

			<SubmitButton styleType="simple" className={styles.submit_button} disabled={isSubmitting}>
				시작
			</SubmitButton>

			<p id={errorId} className={styles.error_message} role="alert">
				{errors.characterCode?.message}
			</p>
		</form>
	);
}
