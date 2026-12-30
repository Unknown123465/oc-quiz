import {loadQuizGame} from "./quizGame";
import {charImageBucket, charImageKey, presignedCharImageURL, publicCharImageURL} from "./r2";
import type {QuizMode} from "@/constants";

/* 결과 화면에 보여 줄 캐릭터 이미지. 이미지 주소에 정답의 단서가 없도록 서버가 대신 읽어 보내고,
   게임이 끝나기 전에는 보내지 않는다. */
export async function createImageResponse(mode: QuizMode, id: string): Promise<Response> {
	try {
		const game = await loadQuizGame(mode, id);

		if (game === null || game.status === "progress") {
			return new Response(null, {status: 404});
		}

		const {charPublicMode, charUploaderId, charImage} = game.character;

		const bucket: string = charImageBucket(charPublicMode);
		const key: string = charImageKey(charUploaderId, charImage);

		let imageURL: string;

		if (charPublicMode === 0) {
			imageURL = publicCharImageURL(key);
		} else {
			imageURL = await presignedCharImageURL(bucket, key);
		}

		return new Response(null, {
			status: 302,
			headers: {
				Location: imageURL,
				/* 같은 캐릭터 코드로 다시 시작하면 주소가 같으므로 브라우저에 남기지 않는다. */
				"Cache-Control": "private, no-store",
			},
		});
	} catch (err) {
		console.error("[createImageResponse] 이미지 조회 실패", err);

		return new Response(null, {status: 500});
	}
}
