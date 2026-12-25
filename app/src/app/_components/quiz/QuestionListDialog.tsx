import styles from "./QuestionListDialog.module.css";
import QuizDialog from "./QuizDialog";
import type {QuestionRecord} from "./types";

interface QuestionListDialogProps {
	questions: QuestionRecord[];
	open: boolean;
	onClose: () => void;
}

export default function QuestionListDialog({questions, open, onClose}: QuestionListDialogProps) {
	return (
		<QuizDialog title="질문 리스트" open={open} onClose={onClose}>
			{questions.length > 0 ? (
				<ul className={styles.questions}>
					{questions.map(({id, question, answer}) => (
						<li key={id}>
							<div className={styles.me}>
								<span>나</span>

								<p>{question}</p>
							</div>

							<div className={styles.answer}>
								<span>답변</span>

								<p>{answer}</p>
							</div>
						</li>
					))}
				</ul>
			) : (
				<p className={styles.empty}>아직 질문하지 않았어요.</p>
			)}
		</QuizDialog>
	);
}
