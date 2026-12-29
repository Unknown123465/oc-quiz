"use client";

import {useState, useTransition} from "react";
import {unstable_rethrow} from "next/navigation";
import styles from "./TryAnotherButton.module.css";
import {startRandomSubmit} from "@/actions/start/startRandomSubmit";
import {QUIZ_SETTING_RANGE} from "@/app/validator";
import {ActionButton, LinkButton} from "@/components/ui/button";
import type {QuizMode} from "@/constants";

interface TryAnotherButtonProps {
	mode: QuizMode;
	id: string;
	/** 방금 한 게임의 질문 횟수. 새 게임도 같은 횟수로 시작한다. */
	questionLimit: number;
	className?: string;
}

/* 서버 액션의 응답을 받지 못했을 때(인터넷 끊김, 서버 중단 등) 보여 준다. */
const REQUEST_FAILURE_MESSAGE = "퀴즈를 시작하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요." as const;

/* 랜덤은 바로 새 게임을 시작하고, 캐릭터 코드는 다른 코드를 입력할 수 있는 메인 페이지로 이동한다. */
export default function TryAnotherButton({mode, id, questionLimit, className}: TryAnotherButtonProps) {
	const [errorMessage, setErrorMessage] = useState<string>("");
	const [isPending, startTransition] = useTransition();

	if (mode === "code") {
		return (
			<LinkButton href="/" styleType="simple" className={className}>
				다른 캐릭터로 시도
			</LinkButton>
		);
	}

	const startRandom = () => {
		setErrorMessage("");

		startTransition(async () => {
			try {
				/* 랜덤의 정답 횟수는 서버에서 1번으로 고정하므로 기본값을 보낸다. */
				const result = await startRandomSubmit({questionLimit, answerLimit: QUIZ_SETTING_RANGE.answerLimit.initial}, id);

				setErrorMessage(result.message);
			} catch (err) {
				unstable_rethrow(err);

				setErrorMessage(REQUEST_FAILURE_MESSAGE);
			}
		});
	};

	return (
		<div className={styles.try_another}>
			<ActionButton className={className} disabled={isPending} onClick={startRandom}>
				{isPending ? "캐릭터를 고르고 있어요" : "다른 캐릭터로 시도"}
			</ActionButton>

			<p className={styles.error_message} role="alert">
				{errorMessage}
			</p>
		</div>
	);
}
