import styles from "./CountStepper.module.css";
import {ActionButton} from "@/components/ui/button";

interface CountStepperProps {
	label: string;
	value: number;
}

export default function CountStepper({label, value}: CountStepperProps) {
	return (
		<div className={styles.stepper} role="group" aria-label={label}>
			<span className={styles.label}>{label}</span>

			<div className={styles.control}>
				<ActionButton className={styles.arrow}>
					<i className="bi bi-chevron-left" aria-hidden="true"></i>

					<span className={styles.hidden_text}>{label} 줄이기</span>
				</ActionButton>

				<span className={styles.value} aria-live="polite">
					{value}
				</span>

				<ActionButton className={styles.arrow}>
					<i className="bi bi-chevron-right" aria-hidden="true"></i>

					<span className={styles.hidden_text}>{label} 늘리기</span>
				</ActionButton>
			</div>
		</div>
	);
}
