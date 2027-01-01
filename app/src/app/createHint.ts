import {getChoseong} from "es-hangul";
import type {QuizHint} from "./_components/quiz/types";
import {type QuizGameData, toStringArray} from "./quizGame";
import type {QuizMode} from "@/constants";
import crypto from "crypto";

/* 한글은 초성만 남기고, 나머지 글자(영어, 일본어, 숫자, 한글 낱자 등)는 2글자와 1글자를 번갈아 가린다.
   "하루"는 "ㅎㄹ", "Alice"는 "A**c*", "린 Rin"은 "ㄹ R**"이 된다.
   보여 줄 자리를 무작위로 정하면 게임을 새로 시작할 때마다 다른 글자가 보여 이름이 모두 드러나므로 고정한다. */
function maskName(name: string): string {
	return name.replaceAll(/[가-힣]+|[^가-힣\s]+/gu, (part) => {
		if (/[가-힣]/.test(part)) {
			return getChoseong(part);
		}

		/* 이모지는 한 글자여도 length가 2 이상으로 나올 수 있어, 배열로 바꿔 글자 단위로 나눈다. */
		const letters: string[] = [...part];

		/* 한 글자뿐이면 첫 글자를 보여 주는 순간 다 드러나므로 가린다. */
		if (letters.length === 1) {
			return "*";
		}

		/* 5글자마다 "보임, 가림, 가림, 보임, 가림"이 반복된다. */
		return letters.map((letter, index) => (index % 5 === 0 || index % 5 === 3 ? letter : "*")).join("");
	});
}

/* 캐릭터 코드 게임의 힌트를 만든다. 정답이 사실상 공개되거나 알려 줄 글자가 없으면 빈 문자열을 돌려준다. */
export function createNameHint(charName: string): string {
	/* "하"가 자모를 이은 두 글자(ᄒ+ᅡ)로 저장됐어도 한 글자로 센다. */
	const name: string = charName.normalize("NFC");
	const hint: string = maskName(name);

	/* 이모지는 한 글자여도 length가 2 이상으로 나올 수 있어, 배열로 바꿔 글자 수를 센다. */
	const isUseless: boolean = [...name].length === 1 || hint === name || hint.replaceAll(/[*\s]/g, "") === "";

	return isUseless ? "" : hint;
}

/* 게임에 저장할 힌트를 만든다. 랜덤은 보기에서 지울 오답, 캐릭터 코드는 일부를 가린 이름이다. */
export function createHint({mode, candidates, character}: QuizGameData): string {
	if (mode === "code") {
		return createNameHint(character.charName);
	}

	const wrongNames: string[] = toStringArray(candidates).filter((name) => name !== character.charName);

	return wrongNames[crypto.randomInt(wrongNames.length)];
}

/* 저장된 힌트를 화면에 보여 줄 형태로 바꾼다. 랜덤은 지운 오답이 무엇인지 화면에서 쓰지 않으므로 넘기지 않는다. */
export function getQuizHint(mode: QuizMode, hint: string | null): QuizHint | undefined {
	if (hint === null) {
		return undefined;
	} else if (mode === "random") {
		return {
			type: "removed",
		};
	} else if (hint === "") {
		return {
			type: "unavailable",
		};
	}

	/* "린 Rin"(ㄹ R**)처럼 초성과 가리지 않은 다른 글자가 함께 보이는 힌트 */
	if (/[ㄱ-ㅎ]/.test(hint) && /[^ㄱ-ㅎ*\s]/.test(hint)) {
		return {
			type: "mixed",
			value: hint,
		};
	}

	/* 한글이 아닌 글자가 있으면 반드시 하나 이상 가려진다. */
	return {
		type: hint.includes("*") ? "partial" : "choseong",
		value: hint,
	};
}
