export interface QuestionRecord {
	id: number;
	question: string;
	answer: string;
}

export interface QuizHint {
	/** choseong: 한글 이름의 초성, partial: 일부를 *로 가린 영문 이름 */
	type: "choseong" | "partial";
	value: string;
}
