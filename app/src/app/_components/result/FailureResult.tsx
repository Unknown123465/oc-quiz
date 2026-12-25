import {josa} from "es-hangul";
import styles from "./FailureResult.module.css";
import {ActionButton, LinkButton} from "@/components/ui/button";

interface FailureResultProps {
	/** 참여자가 외친 이름. 정답 이름을 넘기면 안 된다. */
	answer: string;
	/** 정답과 거의 비슷했는지 */
	isClose: boolean;
	remainingAnswer: number;
	retryHref: string;
}

export default function FailureResult({answer, isClose, remainingAnswer, retryHref}: FailureResultProps) {
	const canRetry: boolean = remainingAnswer > 0;

	return (
		<main className={styles.main}>
			<h1>{isClose && canRetry ? "거의 근접했어요! 다시 맞히시겠어요?" : `아쉽게도 ${josa(answer, "이/가")} 아니었습니다...`}</h1>

			<p>남은 횟수 {remainingAnswer}회</p>

			<div className={styles.buttons}>
				<ActionButton className={styles.button}>정답보기</ActionButton>

				{canRetry ? (
					<LinkButton href={retryHref} className={styles.button}>
						재시도
					</LinkButton>
				) : null}
			</div>
		</main>
	);
}
