import {GetObjectCommand, S3Client, type GetObjectCommandOutput} from "@aws-sdk/client-s3";
import {getSignedUrl} from "@aws-sdk/s3-request-presigner";

type StreamingBlobPayloadOutputTypes = NonNullable<GetObjectCommandOutput["Body"]>;

/* 공개(0)는 커스텀 도메인으로 누구나 읽을 수 있는 버킷에, 일부 공개(1)와
   비공개(2)는 서명된 URL로만 열리는 버킷에 넣는다. 버킷을 물리적으로 나눠 두면
   공개 설정을 잘못 만져도 비공개 이미지가 링크만으로 새어 나가지 않는다. */
export const PUBLIC_MODE_PUBLIC = 0 as const;

/* 일부공개(1)는 링크를 아는 사람이면 누구나 열 수 있고, 비공개(2)만 올린 사람에게
   묶인다. 두 값이 같은 프라이빗 버킷을 쓰기 때문에 저장 위치만으로는 갈리지 않고,
   읽는 쪽에서 이 값을 보고 주인을 확인해야 실제로 구분된다. */
export const PUBLIC_MODE_PRIVATE = 2 as const;

/* 서명 구간이 끝난 뒤에도 서명 주소를 쓸 수 있게 추가 시간을 부여한다. */
const CHAR_IMAGE_URL_MAX_AGE = 600 as const;

/* 이 서명은 캐시에 들어가니 너무 짧게 잡지 말아야 하고, 브라우저 메모리/디스크 캐시에 오래 저장되어
   비공개로 바꾸거나 삭제한 뒤에도 브라우저에 이미지가 남지 않을 정도의 시간으로 잡으면 된다.
   브라우저가 페이지를 받은 뒤 이미지를 실제로 받아 가고 한두 번 새로고침해도 남을 만큼만 있으면 된다. */
const SIGNING_SECOND = 300 as const;

function r2Endpoint(): string {
	const accountId: string | undefined = process.env.R2_ACCOUNT_ID;

	return accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "";
}

function readEnv(name: string): string {
	const value: string | undefined = process.env[name];

	if (!value) {
		throw new Error(`환경 변수 ${name}이(가) 비어 있습니다.`);
	}

	return value;
}

export function r2(): S3Client {
	const endpoint: string = r2Endpoint();

	if (!endpoint) {
		throw new Error("환경 변수 R2_ACCOUNT_ID가 비어 있습니다.");
	}

	return new S3Client({
		/* R2에는 리전 개념이 없어 auto로 고정한다. */
		region: "auto",
		endpoint,
		/* 기본값인 가상 호스트 방식은 버킷 이름이 호스트 앞에 붙어 버킷마다 주소가
		   달라진다. 경로 방식으로 고정해야 CSP connect-src에 와일드카드 없이
		   호스트 한 줄만 적을 수 있다. */
		forcePathStyle: true,
		credentials: {
			accessKeyId: readEnv("R2_ACCESS_KEY_ID"),
			secretAccessKey: readEnv("R2_SECRET_ACCESS_KEY"),
		},
	});
}

export function charImageBucket(publicMode: number): string {
	return publicMode === PUBLIC_MODE_PUBLIC ? readEnv("R2_PUBLIC_BUCKET") : readEnv("R2_PRIVATE_BUCKET");
}

export function charImageKey(userId: string, imageName: string): string {
	return `characters/${userId}/${imageName}`;
}

export async function readCharImage(bucket: string, key: string): Promise<StreamingBlobPayloadOutputTypes> {
	const {Body: body} = await r2().send(
		new GetObjectCommand({
			Bucket: bucket,
			Key: key,
			ResponseCacheControl: `private, max-age=${SIGNING_SECOND}`,
		})
	);

	if (body) {
		return body;
	} else {
		throw new Error("이미지를 찾아오지 못했어요.");
	}
}

/* 공개 버킷은 커스텀 도메인이 붙어 있어 서명 없이 이 주소로 바로 열린다.
   readEnv를 거치는 이유는, 주소를 문자열로 이어 붙이는 자리라 환경 변수가 비어도
   "undefined/characters/..."라는 그럴듯한 주소가 조용히 만들어지기 때문이다. */
export function publicCharImageURL(key: string): string {
	return `${readEnv("R2_PUBLIC_URL")}/${key}`;
}

/* 일부공개(1), 비공개(2) 캐릭터의 이미지는 서명 없이는 열리지 않는 프라이빗 버킷에 있다.
	  프로필 둘러보기 등, 검색 및 필터로 인해 같은 이미지를 매번 불러와서 Class B 횟수가 쌓이는걸 막기위해 signingDate를 적용한다. */
export async function presignedCharImageURL(bucket: string, key: string): Promise<string> {
	const signingMillSecond: number = SIGNING_SECOND * 1000;
	const signingDate: Date = new Date(Math.floor(Date.now() / signingMillSecond) * signingMillSecond);

	const result: string = await getSignedUrl(
		r2(),
		new GetObjectCommand({
			Bucket: bucket,
			Key: key,
			ResponseCacheControl: `private, max-age=${SIGNING_SECOND}`,
		}),
		{
			signingDate,
			expiresIn: SIGNING_SECOND + CHAR_IMAGE_URL_MAX_AGE,
		}
	);

	return result;
}