import type {Metadata} from "next";
import styles from "./page.module.css";
import CodeForm from "./_components/home/CodeForm";
import QuizSetting from "./_components/home/QuizSetting";
import QuizSettingProvider from "./_components/home/QuizSettingProvider";
import QuizTitle from "./_components/home/QuizTitle";
import {ActionButton} from "@/components/ui/button";

export const metadata: Metadata = {
	title: "OC Quiz",
	description: "질문을 주고받으며 자작 캐릭터의 이름을 맞혀 보세요.",
};

export default function Page() {
	return (
		<main className={styles.main}>
			<QuizSettingProvider>
				<QuizTitle />

				<div className={styles.start}>
					<ActionButton styleType="attention" className={styles.random_button}>
						랜덤 캐릭터로 시작!
					</ActionButton>

					<CodeForm />

					<QuizSetting />
				</div>
			</QuizSettingProvider>
		</main>
	);
}
