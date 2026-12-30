"use client";

import {useState, useTransition} from "react";
import {unstable_rethrow} from "next/navigation";
import {josa} from "es-hangul";
import {REQUEST_FAILURE_MESSAGE} from "./AnswerForm";
import styles from "./CandidateList.module.css";
import {answerSubmit} from "@/actions/answer/answerSubmit";
import {ActionButton} from "@/components/ui/button";
import type {QuizMode} from "@/constants";
import useConfirm from "@/hooks/useConfirm";

interface CandidateListProps {
	mode: QuizMode;
	id: string;
	candidates: readonly string[];
	onBack: () => void;
}

export default function CandidateList({mode, id, candidates, onBack}: CandidateListProps) {
	const {start, component} = useConfirm({confirmLabel: "정답 외치기"});

	const [selectedName, setSelectedName] = useState<string>("");
	const [errorMessage, setErrorMessage] = useState<string>("");
	const [isPending, startTransition] = useTransition();

	const submitName = async (name: string) => {
		setErrorMessage("");

		const isConfirmed: boolean = await start("정답 확인", `${josa(name, "이/가")} 맞나요? 기회는 한 번뿐이에요.`);

		if (!isConfirmed) {
			return;
		}

		setSelectedName(name);

		startTransition(async () => {
			try {
				/* 정답을 확인하면 서버 액션이 결과 페이지로 이동시키므로, 결과가 돌아오는 것은 실패했을 때뿐이다. */
				const result = await answerSubmit(mode, id, name);

				setErrorMessage(result.message);
			} catch (err) {
				unstable_rethrow(err);

				setErrorMessage(REQUEST_FAILURE_MESSAGE);
			}
		});
	};

	return (
		<div className={styles.candidates}>
			<ul aria-label="캐릭터 이름 후보">
				{candidates.map((name) => (
					<li key={name}>
						<ActionButton className={styles.candidate} ariaHasPopup="dialog" disabled={isPending} onClick={() => submitName(name)}>
							{isPending && name === selectedName ? "확인하고 있어요" : name}
						</ActionButton>
					</li>
				))}
			</ul>

			<p className={styles.error_message} role="alert">
				{errorMessage}
			</p>

			<ActionButton className={styles.back_button} disabled={isPending} onClick={onBack}>
				돌아가기
			</ActionButton>

			{component}
		</div>
	);
}
