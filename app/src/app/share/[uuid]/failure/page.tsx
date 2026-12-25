import type {Metadata} from "next";
import FailureResult from "@/app/_components/result/FailureResult";
import {SAMPLE_REMAINING_ANSWER, SAMPLE_WRONG_ANSWER} from "@/app/_components/sampleData";

export const metadata: Metadata = {
	title: "아쉬워요 - OC Quiz",
	description: "캐릭터의 이름을 맞히지 못했어요.",
	robots: "noindex",
};

export default async function Page({params}: PageProps<"/share/[uuid]/failure">) {
	const {uuid} = await params;

	return <FailureResult answer={SAMPLE_WRONG_ANSWER} isClose={false} remainingAnswer={SAMPLE_REMAINING_ANSWER} retryHref={`/share/${uuid}`} />;
}
