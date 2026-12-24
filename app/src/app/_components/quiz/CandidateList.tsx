import styles from "./CandidateList.module.css";
import {ActionButton} from "@/components/ui/button";

interface CandidateListProps {
	candidates: readonly string[];
	onBack: () => void;
}

export default function CandidateList({candidates, onBack}: CandidateListProps) {
	return (
		<div className={styles.candidates}>
			<ul aria-label="캐릭터 이름 후보">
				{candidates.map((name, index) => (
					/* 이름이 같은 캐릭터가 함께 나올 수 있어 순서를 key로 쓴다. */
					<li key={index}>
						<ActionButton className={styles.candidate}>{name}</ActionButton>
					</li>
				))}
			</ul>

			<ActionButton className={styles.back_button} onClick={onBack}>
				돌아가기
			</ActionButton>
		</div>
	);
}
