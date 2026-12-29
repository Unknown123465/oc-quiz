"use client";

import {useId} from "react";
import {unstable_rethrow} from "next/navigation";
import {useForm} from "react-hook-form";
import styles from "./QuizForm.module.css";
import {questionSubmit} from "@/actions/question/questionSubmit";
import {QUESTION_MAX_LENGTH, questionForm} from "@/app/validator";
import {ActionButton, SubmitButton} from "@/components/ui/button";
import {Textarea} from "@/components/ui/textarea";
import type {QuizMode} from "@/constants";

interface QuestionFormValues {
	question: string;
}

interface QuestionFormProps {
	mode: QuizMode;
	id: string;
	canQuestion: boolean;
	onAnswerClick: () => void;
}

/* 서버 액션의 응답을 받지 못했을 때(인터넷 끊김, 서버 중단 등) 보여 준다. */
const REQUEST_FAILURE_MESSAGE = "질문을 보내지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요." as const;

export default function QuestionForm({mode, id, canQuestion, onAnswerClick}: QuestionFormProps) {
	const errorId: string = useId();
	const {
		control,
		formState: {isSubmitting, errors},
		handleSubmit,
		reset,
		setError,
	} = useForm<QuestionFormValues>({
		defaultValues: {
			question: "",
		},
	});

	const onSubmit = async ({question}: QuestionFormValues) => {
		try {
			const check = questionForm.safeParse(question);

			if (!check.success) {
				throw new Error(check.error.issues[0].message, {cause: true});
			}

			const result = await questionSubmit(mode, id, check.data);

			if (!result.success) {
				throw new Error(result.message, {cause: true});
			}

			reset();
		} catch (err) {
			unstable_rethrow(err);

			setError("question", {
				message: err instanceof Error && err.cause ? err.message : REQUEST_FAILURE_MESSAGE,
			});
		}
	};

	return (
		<form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
			<Textarea
				name="question"
				control={control}
				label="질문"
				ariaLabelOnly
				placeholder={canQuestion ? "질문을 입력해 주세요" : "질문을 모두 썼어요"}
				height={180}
				maxLength={QUESTION_MAX_LENGTH}
				readOnly={isSubmitting || !canQuestion}
				describedBy={errors.question && errorId}
			/>

			<p id={errorId} className={styles.error_message} role="alert">
				{errors.question?.message}
			</p>

			<div className={styles.buttons}>
				<SubmitButton className={styles.button} disabled={isSubmitting || !canQuestion}>
					{isSubmitting ? "답변을 기다리고 있어요" : "질문하기"}
				</SubmitButton>

				<ActionButton className={styles.button} disabled={isSubmitting} onClick={onAnswerClick}>
					정답 외치기
				</ActionButton>
			</div>
		</form>
	);
}
