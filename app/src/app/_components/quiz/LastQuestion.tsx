import styles from "./LastQuestion.module.css";
import type {QuestionRecord} from "./types";

interface LastQuestionProps {
	record: QuestionRecord;
}

export default function LastQuestion({record}: LastQuestionProps) {
	return (
		<section className={styles.last_question} aria-labelledby="last-question-title" aria-live="polite">
			<h2 id="last-question-title">마지막으로 한 질문</h2>

			<p className={styles.question}>{record.question}</p>

			<p className={styles.answer}>{record.answer}</p>
		</section>
	);
}
