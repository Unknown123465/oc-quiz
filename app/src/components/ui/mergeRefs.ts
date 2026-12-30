import type {Ref, RefCallback} from "react";

/* react-hook-form도 입력 요소의 ref를 쓴다(오류가 난 입력에 포커스를 옮길 때).
   호출하는 쪽의 ref로 덮어쓰면 그 기능이 끊기므로, 두 ref에 같은 요소를 함께 넘긴다. */
export function mergeRefs<T>(fieldRef: RefCallback<T>, ref: Ref<T> | undefined): RefCallback<T> {
	return (element) => {
		fieldRef(element);

		if (typeof ref === "function") {
			const cleanup = ref(element);

			return () => {
				fieldRef(null);

				/* 정리 함수를 돌려주지 않는 ref 함수는 요소가 사라질 때 null로 다시 부른다. */
				if (typeof cleanup === "function") {
					cleanup();
				} else {
					ref(null);
				}
			};
		}

		if (ref) {
			ref.current = element;
		}

		return () => {
			fieldRef(null);

			if (ref) {
				ref.current = null;
			}
		};
	};
}
