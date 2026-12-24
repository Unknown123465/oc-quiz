import {PrismaClient} from "./generated/client";
import {PrismaMariaDb} from "@prisma/adapter-mariadb";

/* 운영 DB의 max_connections 46을 프로젝트 OC와 나눠 쓴다. Vercel은 함수 인스턴스마다
   풀을 따로 만들므로, 드라이버 기본값(10) 대신 OC와 같은 5로 줄인다. */
const CONNECTION_LIMIT: number = 5;

/* 운영 DB(Aiven)는 TLS가 필수라 CA 인증서로 서버를 검증한다.
   로컬 MySQL은 TLS를 쓰지 않으므로 CA 환경 변수가 없으면 TLS 없이 연결한다. */
const caCert: string | undefined = process.env.DATABASE_CA_CERT;

const db = new PrismaClient({
	adapter: new PrismaMariaDb({
		host: process.env.DATABASE_HOST,
		port: process.env.DATABASE_PORT ? Number(process.env.DATABASE_PORT) : 3306,
		user: process.env.DATABASE_USER,
		database: process.env.DATABASE_NAME,
		password: process.env.DATABASE_PASSWORD,
		connectionLimit: CONNECTION_LIMIT,
		ssl: caCert ? {ca: caCert, rejectUnauthorized: true} : undefined,
		allowPublicKeyRetrieval: !caCert,
	}),
});

export default db;
