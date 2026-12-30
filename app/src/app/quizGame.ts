import {cookies} from "next/headers";
import {PUBLIC_MODE_PRIVATE, PUBLIC_MODE_PUBLIC} from "./r2";
import {characterCodeForm, quizModeForm} from "./validator";
import {getQuizPath, type QuizMode} from "@/constants";
import db from "@/prisma/client";
import {binToUuid, uuidToBin} from "@/prisma/uuid";

const GAME_COOKIE_NAME = "quiz-game" as const;

/* 게임은 시작하고 1일이 지나면 만료된다. */
const GAME_MAX_AGE_SECOND = 86400 as const;

/* 시작한 참여자의 브라우저에 게임 ID를 저장한다. 서버 액션에서만 부를 수 있다.
   path를 정해 두면 그 게임의 페이지에서만 쿠키를 보내므로, 여러 게임을 함께 해도 섞이지 않는다. */
export async function saveGameCookie(gameId: string, mode: QuizMode, id: string): Promise<void> {
	const cookieStore = await cookies();

	cookieStore.set(GAME_COOKIE_NAME, gameId, {
		httpOnly: true,
		secure: process.env.NODE_ENV === "production",
		sameSite: "lax",
		maxAge: GAME_MAX_AGE_SECOND,
		path: getQuizPath(mode, id),
	});
}

/* 주소에 해당하는 게임을 쿠키로 찾는다. 다음 중 하나라도 해당하면 null을 돌려준다.
   쿠키가 없음, 주소와 쿠키가 가리키는 게임이 다름, 1일이 지남, 그사이 캐릭터의 공개 설정이 바뀜.
   정답이 들어 있으므로 돌려받은 값을 클라이언트 컴포넌트에 그대로 넘기면 안 된다. */
export async function loadQuizGame(mode: unknown, id: unknown) {
	const cookieStore = await cookies();

	const modeCheck = quizModeForm.safeParse(mode);
	const idCheck = characterCodeForm.safeParse(id);
	const gameIdCheck = characterCodeForm.safeParse(cookieStore.get(GAME_COOKIE_NAME)?.value);

	if (!modeCheck.success || !idCheck.success || !gameIdCheck.success) {
		return null;
	}

	const game = await db.quizGame.findUnique({
		where: {
			publicId: uuidToBin(gameIdCheck.data),
			mode: modeCheck.data,
			createdAt: {
				gt: new Date(Date.now() - GAME_MAX_AGE_SECOND * 1000),
			},
		},
		include: {
			character: {
				include: {
					quizAnalysis: {
						select: {
							appearance: true,
						},
					},
				},
			},
		},
	});

	if (game === null) {
		return null;
	}

	const isRandom: boolean = modeCheck.data === "random";
	const {charPublicMode} = game.character;

	/* 랜덤은 공개 캐릭터만 문제로 낸다. 캐릭터 코드는 비공개만 막는다. */
	const isPlayable: boolean = isRandom ? charPublicMode === PUBLIC_MODE_PUBLIC : charPublicMode !== PUBLIC_MODE_PRIVATE;
	const gamePathId: string = isRandom ? gameIdCheck.data : binToUuid(game.charPublicLink);

	return isPlayable && gamePathId === idCheck.data ? game : null;
}

export type QuizGameData = NonNullable<Awaited<ReturnType<typeof loadQuizGame>>>;

/* 정답 횟수를 다 썼는데도 게임이 끝나지 않았으면, 비슷하게 틀려서 한 번 더 맞힐 수 있는 상태다. */
export function hasExtraChance(game: QuizGameData): boolean {
	return game.status === "progress" && game.answerCount >= game.answerLimit;
}

/* DB의 Json 컬럼은 타입이 정해져 있지 않아 문자열 배열로 바꿔서 쓴다. 아직 값이 없으면 빈 배열이다. */
export function toStringArray(value: unknown): string[] {
	return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
}
