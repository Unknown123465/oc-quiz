"use client";

import {useForm} from "react-hook-form";
import styles from "./QuizForm.module.css";
import {ActionButton, SubmitButton} from "@/components/ui/button";
import {TextInput} from "@/components/ui/input";

interface AnswerFormValues {
	answer: string;
}

interface AnswerFormProps {
	onBack: () => void;
}

export default function AnswerForm({onBack}: AnswerFormProps) {
	const {control, handleSubmit} = useForm<AnswerFormValues>({
		defaultValues: {answer: ""},
	});

	/* 정답 확인은 아직 만들지 않았다. */
	const onSubmit = () => {};

	return (
		<form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
			<TextInput name="answer" control={control} label="캐릭터 이름" ariaLabelOnly placeholder="캐릭터 이름을 입력해 주세요" autoComplete="off" height={56} />

			<div className={styles.buttons}>
				<SubmitButton className={styles.button}>확인</SubmitButton>

				<ActionButton className={styles.button} onClick={onBack}>
					돌아가기
				</ActionButton>
			</div>
		</form>
	);
}
