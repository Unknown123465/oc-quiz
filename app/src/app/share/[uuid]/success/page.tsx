import type {Metadata} from "next";
import SuccessResult from "@/app/_components/result/SuccessResult";
import {SAMPLE_CHARACTER_NAME, SAMPLE_PROFILE_UUID} from "@/app/_components/sampleData";

export const metadata: Metadata = {
	title: "정답이에요! - OC Quiz",
	description: "캐릭터의 이름을 맞혔어요.",
	robots: "noindex",
};

export default function Page() {
	return <SuccessResult characterName={SAMPLE_CHARACTER_NAME} imageSrc={null} profileUuid={SAMPLE_PROFILE_UUID} />;
}
