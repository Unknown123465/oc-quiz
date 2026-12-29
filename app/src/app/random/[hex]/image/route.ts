import {createImageResponse} from "@/app/createImageResponse";

export async function GET(_request: Request, {params}: RouteContext<"/random/[hex]/image">) {
	const {hex} = await params;

	return createImageResponse("random", hex);
}
