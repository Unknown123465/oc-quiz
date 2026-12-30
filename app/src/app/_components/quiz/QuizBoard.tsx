"use client";

import {useState} from "react";
import styles from "./QuizBoard.module.css";
import AnswerForm from "./AnswerForm";
import CandidateList from "./CandidateList";
import HintDialog from "./HintDialog";
import LastQuestion from "./LastQuestion";
import QuestionForm from "./QuestionForm";
import QuestionListDialog from "./QuestionListDialog";
import type {QuestionRecord, QuizHint} from "./types";
import {getCountText} from "@/app/_components/home/QuizTitle";
import {ActionButton} from "@/components/ui/button";
import type {QuizMode} from "@/constants";

type QuizDialogType = "questions" | "hint";

interface QuizBoardProps {
	mode: QuizMode;
	id: string;
	/** 게임을 시작할 때 정한 질문 횟수. 제목의 이스터에그에 쓴다. */
	questionLimit: number;
	remainingQuestion: number;
	remainingAnswer: number;
	lowRemainingAnswer: boolean;
	questions: QuestionRecord[];
	/** 힌트 기능을 만들기 전이라 아직 넘기지 않는다. 없으면 힌트 버튼을 누를 수 없다. */
	hint?: QuizHint;
	/** 랜덤에서만 넘긴다. 없으면 이름을 직접 입력하는 화면이 나온다. */
	candidates?: readonly string[];
}

export default function QuizBoard({mode, id, questionLimit, remainingQuestion, remainingAnswer, lowRemainingAnswer, questions, hint, candidates}: QuizBoardProps) {
	const [isAnswering, setIsAnswering] = useState<boolean>(false);
	const [openDialog, setOpenDialog] = useState<QuizDialogType | null>(null);

	const lastQuestion: QuestionRecord | undefined = questions.at(-1);

	const showAnswer = () => {
		setIsAnswering(true);
	};
	const showQuestion = () => {
		setIsAnswering(false);
	};

	/* 앞서 닫힌 모달의 close 이벤트가 늦게 와도 그 사이에 연 다른 모달은 닫지 않는다. */
	const closeDialog = (dialogType: QuizDialogType) => {
		setOpenDialog((prev) => (prev === dialogType ? null : prev));
	};

	let form = <QuestionForm mode={mode} id={id} canQuestion={remainingQuestion > 0} onAnswerClick={showAnswer} />;

	if (isAnswering && candidates) {
		form = <CandidateList mode={mode} id={id} candidates={candidates} onBack={showQuestion} />;
	} else if (isAnswering) {
		form = <AnswerForm mode={mode} id={id} onBack={showQuestion} />;
	}

	const questionText: string = remainingQuestion > 0 ? `${remainingQuestion}번 질문할 수 있어요` : "질문을 모두 썼어요. 정답을 외쳐 보세요!";

	/* 이스터에그: 질문 횟수가 20번이 아니면 메인 페이지처럼 "스무"에 취소선을 긋고 정한 횟수를 위에 적는다. */
	const countText: string | null = getCountText(questionLimit);

	let title = <h1>스무고개 시작!</h1>;

	if (isAnswering) {
		title = <h1>정답! 두근두근...</h1>;
	} else if (countText !== null) {
		title = (
			<h1 aria-label={`${countText}고개 시작!`}>
				<span className={styles.canceled}>
					<span className={styles.count}>{countText}</span>
					스무
				</span>
				고개 시작!
			</h1>
		);
	}

	return (
		<main className={styles.main}>
			<div className={styles.title}>
				{title}

				<p>{isAnswering ? "캐릭터의 이름은?!" : questionText}</p>

				{isAnswering && mode === "code" ? <p className={lowRemainingAnswer ? styles.warning : undefined}>남은 횟수: {remainingAnswer}회</p> : null}
			</div>

			<div className={styles.board}>
				<div className={styles.form_area}>{form}</div>

				<div className={styles.side}>
					<ActionButton ariaHasPopup="dialog" onClick={() => setOpenDialog("questions")}>
						질문 기록
					</ActionButton>

					<ActionButton ariaHasPopup="dialog" disabled={hint === undefined} onClick={() => setOpenDialog("hint")}>
						힌트
					</ActionButton>
				</div>

				{!isAnswering && lastQuestion !== undefined ? <LastQuestion record={lastQuestion} /> : null}
			</div>

			<QuestionListDialog questions={questions} open={openDialog === "questions"} onClose={() => closeDialog("questions")} />

			{hint !== undefined ? <HintDialog hint={hint} open={openDialog === "hint"} onClose={() => closeDialog("hint")} /> : null}
		</main>
	);
}
