"use client";

import {useEffect, useId, useRef, type KeyboardEvent} from "react";
import {unstable_rethrow} from "next/navigation";
import {useForm, useWatch} from "react-hook-form";
import styles from "./QuizForm.module.css";
import {questionSubmit} from "@/actions/question/questionSubmit";
import {QUESTION_MAX_LENGTH, blankRegex, questionForm} from "@/app/validator";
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
	const countId: string = useId();

	const {
		control,
		formState: {isSubmitting, errors},
		handleSubmit,
		reset,
		setError,
		clearErrors,
	} = useForm<QuestionFormValues>({
		mode: "onChange",
		defaultValues: {
			question: "",
		},
	});

	const question: string = useWatch({control, name: "question"});

	const textareaRef = useRef<HTMLTextAreaElement>(null);
	/* 검사할 때와 같게 앞뒤 공백을 빼고 센다. */
	const questionLength: number = question.replaceAll(blankRegex, "").length;

	useEffect(() => {
		const tag = textareaRef.current;

		if (tag !== null) {
			tag.style.height = "auto";

			const {clientHeight, offsetHeight, scrollHeight} = tag;
			const height: number = scrollHeight + offsetHeight - clientHeight;

			tag.style.height = `${height}px`;
		}
	}, [question]);

	/* 입력하는 동안에는 글자 수가 넘었는지만 알린다. 비어 있는지는 보낼 때 확인한다. */
	const checkLength = (value: string): string | true => {
		const check = questionForm.safeParse(value);

		return check.success || value.replaceAll(blankRegex, "") === "" ? true : check.error.issues[0].message;
	};

	const onSubmit = async ({question}: QuestionFormValues) => {
		try {
			const check = questionForm.safeParse(question);

			if (!check.success) {
				throw new Error(check.error.issues[0].message, {cause: true});
			}

			clearErrors("question");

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

	/* 엔터는 질문을 보내고, Shift + 엔터는 줄을 바꾼다.
	   한글을 조합하는 중에 누른 엔터는 글자를 완성하는 것이므로 보내지 않는다. */
	const submitWithEnter = (e: KeyboardEvent<HTMLTextAreaElement>) => {
		const {key, shiftKey, nativeEvent, currentTarget} = e;

		if (key !== "Enter" || shiftKey || nativeEvent.isComposing || window.matchMedia("(pointer: coarse)").matches) {
			return;
		}

		e.preventDefault();

		if (!isSubmitting && canQuestion) {
			currentTarget.form?.requestSubmit();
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
				style={{minHeight: "calc(2lh + 15px * 2)", maxHeight: "calc(7lh + 15px * 2)"}}
				rules={{validate: checkLength}}
				ref={textareaRef}
				onKeyDown={submitWithEnter}
				readOnly={isSubmitting || !canQuestion}
				describedBy={errors.question ? `${errorId} ${countId}` : countId}
			/>

			<div className={styles.message}>
				<p id={errorId} className={styles.error_message} role="alert">
					{errors.question?.message}
				</p>

				<p id={countId} className={`${styles.count} ${questionLength > QUESTION_MAX_LENGTH ? styles.over : ""}`}>
					{questionLength} / {QUESTION_MAX_LENGTH}자
				</p>
			</div>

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
