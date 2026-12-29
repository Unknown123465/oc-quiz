"use client";

import {useState, useTransition} from "react";
import {unstable_rethrow} from "next/navigation";
import {josa} from "es-hangul";
import CharacterResult from "./CharacterResult";
import styles from "./FailureResult.module.css";
import TryAnotherButton from "./TryAnotherButton";
import ConfirmDialog from "@/app/_components/quiz/ConfirmDialog";
import type {CloseType} from "@/app/compareName";
import {type AnswerCharacter, showAnswerSubmit} from "@/actions/answer/showAnswerSubmit";
import {ActionButton, LinkButton} from "@/components/ui/button";
import {getQuizPath, type QuizMode} from "@/constants";

interface FailureResultProps {
	mode: QuizMode;
	id: string;
	questionLimit: number;
	/** 참여자가 외친 이름. 정답 이름을 넘기면 안 된다. */
	answer: string;
	/** 정답과 얼마나 비슷했는지. 비슷하지 않으면 null */
	closeType: CloseType | null;
	remainingAnswer: number;
	/** 정답 횟수를 다 썼지만 비슷하게 틀려서 한 번 더 맞힐 수 있는지 */
	hasExtraChance: boolean;
}

const CLOSE_MESSAGE = {
	jamo: "정말 아까워요! 딱 한 끗 차이예요.",
	choseong: "아까워요! 초성이 같아요.",
} as const;

/* 서버 액션의 응답을 받지 못했을 때(인터넷 끊김, 서버 중단 등) 보여 준다. */
const REQUEST_FAILURE_MESSAGE = "정답을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요." as const;

export default function FailureResult({mode, id, questionLimit, answer, closeType, remainingAnswer, hasExtraChance}: FailureResultProps) {
	const [character, setCharacter] = useState<AnswerCharacter | null>(null);
	const [isConfirmOpen, setIsConfirmOpen] = useState<boolean>(false);
	const [errorMessage, setErrorMessage] = useState<string>("");
	const [isPending, startTransition] = useTransition();

	const canRetry: boolean = remainingAnswer > 0 || hasExtraChance;

	const showAnswer = () => {
		setErrorMessage("");

		startTransition(async () => {
			try {
				const result = await showAnswerSubmit(mode, id);

				if (result.success) {
					setCharacter(result.result);
				} else {
					setErrorMessage(result.message);
				}
			} catch (err) {
				unstable_rethrow(err);

				setErrorMessage(REQUEST_FAILURE_MESSAGE);
			}
		});
	};

	if (character !== null) {
		return <CharacterResult mode={mode} id={id} questionLimit={questionLimit} isCorrect={false} {...character} />;
	}

	return (
		<main className={styles.main}>
			<h1>{closeType !== null ? CLOSE_MESSAGE[closeType] : `아쉽게도 ${josa(answer, "이/가")} 아니었어요...`}</h1>

			<p>{hasExtraChance ? "한 번 더 맞힐 수 있어요" : `남은 횟수 ${remainingAnswer}회`}</p>

			<div className={styles.buttons}>
				{canRetry ? (
					<LinkButton href={getQuizPath(mode, id)} className={`${styles.button} ${styles.retry}`}>
						재시도
					</LinkButton>
				) : null}

				{/* 기회가 남아 있을 때는 정답을 보면 게임이 끝난다고 먼저 알린다. */}
				<ActionButton className={styles.button} disabled={isPending} ariaHasPopup={canRetry ? "dialog" : undefined} onClick={canRetry ? () => setIsConfirmOpen(true) : showAnswer}>
					정답 보기
				</ActionButton>

				<TryAnotherButton mode={mode} id={id} questionLimit={questionLimit} className={styles.button} />
			</div>

			{!canRetry ? (
				<p className={styles.error_message} role="alert">
					{errorMessage}
				</p>
			) : null}

			<ConfirmDialog
				title="정답 보기"
				confirmText="정답 보기"
				open={isConfirmOpen}
				isPending={isPending}
				errorMessage={errorMessage}
				onConfirm={showAnswer}
				onClose={() => setIsConfirmOpen(false)}
			>
				정답을 보면 더 이상 맞힐 수 없어요. 정답을 볼까요?
			</ConfirmDialog>
		</main>
	);
}
