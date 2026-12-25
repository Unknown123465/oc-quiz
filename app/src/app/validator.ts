import z from "zod";

export const characterCodeForm = z.uuid().lowercase();

export const INVALID_CHARACTER_CODE_MESSAGE = "유효한 캐릭터 코드가 아니에요. 코드를 맞게 입력했는지 확인해 주세요." as const;
