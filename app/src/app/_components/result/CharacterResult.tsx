"use client";

import {useState} from "react";
import Image from "next/image";
import {josa} from "es-hangul";
import styles from "./CharacterResult.module.css";
import TryAnotherButton from "./TryAnotherButton";
import {ActionButton, LinkButton} from "@/components/ui/button";
import {getQuizPath, PROJECT_OC_URL, type QuizMode} from "@/constants";

interface CharacterResultProps {
	mode: QuizMode;
	id: string;
	questionLimit: number;
	/** 맞혔으면 true, 틀린 뒤에 정답 보기를 눌렀으면 false */
	isCorrect: boolean;
	characterName: string;
	profileUuid: string;
}

/* 게임이 끝난 뒤에 정답 캐릭터를 보여 준다. */
export default function CharacterResult({mode, id, questionLimit, isCorrect, characterName, profileUuid}: CharacterResultProps) {
	const [isImageError, setIsImageError] = useState<boolean>(false);

	return (
		<main className={styles.main}>
			<h1>{isCorrect ? `축하합니다! ${josa(characterName, "이/가")} 맞습니다!` : `정답은 ${josa(characterName, "이에요/예요")}!`}</h1>

			<div className={styles.image}>
				{isImageError ? (
					<i className="bi bi-person" role="img" aria-label="이미지를 불러오지 못했어요"></i>
				) : (
					<Image src={`${getQuizPath(mode, id)}/image`} alt={`${characterName} 이미지`} fill unoptimized onError={() => setIsImageError(true)} />
				)}
			</div>

			<div className={styles.buttons}>
				{/* 공유 기능은 아직 만들지 않아 누를 수 없게 둔다. */}
				<ActionButton className={styles.button} disabled>
					결과 공유
				</ActionButton>

				<ActionButton className={styles.button} disabled>
					스무고개 공유
				</ActionButton>

				<LinkButton href={`${PROJECT_OC_URL}/template/${profileUuid}`} className={styles.button}>
					{characterName} 자세히 알아보기
				</LinkButton>

				<TryAnotherButton mode={mode} id={id} questionLimit={questionLimit} className={styles.button} />
			</div>
		</main>
	);
}
