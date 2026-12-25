import styles from "./HintDialog.module.css";
import QuizDialog from "./QuizDialog";
import type {QuizHint} from "./types";

interface HintDialogProps {
	hint: QuizHint;
	open: boolean;
	onClose: () => void;
}

export default function HintDialog({hint, open, onClose}: HintDialogProps) {
	return (
		<QuizDialog title="힌트" open={open} onClose={onClose}>
			<div className={styles.hint}>
				<p className={styles.description}>{hint.type === "choseong" ? "캐릭터의 초성은" : "캐릭터 이름의 일부는"}</p>

				<p className={styles.value}>{hint.value}</p>
			</div>
		</QuizDialog>
	);
}
