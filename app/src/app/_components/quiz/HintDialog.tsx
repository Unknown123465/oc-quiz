import {ActionButton} from "@/components/ui/button";
import styles from "./HintDialog.module.css";
import QuizDialog from "./QuizDialog";
import type {QuizHint} from "./types";

/* 힌트 모달에서 힌트 위에 보여 주는 문구 */
const HINT_DESCRIPTION = {
	choseong: "캐릭터의 초성은",
	partial: "캐릭터 이름의 일부는",
	mixed: "캐릭터의 초성과 일부는",
} as const;

interface HintDialogProps {
	hint: QuizHint;
	open: boolean;
	onClose: () => void;
}

export default function HintDialog({hint, open, onClose}: HintDialogProps) {
	/* 랜덤은 힌트 모달을 띄우지 않는다. */
	if (hint.type === "removed") {
		return null;
	}

	if (hint.type === "unavailable") {
		return (
			<QuizDialog title="힌트 사용 불가" open={open} isCompact onClose={onClose}>
				<div className={styles.unavailable}>
					<p>힌트를 쓰면 정답이 사실상 공개되는 이름이라 사용할 수 없어요.</p>

					<p>힌트를 사용했다는 내용은 결과에 남지 않아요.</p>

					<ActionButton width="52%" style={{margin: "20px auto 0"}} onClick={onClose}>
						닫기
					</ActionButton>
				</div>
			</QuizDialog>
		);
	}

	return (
		<QuizDialog title="힌트" open={open} isCompact onClose={onClose}>
			<div className={styles.hint}>
				<p className={styles.description}>{HINT_DESCRIPTION[hint.type]} 바로..!</p>

				<p className={styles.value}>{hint.value}</p>

				<ActionButton width="57%" style={{margin: "30px auto 0"}} onClick={onClose}>
					닫기
				</ActionButton>
			</div>
		</QuizDialog>
	);
}
