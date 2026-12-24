import type {QuestionRecord, QuizHint} from "./quiz/types";

/* 화면을 확인하려고 넣은 예시 값이다. 서버 기능을 연결하면 이 파일을 지운다.
   실제 이름, 이미지 주소, uuid는 게임이 끝나기 전에 클라이언트로 보내면 안 된다. */

export const SAMPLE_REMAINING_QUESTION = 19 as const;
export const SAMPLE_REMAINING_ANSWER = 1 as const;

export const SAMPLE_CANDIDATES = ["히후미", "하나코", "아즈사", "코하루"] as const;

export const SAMPLE_QUESTIONS: QuestionRecord[] = [{id: 1, question: "캐릭터의 머리색은 무엇인가요?", answer: "노란색입니다."}];

export const SAMPLE_HINT: QuizHint = {type: "choseong", value: "ㅎㅎㅁ"};

export const SAMPLE_CHARACTER_NAME = "히후미" as const;
export const SAMPLE_WRONG_ANSWER = "하나코" as const;
export const SAMPLE_PROFILE_UUID = "00000000-0000-0000-0000-000000000000" as const;
