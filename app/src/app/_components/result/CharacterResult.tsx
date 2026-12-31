"use client";

import {useState, type CSSProperties} from "react";
import Image from "next/image";
import {josa} from "es-hangul";
import styles from "./CharacterResult.module.css";
import TryAnotherButton from "./TryAnotherButton";
import {ActionButton, LinkButton} from "@/components/ui/button";
import {PROJECT_OC_URL, type QuizMode} from "@/constants";

interface CharacterResultProps {
	mode: QuizMode;
	id: string;
	questionLimit: number;
	questionCount: number;
	/** 몇 번 만에 맞혔는지. 정답 횟수가 2번 이상인 게임을 맞혔을 때만 넘긴다. */
	answerCount?: number;
	isHintUsed: boolean;
	/** 맞혔으면 true, 틀린 뒤에 정답 보기를 눌렀으면 false */
	isCorrect: boolean;
	characterName: string;
	/** 캐릭터의 퍼스널 컬러. 이미지 뒤의 배경 장식에 쓴다. */
	characterColor: string;
	profileUuid: string;
	charPublicMode: number;
	charImageURL: string | null;
}

type PlayRecord = Pick<CharacterResultProps, "questionCount" | "answerCount" | "isHintUsed" | "isCorrect">;

/* 질문을 이만큼까지 했으면 적게, 이만큼부터 했으면 많이 한 것으로 본다. */
const FEW_QUESTION_COUNT = 5 as const;
const MANY_QUESTION_COUNT = 11 as const;

/* 어떻게 플레이했는지에 따라 참여자를 꾸미는 말을 고른다. 위에 있는 조건부터 먼저 본다. */
function getPlayStyle({questionCount, answerCount = 1, isHintUsed, isCorrect}: PlayRecord): string {
	if (isHintUsed) {
		return "영리한";
	}

	if (questionCount >= MANY_QUESTION_COUNT) {
		return "꼼꼼한";
	}

	/* 맞히지 못했거나 정답을 여러 번 외쳤다. */
	if (!isCorrect || answerCount >= 2) {
		return "대담한";
	}

	return questionCount <= FEW_QUESTION_COUNT ? "예리한" : "침착한";
}

/* 질문과 정답을 어떻게 했는지 한 문장으로 잇는다. */
function getPlayRecord({questionCount, answerCount, isHintUsed, isCorrect}: PlayRecord): string {
	const questionText: string = questionCount > 0 ? `${questionCount}번의 질문을 했고` : "질문을 하지 않았고";
	const hintText: string = isHintUsed ? "힌트를 사용한" : "힌트를 사용하지 않은";
	let answerText: string = "";

	if (!isCorrect) {
		answerText = " 정답은 아쉽게 놓쳤으며";
	} else if (answerCount) {
		answerText = ` 정답을 ${answerCount}번 만에 맞혔으며`;
	}

	return `탐정님은 ${questionText}${answerText},\n${hintText}`;
}

/* 게임이 끝난 뒤에 정답 캐릭터를 보여 준다. */
export default function CharacterResult({
	mode,
	id,
	questionLimit,
	questionCount,
	answerCount,
	isHintUsed,
	isCorrect,
	characterName,
	characterColor,
	profileUuid,
	charPublicMode,
	charImageURL,
}: CharacterResultProps) {
	const [imgStatus, setImgStatus] = useState<"optimize" | "original" | "error">(charPublicMode === 0 ? "optimize" : "original");

	const [errorMessage, setErrorMessage] = useState<string>("");

	const playRecord: PlayRecord = {questionCount, answerCount, isHintUsed, isCorrect};

	let imgComponent;

	if (imgStatus !== "error" && charImageURL !== null) {
		imgComponent = (
			<Image
				src={charImageURL}
				alt={`${characterName} 이미지`}
				fill
				sizes="(width < 768px) 320px, 400px"
				unoptimized={imgStatus === "original"}
				loading="eager"
				onError={() => setImgStatus((prev) => (prev === "optimize" ? "original" : "error"))}
			/>
		);
	} else {
		imgComponent = <i className="bi bi-person" role="img" aria-label="이미지를 불러오지 못했어요"></i>;
	}

	return (
		<main className={styles.main}>
			<h1>{isCorrect ? `축하합니다! ${josa(characterName, "이/가")} 맞습니다!` : `정답은 ${josa(characterName, "이에요/예요")}`}</h1>

			<div className={styles.image} style={{"--char-color": characterColor} as CSSProperties}>
				{imgComponent}
			</div>

			<p className={styles.record}>
				{getPlayRecord(playRecord)} <strong>{getPlayStyle(playRecord)} 탐정님</strong>이에요!
			</p>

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

				<TryAnotherButton mode={mode} id={id} questionLimit={questionLimit} className={styles.button} setErrorMessage={setErrorMessage} />
			</div>

			<p className={styles.error_message} role="alert">
				{errorMessage}
			</p>
		</main>
	);
}
