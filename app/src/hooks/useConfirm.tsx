"use client";

import {useEffect, useRef, useState} from "react";
import styles from "./useConfirm.module.css";
import QuizDialog from "@/app/_components/quiz/QuizDialog";
import {ActionButton} from "@/components/ui/button";

interface UseConfirmProps {
	confirmLabel: string;
	cancelLabel?: string;
}

/* 되돌릴 수 없는 동작을 하기 전에 한 번 더 확인하는 안내창.
   component를 화면에 넣어 두고 start를 부르면 안내창이 열린다. 확인을 누르면 true,
   취소하거나 닫으면 false를 돌려준다. */
export default function useConfirm({confirmLabel, cancelLabel = "취소"}: UseConfirmProps) {
	const [open, setOpen] = useState<boolean>(false);
	const [title, setTitle] = useState<string>("");
	const [description, setDescription] = useState<string>("");

	const promise = useRef<PromiseWithResolvers<boolean>>(null);

	/* 안내창이 열린 채로 화면이 사라져도 start를 부른 함수가 계속 기다리지 않게 한다. */
	useEffect(() => {
		return () => {
			promise.current?.resolve(false);
		};
	}, []);

	const start = (titleValue: string, descriptionValue: string): Promise<boolean> => {
		promise.current?.resolve(false);

		const promiseResolver = Promise.withResolvers<boolean>();

		promise.current = promiseResolver;

		setTitle(titleValue);
		setDescription(descriptionValue);
		setOpen(true);

		return promiseResolver.promise;
	};

	/* Esc나 바깥 배경을 눌러 닫아도 결과를 돌려줘야 start를 부른 함수가 끝난다. */
	const finish = (result: boolean) => {
		promise.current?.resolve(result);
		promise.current = null;

		setOpen(false);
	};

	const component = (
		<QuizDialog title={title} open={open} isCompact onClose={() => finish(false)}>
			<div className={styles.confirm}>
				<p className={styles.description}>{description}</p>

				<div className={styles.buttons}>
					<ActionButton styleType="attention" onClick={() => finish(true)}>
						{confirmLabel}
					</ActionButton>

					<ActionButton onClick={() => finish(false)}>{cancelLabel}</ActionButton>
				</div>
			</div>
		</QuizDialog>
	);

	return {start, component};
}
