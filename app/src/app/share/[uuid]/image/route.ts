import {createImageResponse} from "@/app/createImageResponse";

export async function GET(_request: Request, {params}: RouteContext<"/share/[uuid]/image">) {
	const {uuid} = await params;

	return createImageResponse("code", uuid);
}
