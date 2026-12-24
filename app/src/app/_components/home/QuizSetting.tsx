import styles from "./QuizSetting.module.css";
import CountStepper from "./CountStepper";

export default function QuizSetting() {
	return (
		<section className={styles.setting} aria-labelledby="quiz-setting-title">
			<h2 id="quiz-setting-title">설정</h2>

			<ul>
				<li>
					<CountStepper label="질문 횟수" value={20} />
				</li>

				<li>
					<CountStepper label="정답을 맞힐 수 있는 횟수" value={1} />
				</li>
			</ul>
		</section>
	);
}
