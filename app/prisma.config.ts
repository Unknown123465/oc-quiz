import {defineConfig} from "@prisma/config";

/* datasource.url은 일부러 넣지 않는다. 클라이언트를 만드는 prisma generate에는 필요 없고,
   주소가 있으면 prisma db push나 migrate가 프로젝트 OC의 DB에 연결된다.
   이 저장소의 스키마에는 OC 테이블이 일부만 있어서, 그대로 push하면 나머지 테이블이 지워질 수 있다. */
export default defineConfig({
	schema: "./src/prisma/schema.prisma",
});
