"use client";

import {type MouseEvent, type ReactNode, type SyntheticEvent, useEffect, useId, useRef} from "react";
import styles from "./QuizDialog.module.css";
import {useScrollLock} from "@/hooks/useScrollLock";

interface QuizDialogProps {
	title: string;
	children: ReactNode;
	/** 내용이 짧은 안내창이면 true를 넘겨 높이를 내용에 맞춘다. */
	isCompact?: boolean;
	open: boolean;
	onClose: () => void;
}

/* 질문 기록, 힌트, 확인 안내창이 함께 쓰는 모달 틀 */
export default function QuizDialog({title, children, isCompact = false, open, onClose}: QuizDialogProps) {
	const dialogRef = useRef<HTMLDialogElement>(null);

	const titleId = useId();

	useScrollLock(open);

	useEffect(() => {
		if (open) {
			dialogRef.current?.showModal();
		} else {
			dialogRef.current?.close();
		}
	}, [open]);

	/* 브라우저가 close 이벤트를 늦게 보내는 경우가 있다. 그사이 모달을 다시 열었으면 앞서 닫힌 것이므로 무시한다. */
	const handleClose = (e: SyntheticEvent<HTMLDialogElement>) => {
		if (!e.currentTarget.open) {
			onClose();
		}
	};

	/* 안쪽 내용이 아니라 dialog 자신이 눌렸으면 바깥 배경을 누른 것이다. */
	const backdropClick = (e: MouseEvent<HTMLDialogElement>) => {
		if (e.target === e.currentTarget) {
			onClose();
		}
	};

	return (
		<dialog className={`${styles.dialog} ${isCompact ? styles.compact : ""}`} aria-labelledby={titleId} ref={dialogRef} onClose={handleClose} onClick={backdropClick}>
			<div className={styles.head}>
				<h2 id={titleId}>{title}</h2>

				<button type="button" className={styles.close} aria-label={`${title} 닫기`} onClick={onClose}>
					<i className="bi bi-x-lg" aria-hidden="true"></i>
				</button>
			</div>

			<div className={styles.body}>{children}</div>
		</dialog>
	);
}
