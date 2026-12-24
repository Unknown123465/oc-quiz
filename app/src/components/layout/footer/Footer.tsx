import Image from "next/image";
import styles from "./Footer.module.css";
import menuStyles from "./FooterMenu.module.css";
import {PROJECT_OC_URL} from "@/constants";

export default function Footer() {
	const year: number = new Date().getFullYear();

	return (
		<footer className={`site_footer ${styles.footer}`}>
			<div className={styles.info}>
				<span className={styles.copyright}>ⓒ {year} OC Quiz</span>

				<a href="https://github.com/Unknown123465" target="_blank" rel="noreferrer noopener" className={styles.logo}>
					<Image src="/github icon.png" alt="github 프로필" width={25} height={25} />
				</a>
			</div>

			<div className={menuStyles.menu}>
				<a href={PROJECT_OC_URL}>프로젝트 OC</a>
			</div>
		</footer>
	);
}
