"use client";

import {useForm} from "react-hook-form";
import styles from "./QuizForm.module.css";
import {ActionButton, SubmitButton} from "@/components/ui/button";
import {Textarea} from "@/components/ui/textarea";

interface QuestionFormValues {
	question: string;
}

interface QuestionFormProps {
	onAnswerClick: () => void;
}

export default function QuestionForm({onAnswerClick}: QuestionFormProps) {
	const {control, handleSubmit} = useForm<QuestionFormValues>({
		defaultValues: {question: ""},
	});

	/* 질문 전송은 아직 만들지 않았다. */
	const onSubmit = () => {};

	return (
		<form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
			<Textarea name="question" control={control} label="질문" ariaLabelOnly placeholder="질문을 입력해 주세요" height={180} />

			<div className={styles.buttons}>
				<SubmitButton className={styles.button}>질문하기</SubmitButton>

				<ActionButton className={styles.button} onClick={onAnswerClick}>
					정답 외치기
				</ActionButton>
			</div>
		</form>
	);
}
