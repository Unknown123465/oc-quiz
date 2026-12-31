import {disassemble, getChoseong} from "es-hangul";

/** jamo: 자모 하나만 다름, choseong: 초성이 같음 */
export type CloseType = "jamo" | "choseong";

const HANGUL_NAME = /^[가-힣]+$/;

/* 띄어쓰기나 대소문자만 다른 이름은 같은 이름으로 본다.
   "하"는 한 글자(하)로도, 자모를 이은 두 글자(ᄒ+ᅡ)로도 저장될 수 있고 둘은 ===로 비교하면 다르다.
   normalize("NFC")는 이런 글자를 합쳐진 형태로 통일한다. */
export function normalizeName(name: string): string {
	return name.normalize("NFC").replaceAll(/\s/g, "").toLowerCase();
}

/* "히후미 린"을 띄어 쓴 조각 중 두 글자 이상인 것만 돌려준다(["히후미"]).
   한 글자는 다른 말에도 자주 들어 있어 이름으로 보지 않는다. "J."처럼 기호가 붙은 한 글자도 마찬가지다. */
export function getNameParts(name: string): string[] {
	return name.split(/\s+/).filter((part) => normalizeName(part).replaceAll(/[^\p{L}\p{N}]/gu, "").length >= 2);
}

/* 글에 적힌 캐릭터 이름을 "이 캐릭터"로 바꾼다. "시 엘"처럼 띄어 쓰거나 대소문자가 다른 이름도 찾는다. */
export function hideName(text: string, characterName: string): string {
	/* 이름의 일부보다 전체 이름을 먼저 바꿔야 나머지 조각이 남지 않는다. */
	/* 이모지는 한 글자여도 length가 2 이상으로 나올 수 있어, 배열로 바꿔 글자 수를 센다. */
	const names: string[] = [normalizeName(characterName), ...getNameParts(characterName).map(normalizeName)].filter((name) => [...name].length >= 2);

	return names.reduce((result, name) => {
		/* 이름에 있는 "."이나 "*"가 정규식 기호로 쓰이지 않게 앞에 \를 붙인다. */
		const letters: string[] = [...name].map((letter) => letter.replace(/[\\^$.*+?()[\]{}|/]/, "\\$&"));

		return result.replaceAll(new RegExp(letters.join("\\s*"), "giu"), "이 캐릭터");
	}, text.normalize("NFC"));
}

/* 한 글자를 바꾸거나, 넣거나, 빼서 같아지는지 확인한다. */
function isOneLetterApart(first: string, second: string): boolean {
	const [short, long] = first.length <= second.length ? [first, second] : [second, first];

	if (long.length - short.length > 1) {
		return false;
	}

	let index = 0;

	while (index < short.length && short[index] === long[index]) {
		index++;
	}

	/* 처음으로 다른 글자를 건너뛴 나머지가 같으면 한 글자만 다른 것이다. */
	return short.slice(short.length === long.length ? index + 1 : index) === long.slice(index + 1);
}

/* 오답이 정답과 얼마나 비슷한지 확인한다. 비슷하지 않으면 null을 돌려준다.
   정답이 한 글자면 아무 글자나 넣어도 비슷하다고 나오기 쉬워 확인하지 않는다. */
export function getCloseType(characterName: string, answer: string): CloseType | null {
	const correctName: string = normalizeName(characterName);
	const answerName: string = normalizeName(answer);

	/* 이모지는 한 글자여도 length가 2 이상으로 나올 수 있어, 배열로 바꿔 글자 수를 센다. */
	if ([...correctName].length < 2) {
		return null;
	}

	if (isOneLetterApart(disassemble(correctName), disassemble(answerName))) {
		return "jamo";
	}

	/* getChoseong은 영어나 일본어 이름에 빈 문자열을 돌려주므로 둘 다 한글일 때만 비교한다. */
	const isHangul: boolean = HANGUL_NAME.test(correctName) && HANGUL_NAME.test(answerName);

	return isHangul && getChoseong(correctName) === getChoseong(answerName) ? "choseong" : null;
}
