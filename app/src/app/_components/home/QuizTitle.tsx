"use client";

import {seosusa} from "es-hangul";
import {useFormContext, useWatch} from "react-hook-form";
import styles from "./QuizTitle.module.css";
import type {QuizSettingValues} from "./QuizSettingProvider";
import {QUIZ_SETTING_RANGE} from "@/app/validator";

/* 제목의 "스무"가 뜻하는 횟수 */
const TITLE_COUNT = 20 as const;

/* 질문 횟수가 20이면 null을 돌려준다.
   아직 불러오지 못했거나 입력 중이라 범위를 벗어난 값일 때도 원래 제목을 보여 준다. */
export function getCountText(questionLimit: number | null): string | null {
	const {min, max} = QUIZ_SETTING_RANGE.questionLimit;

	if (questionLimit === null || questionLimit === TITLE_COUNT || questionLimit < min || questionLimit > max) {
		return null;
	}

	/* "스물한째"에서 마지막 글자 "째"를 뺀다. */
	return seosusa(questionLimit).slice(0, -1);
}

/* 이스터에그: 질문 횟수를 바꾸면 "스무"에 취소선을 긋고 바뀐 횟수를 위에 적는다. */
export default function QuizTitle() {
	const {control} = useFormContext<QuizSettingValues>();

	const questionLimit = useWatch({control, name: "questionLimit"});

	const countText: string | null = getCountText(questionLimit);

	return (
		<h1 className={styles.title} aria-label={countText ? `OC ${countText}고개` : undefined}>
			{countText ? <span className={styles.count}>{countText}</span> : null}
			OC <span className={`${styles.original} ${countText ? styles.canceled : ""}`}>스무</span>고개
		</h1>
	);
}
