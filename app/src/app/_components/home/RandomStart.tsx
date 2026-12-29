"use client";

import {useEffect, useState, useTransition} from "react";
import {unstable_rethrow} from "next/navigation";
import {useFormContext} from "react-hook-form";
import styles from "./RandomStart.module.css";
import type {QuizSettingValues} from "./QuizSettingProvider";
import {startRandomSubmit} from "@/actions/start/startRandomSubmit";
import {ActionButton} from "@/components/ui/button";

/* 서버 액션의 응답을 받지 못했을 때(인터넷 끊김, 서버 중단 등) 보여 준다. */
const REQUEST_FAILURE_MESSAGE = "퀴즈를 시작하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요." as const;

export default function RandomStart() {
	const [comma, setComma] = useState<number>(0);
	const [isPending, startTransition] = useTransition();
	const [errorMessage, setErrorMessage] = useState<string>("");
	const {getValues} = useFormContext<QuizSettingValues>();

	useEffect(() => {
		if (isPending) {
			const loop: number = window.setInterval(() => {
				setComma((prev) => (prev < 3 ? prev + 1 : 0));
			}, 200);

			return () => {
				window.clearInterval(loop);
			};
		}
	}, [isPending]);

	const randomStart = () => {
		setErrorMessage("");

		startTransition(async () => {
			try {
				/* 시작할 수 있으면 서버 액션이 퀴즈 페이지로 이동시키므로, 결과가 돌아오는 것은 실패했을 때뿐이다. */
				const result = await startRandomSubmit(getValues());

				setErrorMessage(result.message);
			} catch (err) {
				unstable_rethrow(err);

				setErrorMessage(REQUEST_FAILURE_MESSAGE);
			}
		});
	};

	return (
		<div className={styles.random_start}>
			<ActionButton styleType="attention" className={styles.random_button} disabled={isPending} onClick={randomStart}>
				{isPending ? `캐릭터를 고르고 있어요${".".repeat(comma)}` : "랜덤 캐릭터로 시작!"}
			</ActionButton>

			<p className={styles.error_message} role="alert">
				{errorMessage}
			</p>
		</div>
	);
}
