"use client";

import {useState, useTransition} from "react";
import {unstable_rethrow} from "next/navigation";
import {josa} from "es-hangul";
import {REQUEST_FAILURE_MESSAGE} from "./AnswerForm";
import styles from "./CandidateList.module.css";
import ConfirmDialog from "./ConfirmDialog";
import {answerSubmit} from "@/actions/answer/answerSubmit";
import {ActionButton} from "@/components/ui/button";
import type {QuizMode} from "@/constants";

interface CandidateListProps {
	mode: QuizMode;
	id: string;
	candidates: readonly string[];
	onBack: () => void;
}

export default function CandidateList({mode, id, candidates, onBack}: CandidateListProps) {
	/* 안내창이 닫히는 동안에도 이름이 사라지지 않게 고른 이름과 열림 상태를 따로 둔다. */
	const [selectedName, setSelectedName] = useState<string>("");
	const [isOpen, setIsOpen] = useState<boolean>(false);
	const [errorMessage, setErrorMessage] = useState<string>("");
	const [isPending, startTransition] = useTransition();

	const selectName = (name: string) => {
		setSelectedName(name);
		setErrorMessage("");
		setIsOpen(true);
	};

	const submitName = async () => {
		setErrorMessage("");

		startTransition(async () => {
			try {
				/* 정답을 확인하면 서버 액션이 결과 페이지로 이동시키므로, 결과가 돌아오는 것은 실패했을 때뿐이다. */
				const result = await answerSubmit(mode, id, selectedName);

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
						<ActionButton className={styles.candidate} ariaHasPopup="dialog" onClick={() => selectName(name)}>
							{name}
						</ActionButton>
					</li>
				))}
			</ul>

			<ActionButton className={styles.back_button} onClick={onBack}>
				돌아가기
			</ActionButton>

			<ConfirmDialog
				title="정답 확인"
				confirmText="정답 외치기"
				open={isOpen}
				isPending={isPending}
				errorMessage={errorMessage}
				onConfirm={submitName}
				onClose={() => setIsOpen(false)}
			>
				{selectedName ? josa(selectedName, "이/가") : ""} 맞나요? 기회는 한 번뿐이에요.
			</ConfirmDialog>
		</div>
	);
}
