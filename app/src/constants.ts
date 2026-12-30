export const PROJECT_OC_URL = "https://projectoc.org" as const;

export type QuizMode = "random" | "code";

/* id는 랜덤이면 게임 ID, 캐릭터 코드면 캐릭터 uuid다. */
export function getQuizPath(mode: QuizMode, id: string): string {
	return mode === "random" ? `/random/${id}` : `/share/${id}`;
}
