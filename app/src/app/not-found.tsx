import type {Metadata} from "next";
import ErrorScreen from "@/components/layout/error/ErrorScreen";
import {LinkButton} from "@/components/ui/button";

export const metadata: Metadata = {
	title: "페이지를 찾을 수 없어요 - OC Quiz",
	robots: "noindex",
};

export default function NotFound() {
	return (
		<ErrorScreen
			title="이런, 페이지를 찾을 수 없어요."
			description="주소나 캐릭터 코드가 잘못 입력되었을 수 있어요. 홈으로 돌아가 다시 시작해 보세요."
			visual="page"
			actions={
				<LinkButton href="/" width="auto" style={{padding: "0 22px"}}>
					홈으로
				</LinkButton>
			}
		/>
	);
}
