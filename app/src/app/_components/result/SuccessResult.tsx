import Image from "next/image";
import {josa} from "es-hangul";
import styles from "./SuccessResult.module.css";
import {ActionButton, LinkButton} from "@/components/ui/button";
import {PROJECT_OC_URL} from "@/constants";

interface SuccessResultProps {
	characterName: string;
	imageSrc: string | null;
	profileUuid: string;
}

export default function SuccessResult({characterName, imageSrc, profileUuid}: SuccessResultProps) {
	return (
		<main className={styles.main}>
			<h1>축하합니다! {josa(characterName, "이/가")} 맞습니다!</h1>

			<div className={styles.image}>
				{imageSrc !== null ? <Image src={imageSrc} alt={`${characterName} 이미지`} fill unoptimized /> : <i className="bi bi-person" aria-hidden="true"></i>}
			</div>

			<div className={styles.buttons}>
				<ActionButton className={styles.button}>결과 공유</ActionButton>

				<ActionButton className={styles.button}>스무고개 공유</ActionButton>

				<LinkButton href={`${PROJECT_OC_URL}/template/${profileUuid}`} className={styles.button}>
					{characterName} 자세히 알아보기
				</LinkButton>

				<LinkButton href="/" styleType="simple" className={styles.button}>
					돌아가기
				</LinkButton>
			</div>
		</main>
	);
}
