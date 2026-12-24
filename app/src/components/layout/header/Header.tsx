"use client";

import {MouseEvent, useEffect, useRef, useState} from "react";
import styles from "./Header.module.css";
import HeaderMenu from "./HeaderMenu";
import Link from "next/link";
import {useScrollLock} from "@/hooks/useScrollLock";
import {usePathname} from "next/navigation";

export default function Header() {
	const pathname = usePathname();

	const [menuOpen, setMenuOpen] = useState<boolean>(false);
	const [prevPathname, setPrevPathname] = useState<string>(pathname);

	const navRef = useRef<HTMLElement>(null);

	const menuOpenChange = () => setMenuOpen((prev) => !prev);

	useScrollLock(menuOpen);

	if (pathname !== prevPathname) {
		setPrevPathname(pathname);

		setMenuOpen(false);
	}

	useEffect(() => {
		if (menuOpen) {
			const abort = new AbortController();

			document.addEventListener(
				"pointerdown",
				(e) => {
					if (!navRef.current?.contains(e.target as Node)) {
						setMenuOpen(false);
					}
				},
				{signal: abort.signal}
			);

			document.addEventListener(
				"keydown",
				(e) => {
					if (e.key === "Escape") {
						setMenuOpen(false);
					}
				},
				{signal: abort.signal}
			);

			const mediaQuery: MediaQueryList = window.matchMedia("(width >= 876px)");

			mediaQuery.addEventListener(
				"change",
				(e) => {
					if (e.matches) {
						setMenuOpen(false);
					}
				},
				{signal: abort.signal}
			);

			return () => {
				abort.abort();
			};
		}
	}, [menuOpen]);

	const closeMenuListener = (e: MouseEvent<Element>) => {
		if ((e.target as Element).closest("a")) {
			setMenuOpen(false);
		}
	};

	return (
		<header className={`site_header ${styles.header}`}>
			<Link href="/" className={styles.logo_box} aria-label="OC Quiz 홈">
				<div className={styles.logo}>OC</div>

				<span className={styles.brand}>OC Quiz</span>
			</Link>

			<nav ref={navRef} aria-label="주요 메뉴">
				<button type="button" className={styles.toggle_button} aria-expanded={menuOpen} onClick={menuOpenChange}>
					{menuOpen ? "닫기" : "메뉴"}
				</button>

				<div className={styles.menu} hidden={!menuOpen} onClick={closeMenuListener}>
					<HeaderMenu />
				</div>
			</nav>
		</header>
	);
}
