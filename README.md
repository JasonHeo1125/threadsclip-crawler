# ThreadClip Crawler

Threads 게시물 크롤링 API 서버

## Oracle 서버 배포 방법

### 1. 서버 접속
```bash
ssh ubuntu@<your-oracle-ip>
```

### 2. Node.js 설치 (ARM64)
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### 3. Puppeteer 의존성 설치
```bash
sudo apt-get install -y \
  chromium-browser \
  libx11-xcb1 \
  libxcomposite1 \
  libxdamage1 \
  libxrandr2 \
  libgbm1 \
  libasound2 \
  libpangocairo-1.0-0 \
  libatk1.0-0 \
  libatk-bridge2.0-0 \
  libcups2 \
  libnss3 \
  libxss1
```

### 4. 프로젝트 클론
```bash
git clone https://github.com/JasonHeo1125/threadsclip-crawler.git
cd threadsclip-crawler
```

### 5. 의존성 설치
```bash
npm install
```

### 6. 환경변수 설정
```bash
export CRAWLER_API_KEY="your-secure-api-key-here"
export PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
export PORT=3001
```

### 7. PM2로 실행 (프로세스 관리)
```bash
sudo npm install -g pm2
pm2 start server.js --name threadsclip-crawler
pm2 save
pm2 startup
```

### 8. 방화벽 설정
Oracle Cloud Console에서:
- VCN > Security Lists > Ingress Rules
- 포트 3001 허용 (0.0.0.0/0)

## API 사용법

### Health Check
```bash
curl http://<your-oracle-ip>:3001/health
```

### Scrape
```bash
curl -X POST http://<your-oracle-ip>:3001/scrape \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-secure-api-key-here" \
  -d '{"url": "https://www.threads.net/@threads/post/xxx"}'
```

## 응답 예시
```json
{
  "success": true,
  "data": {
    "content_snippet": "게시물 본문 내용...",
    "image_url": "https://...",
    "author_name": "Author Name",
    "author_username": "username",
    "original_url": "https://..."
  }
}
```
