import styles from "./HeaderMenu.module.css";
import ThemeSelect from "./ThemeSelect";
import {PROJECT_OC_URL} from "@/constants";

export default function HeaderMenu() {
	return (
		<div className={styles.menu}>
			<a href={PROJECT_OC_URL} className={styles.text}>
				프로젝트 OC
			</a>

			<ThemeSelect />
		</div>
	);
}
