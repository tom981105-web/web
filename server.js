require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { google } = require('googleapis');
const stream = require('stream');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// 정적 파일 서비스 우선순위 설정
app.use(express.static(path.resolve(__dirname)));
app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));

// 헬스체크용 (서비스 정상 여부 확인)
app.get('/health', (req, res) => res.send('OK'));

// 루트 접속 시 index.html 명시적 서빙
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// Multer 설정 (메모리에 파일 저장)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

// JSON Local Database 구현 (동기화)
const DB_FILE = path.join(__dirname, 'database.json');

if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({}));
}
let db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));

// 전체 DB 데이터 내려주기 (초기 접속 시 항상 최신 파일 읽기)
app.get('/api/sync', (req, res) => {
    try {
        const currentData = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        db = currentData; // 메모리 갱신
        res.json(db);
    } catch (e) {
        res.json(db); // 에러 시 기존 메모리 데이터 전송
    }
});

// 개별 데이터 갱신 (클라이언트 localStorage 연동)
app.post('/api/sync', (req, res) => {
    const { key, value } = req.body;
    if (key) {
        if (value === null) {
            delete db[key];
        } else {
            db[key] = value;
        }
        fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
    }
    res.json({ success: true });
});

// Google Drive API 인증 설정
// 사용자 폴더의 credentials.json을 이용해 인증
const KEYFILEPATH = './credentials.json';
const SCOPES = ['https://www.googleapis.com/auth/drive.file'];

const auth = new google.auth.GoogleAuth({
    keyFile: KEYFILEPATH,
    scopes: SCOPES,
});
const drive = google.drive({ version: 'v3', auth });

// 파일 업로드 API 엔드포인트
app.post('/api/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: '파일이 없습니다.' });
        }

        // Buffer를 Stream으로 변환
        const bufferStream = new stream.PassThrough();
        bufferStream.end(req.file.buffer);

        // TODO: 관리자님의 구글 드라이브 업로드 대상 '폴더 ID'를 여기에 입력해야 합니다.
        // 현재는 루트에 저장됩니다. (또는 .env에서 가져오도록 설정)
        const FOLDER_ID = process.env.DRIVE_FOLDER_ID || null;
        const fileMetadata = {
            name: `${Date.now()}_${req.file.originalname}`,
            parents: FOLDER_ID ? [FOLDER_ID] : []
        };
        const media = {
            mimeType: req.file.mimetype,
            body: bufferStream,
        };

        const response = await drive.files.create({
            requestBody: fileMetadata,
            media: media,
            fields: 'id, webViewLink, webContentLink',
            supportsAllDrives: true, // 공유 드라이브 및 공유 폴더 권한 확장
        });

        // 파일 권한을 누구나 볼 수 있도록 공개 설정 (웹 사이트에서 보여주기 위해 필수)
        await drive.permissions.create({
            fileId: response.data.id,
            requestBody: {
                role: 'reader',
                type: 'anyone',
            },
        });

        // 업로드 성공 및 링크 반환
        res.json({
            success: true,
            fileId: response.data.id,
            url: response.data.webContentLink // 직접 다운로드 형태
        });

    } catch (error) {
        console.error('드라이브 업로드 에러:', error);
        
        // --- 로컬 백업 로직 (구글 드라이브 실패 시에도 사이트를 쓸 수 있게 함) ---
        try {
            const localFileName = `${Date.now()}_${req.file.originalname}`;
            const localPath = path.join(__dirname, 'uploads', localFileName);
            fs.writeFileSync(localPath, req.file.buffer);
            
            console.log('로컬 서버에 백업 저장 성공:', localFileName);
            res.json({
                success: true,
                localBackup: true,
                url: `/uploads/${localFileName}` // 상대 경로로 변경 (Render/로컬 공용)
            });
        } catch (localError) {
            console.error('로컬 저장도 실패:', localError);
            res.status(500).json({ error: '서버 업로드 중 오류가 발생했습니다.' });
        }
    }
});

// 서버 실행
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`서버가 포트 ${PORT} 에서 정상적으로 실행 중입니다!`);
    console.log(`Google Drive 폴더 ID: ${process.env.DRIVE_FOLDER_ID || '설정되지 않음'}`);
    console.log('Google Drive 업로드 대기 중...');
});
