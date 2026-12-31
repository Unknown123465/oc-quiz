"use client";

import {useId, useTransition} from "react";
import {unstable_rethrow} from "next/navigation";
import {useForm, useWatch} from "react-hook-form";
import styles from "./QuizForm.module.css";
import {answerSubmit} from "@/actions/answer/answerSubmit";
import {ANSWER_MAX_LENGTH, blankRegex, answerForm} from "@/app/validator";
import {ActionButton, SubmitButton} from "@/components/ui/button";
import {TextInput} from "@/components/ui/input";
import type {QuizMode} from "@/constants";

interface AnswerFormValues {
	answer: string;
}

interface AnswerFormProps {
	mode: QuizMode;
	id: string;
	onBack: () => void;
}

/* 서버 액션의 응답을 받지 못했을 때(인터넷 끊김, 서버 중단 등) 보여 준다. */
export const REQUEST_FAILURE_MESSAGE = "정답을 보내지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요." as const;

export default function AnswerForm({mode, id, onBack}: AnswerFormProps) {
	const errorId: string = useId();
	const countId: string = useId();

	const {
		control,
		formState: {isSubmitting, errors},
		handleSubmit,
		setError,
		clearErrors,
	} = useForm<AnswerFormValues>({
		mode: "onChange",
		defaultValues: {answer: ""},
	});

	const [isPending, startTransition] = useTransition();

	const answer: string = useWatch({control, name: "answer"});

	/* 검사할 때와 같게 앞뒤 공백을 빼고 센다. */
	const answerLength: number = answer.replaceAll(blankRegex, "").length;

	/* 입력하는 동안에는 글자 수가 넘었는지만 알린다. 비어 있는지는 보낼 때 확인한다. */
	const checkLength = (value: string): string | true => {
		const check = answerForm.safeParse(value);

		return check.success || value.replaceAll(blankRegex, "") === "" ? true : check.error.issues[0].message;
	};

	const onSubmit = async ({answer}: AnswerFormValues) => {
		startTransition(async () => {
			try {
				const check = answerForm.safeParse(answer);

				if (!check.success) {
					throw new Error(check.error.issues[0].message, {cause: true});
				}

				clearErrors("answer");

				/* 정답을 확인하면 서버 액션이 결과 페이지로 이동시키므로, 결과가 돌아오는 것은 실패했을 때뿐이다. */
				const result = await answerSubmit(mode, id, check.data);

				if (!result.success) {
					throw new Error(result.message, {cause: true});
				}
			} catch (err) {
				unstable_rethrow(err);

				setError("answer", {
					message: err instanceof Error && err.cause ? err.message : REQUEST_FAILURE_MESSAGE,
				});
			}
		});
	};

	return (
		<form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
			<TextInput
				name="answer"
				control={control}
				label="캐릭터 이름"
				ariaLabelOnly
				placeholder="캐릭터 이름을 입력해 주세요"
				autoComplete="off"
				height={56}
				rules={{validate: checkLength}}
				spellCheck={false}
				describedBy={errors.answer ? `${errorId} ${countId}` : countId}
			/>

			<div className={styles.message}>
				<p id={errorId} className={styles.error_message} role="alert">
					{errors.answer?.message}
				</p>

				<p id={countId} className={`${styles.count} ${answerLength > ANSWER_MAX_LENGTH ? styles.over : ""}`}>
					{answerLength} / {ANSWER_MAX_LENGTH}자
				</p>
			</div>

			<div className={styles.buttons}>
				<SubmitButton className={styles.button} disabled={isSubmitting || isPending}>
					{isSubmitting || isPending ? "확인하고 있어요" : "확인"}
				</SubmitButton>

				<ActionButton className={styles.button} disabled={isSubmitting || isPending} onClick={onBack}>
					돌아가기
				</ActionButton>
			</div>
		</form>
	);
}
