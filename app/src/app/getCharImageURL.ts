import type {QuizGameData} from "./quizGame";
import {charImageBucket, charImageKey, presignedCharImageURL, publicCharImageURL} from "./r2";

/* 결과 화면에 보여 줄 캐릭터 이미지. 진행 상황을 안 보기 때문에 게임이 끝난 후에 호출해야 한다. */
export async function getCharImageURL(character: QuizGameData["character"]): Promise<string | null> {
	try {
		const {charPublicMode, charUploaderId, charImage} = character;

		const bucket: string = charImageBucket(charPublicMode);
		const key: string = charImageKey(charUploaderId, charImage);

		if (charPublicMode === 0) {
			return publicCharImageURL(key);
		} else {
			return await presignedCharImageURL(bucket, key);
		}
	} catch (err) {
		console.error("[getCharImageURL] 이미지 조회 실패", err);

		return null;
	}
}
