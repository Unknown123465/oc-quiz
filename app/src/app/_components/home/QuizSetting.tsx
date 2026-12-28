"use client";

import {useFormContext} from "react-hook-form";
import styles from "./QuizSetting.module.css";
import CountStepper from "./CountStepper";
import {DEFAULT_SETTING, type QuizSettingValues} from "./QuizSettingProvider";
import {ActionButton} from "@/components/ui/button";
import {QUIZ_SETTING_RANGE} from "@/app/validator";

export default function QuizSetting() {
	const {control, reset} = useFormContext<QuizSettingValues>();

	return (
		<section className={styles.setting} aria-labelledby="quiz-setting-title">
			<div className={styles.title}>
				<h2 id="quiz-setting-title">설정</h2>

				<ActionButton className={styles.reset_button} onClick={() => reset(DEFAULT_SETTING)}>
					초기화
				</ActionButton>
			</div>

			<ul>
				<li>
					<CountStepper name="questionLimit" control={control} label="질문 횟수" description="10번부터 30번까지 정할 수 있어요." {...QUIZ_SETTING_RANGE.questionLimit} />
				</li>

				<li>
					<CountStepper
						name="answerLimit"
						control={control}
						label="정답을 맞힐 수 있는 횟수"
						description="1번부터 10번까지 정할 수 있어요. 랜덤 캐릭터는 1번으로 고정돼요."
						{...QUIZ_SETTING_RANGE.answerLimit}
					/>
				</li>
			</ul>
		</section>
	);
}
