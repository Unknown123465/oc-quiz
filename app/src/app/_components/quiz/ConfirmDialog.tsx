import type {ReactNode} from "react";
import styles from "./ConfirmDialog.module.css";
import QuizDialog from "./QuizDialog";
import {ActionButton} from "@/components/ui/button";

interface ConfirmDialogProps {
	title: string;
	children: ReactNode;
	confirmText: string;
	open: boolean;
	isPending: boolean;
	errorMessage: string;
	onConfirm: () => void;
	onClose: () => void;
}

/* 되돌릴 수 없는 동작을 하기 전에 한 번 더 확인하는 안내창 */
export default function ConfirmDialog({title, children, confirmText, open, isPending, errorMessage, onConfirm, onClose}: ConfirmDialogProps) {
	return (
		<QuizDialog title={title} open={open} isCompact onClose={onClose}>
			<div className={styles.confirm}>
				<p>{children}</p>

				<p className={styles.error_message} role="alert">
					{errorMessage}
				</p>

				<div className={styles.buttons}>
					<ActionButton styleType="attention" disabled={isPending} onClick={onConfirm}>
						{isPending ? "확인하고 있어요" : confirmText}
					</ActionButton>

					<ActionButton disabled={isPending} onClick={onClose}>
						취소
					</ActionButton>
				</div>
			</div>
		</QuizDialog>
	);
}
