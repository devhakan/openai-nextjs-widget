# Next.js Chat Widget

OpenAI Assistant API kullanarak çalışan, embed edilebilir chat widget'ı.

## Özellikler

- ✅ Script tag ile kolay embed
- ✅ OpenAI Assistant API entegrasyonu
- ✅ Thread bazlı konuşma yönetimi
- ✅ Rate limiting (soru limiti)
- ✅ Token bazlı kimlik doğrulama
- ✅ Modern ve responsive tasarım
- ✅ CORS desteği

## Kurulum

1. Bağımlılıkları yükleyin:
```bash
npm install
```

2. Environment değişkenlerini ayarlayın:
`.env.local` dosyası oluşturun:

```env
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_ASSISTANT_ID=asst_t6m3ABDoVppe67DpR3FxitTI
GPT_QUESTION_LIMIT=15
WIDGET_ALLOWED_TOKENS=token1,token2,token3
```

3. Development server'ı başlatın:
```bash
npm run dev
```

4. Production build:
```bash
npm run build
npm start
```

## Kullanım

### Widget'ı Embed Etme

Web sitenize aşağıdaki script tag'ini ekleyin:

```html
<script 
  src="https://yourdomain.com/widget.js"
  data-api-endpoint="https://yourdomain.com/api/chat"
  data-token="your-token-here"
  data-widget-url="https://yourdomain.com/widget">
</script>
```

### Parametreler

- `data-api-endpoint`: API endpoint URL'i (varsayılan: `/api/chat`)
- `data-token`: Widget token'ı (kimlik doğrulama için)
- `data-widget-url`: Widget sayfasının URL'i (varsayılan: `/widget`)

### API Endpoints

#### POST `/api/chat/send`
Mesaj gönderme

**Headers:**
```
Authorization: Bearer {token}
Content-Type: application/json
```

**Body:**
```json
{
  "message": "Merhaba!"
}
```

**Response:**
```json
{
  "run_id": "run_xxx",
  "message": "Run işlemi başarıyla başlatıldı."
}
```

#### GET `/api/chat/status?run_id={runId}`
Run durumu kontrolü

**Headers:**
```
Authorization: Bearer {token}
```

**Response:**
```json
{
  "status": "completed",
  "result": { ... }
}
```

#### GET `/api/chat/messages`
Mesajları alma

**Headers:**
```
Authorization: Bearer {token}
```

**Response:**
```json
{
  "data": [
    {
      "id": "msg_xxx",
      "role": "user",
      "content": [...],
      "created_at": 1234567890
    }
  ]
}
```

## Rate Limiting

Widget, PHP örneğindeki gibi rate limiting kullanır:
- Varsayılan soru limiti: 15
- Limit aşıldığında 1 saat bekleme süresi
- `GPT_QUESTION_LIMIT` environment değişkeni ile ayarlanabilir

## Güvenlik

- Token bazlı kimlik doğrulama
- `WIDGET_ALLOWED_TOKENS` ile izin verilen token'ları belirleyebilirsiniz
- CORS ayarları `next.config.ts` içinde yapılandırılmıştır

## Geliştirme

### Proje Yapısı

```
/widget
├── app/
│   ├── api/chat/        # API routes
│   └── widget/           # Widget sayfası
├── components/           # React component'leri
├── lib/                  # Utility fonksiyonları
└── public/               # Static dosyalar (widget.js)
```

## Lisans

MIT
