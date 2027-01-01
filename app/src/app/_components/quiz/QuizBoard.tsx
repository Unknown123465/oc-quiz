"use client";

import {useState, useTransition} from "react";
import {unstable_rethrow} from "next/navigation";
import styles from "./QuizBoard.module.css";
import AnswerForm from "./AnswerForm";
import CandidateList from "./CandidateList";
import HintDialog from "./HintDialog";
import LastQuestion from "./LastQuestion";
import QuestionForm from "./QuestionForm";
import QuestionListDialog from "./QuestionListDialog";
import type {QuestionRecord, QuizHint} from "./types";
import {hintSubmit} from "@/actions/hint/hintSubmit";
import {getCountText} from "@/app/_components/home/QuizTitle";
import {ActionButton} from "@/components/ui/button";
import type {QuizMode} from "@/constants";
import useConfirm from "@/hooks/useConfirm";

type QuizDialogType = "questions" | "hint";

const HINT_CONFIRM_MESSAGE = {
	random: "보기에서 오답 하나를 지워 드려요. 힌트를 사용하면 결과에 남아요. 힌트를 받을까요?",
	code: "캐릭터 이름의 초성이나 글자 일부를 알려 드려요. 힌트를 사용하면 결과에 남아요. 힌트를 받을까요?",
} as const;

/* 힌트를 요청한 뒤의 버튼 문구 */
const HINT_BUTTON_TEXT = {
	choseong: "사용한 힌트 보기",
	partial: "사용한 힌트 보기",
	mixed: "사용한 힌트 보기",
	unavailable: "힌트 사용 불가",
	removed: "힌트 사용 완료",
} as const;

/* 서버 액션의 응답을 받지 못했을 때(인터넷 끊김, 서버 중단 등) 보여 준다. */
const REQUEST_FAILURE_MESSAGE = "힌트를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요." as const;

interface QuizBoardProps {
	mode: QuizMode;
	id: string;
	/** 게임을 시작할 때 정한 질문 횟수. 제목의 이스터에그에 쓴다. */
	questionLimit: number;
	remainingQuestion: number;
	remainingAnswer: number;
	lowRemainingAnswer: boolean;
	questions: QuestionRecord[];
	/** 페이지를 열기 전에 이미 요청한 힌트. 아직 요청하지 않았으면 없다. */
	savedHint?: QuizHint;
	/** 랜덤에서만 넘긴다. 없으면 이름을 직접 입력하는 화면이 나온다. */
	candidates?: readonly string[];
}

export default function QuizBoard({mode, id, questionLimit, remainingQuestion, remainingAnswer, lowRemainingAnswer, questions, savedHint, candidates}: QuizBoardProps) {
	const {start, component} = useConfirm({confirmLabel: "힌트 받기"});

	const [isAnswering, setIsAnswering] = useState<boolean>(false);
	const [openDialog, setOpenDialog] = useState<QuizDialogType | null>(null);
	/* 이 화면에서 받은 힌트. 다시 볼 때 서버 액션을 부르지 않으려고 담아 둔다. */
	const [receivedHint, setReceivedHint] = useState<QuizHint | undefined>(undefined);
	const [hintErrorMessage, setHintErrorMessage] = useState<string>("");
	const [isPending, startTransition] = useTransition();

	const hint: QuizHint | undefined = receivedHint ?? savedHint;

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

	const showHint = async () => {
		setHintErrorMessage("");

		if (hint !== undefined) {
			setOpenDialog("hint");
			return;
		}

		const isConfirmed: boolean = await start("힌트", HINT_CONFIRM_MESSAGE[mode]);

		if (!isConfirmed) {
			return;
		}

		startTransition(async () => {
			try {
				const result = await hintSubmit(mode, id);

				/* await 뒤의 상태 변경은 다시 감싸야 버튼이 풀리는 것과 함께 화면에 반영된다. */
				startTransition(() => {
					if (!result.success) {
						setHintErrorMessage(result.message);
						return;
					}

					setReceivedHint(result.result);

					/* 랜덤은 보기에서 오답이 지워지므로 모달을 띄우지 않는다. */
					if (mode === "code") {
						setOpenDialog("hint");
					}
				});
			} catch (err) {
				unstable_rethrow(err);

				setHintErrorMessage(REQUEST_FAILURE_MESSAGE);
			}
		});
	};

	let hintButtonText: string = "힌트";

	if (isPending) {
		hintButtonText = "불러오고 있어요";
	} else if (hint !== undefined) {
		hintButtonText = HINT_BUTTON_TEXT[hint.type];
	}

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

					<ActionButton ariaHasPopup="dialog" disabled={isPending || hint?.type === "removed" || hint?.type === "unavailable"} onClick={showHint}>
						{hintButtonText}
					</ActionButton>

					<p className={styles.error_message} role="alert">
						{hintErrorMessage}
					</p>
				</div>

				{!isAnswering && lastQuestion !== undefined ? <LastQuestion record={lastQuestion} /> : null}
			</div>

			<QuestionListDialog questions={questions} open={openDialog === "questions"} onClose={() => closeDialog("questions")} />

			{hint !== undefined ? <HintDialog hint={hint} open={openDialog === "hint"} onClose={() => closeDialog("hint")} /> : null}

			{component}
		</main>
	);
}
