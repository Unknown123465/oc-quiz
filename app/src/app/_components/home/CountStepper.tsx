import {type KeyboardEvent, useId, type ChangeEvent} from "react";
import {useController, type Control} from "react-hook-form";
import styles from "./CountStepper.module.css";
import type {QuizSettingValues} from "./QuizSettingProvider";
import {ActionButton} from "@/components/ui/button";

interface CountStepperProps {
	name: keyof QuizSettingValues;
	control: Control<QuizSettingValues>;
	label: string;
	description: string;
	min: number;
	max: number;
	/** 숫자를 지운 채로 입력칸을 벗어나면 넣을 값 */
	initial: number;
}

export default function CountStepper({name, control, label, description, min, max, initial}: CountStepperProps) {
	const {field} = useController({name, control});

	const inputId: string = useId();
	const descriptionId: string = useId();

	const count: number = field.value ?? initial;

	/* 범위를 벗어난 값은 가장 가까운 최솟값이나 최댓값으로 맞춘다. */
	const changeCount = (value: number) => {
		let result: number = Math.trunc(value);
		result = Math.max(result, min);
		result = Math.min(result, max);

		field.onChange(result);
	};

	/* 25를 입력하려면 2를 먼저 거치므로, 입력하는 동안에는 범위를 맞추지 않는다. */
	const inputChange = (e: ChangeEvent<HTMLInputElement>) => {
		const digits: string = e.target.value.replaceAll(/\D/g, "");

		field.onChange(digits === "" ? null : parseInt(digits, 10));
	};

	const inputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		const {key} = e;

		if (key === "ArrowUp") {
			changeCount(count + 1);
		} else if (key === "ArrowDown") {
			changeCount(count - 1);
		}
	};

	const inputBlur = () => {
		changeCount(count);
		field.onBlur();
	};

	return (
		<div className={styles.stepper} role="group" aria-label={label}>
			<label htmlFor={inputId} className={styles.label}>
				{label}
			</label>

			<div className={styles.control}>
				<ActionButton className={styles.arrow} disabled={count <= min} onClick={() => changeCount(count - 1)}>
					<i className="bi bi-chevron-left" aria-hidden="true"></i>

					<span className={styles.hidden_text}>{label} 줄이기</span>
				</ActionButton>

				<input
					{...field}
					id={inputId}
					type="text"
					className={styles.value}
					value={field.value ?? ""}
					inputMode="numeric"
					autoComplete="off"
					maxLength={max.toString().length}
					aria-describedby={descriptionId}
					onChange={inputChange}
					onKeyDown={inputKeyDown}
					onBlur={inputBlur}
				/>

				<ActionButton className={styles.arrow} disabled={count >= max} onClick={() => changeCount(count + 1)}>
					<i className="bi bi-chevron-right" aria-hidden="true"></i>

					<span className={styles.hidden_text}>{label} 늘리기</span>
				</ActionButton>

				{/* 화살표를 눌러 바뀐 숫자를 화면 낭독기가 읽게 한다. */}
				<span className={styles.hidden_text} aria-live="polite">
					{field.value}
				</span>
			</div>

			<p id={descriptionId} className={styles.description}>
				{description}
			</p>
		</div>
	);
}
