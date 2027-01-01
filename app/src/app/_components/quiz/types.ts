export interface QuestionRecord {
	id: number;
	question: string;
	answer: string;
}

export interface QuizHint {
	/** choseong: 한글 이름의 초성, partial: 일부를 *로 가린 이름, mixed: 초성과 가리지 않은 다른 글자가 함께 있는 이름, unavailable: 힌트를 줄 수 없는 이름, removed: 랜덤의 보기에서 오답 하나를 지움 */
	type: "choseong" | "partial" | "mixed" | "unavailable" | "removed";
	/** 모달에 보여 줄 힌트. choseong, partial, mixed에만 있다. */
	value?: string;
}
