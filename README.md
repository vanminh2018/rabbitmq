# RabbitMQ Docker Lab

Một môi trường phát triển RabbitMQ hoàn chỉnh với Producer API được xây dựng bằng Node.js và Express, được container hóa bằng Docker Compose.

## 🏗️ Kiến trúc

Project này bao gồm:

- **RabbitMQ Server**: RabbitMQ 4 với Management UI và Prometheus metrics
- **Producer API**: Node.js Express API để gửi message đến RabbitMQ queues
- **Cấu hình tối ưu**: Resource limits, health checks, và persistence

## 📋 Yêu cầu

- Docker
- Docker Compose

## 🚀 Quick Start

1. Clone repository:

```bash
git clone <repository-url>
cd rabbitmq
```

2. Tạo file .env từ file mẫu:

```bash
cp .env.example .env
```

_Chỉnh sửa file .env nếu cần thay đổi cấu hình_

3. Khởi động môi trường:

```bash
docker compose up -d
```

4. Kiểm tra trạng thái:

```bash
docker compose ps
```

## 📊 Môi trường phát triển

### RabbitMQ Management UI

Truy cập tại: http://localhost:15672

- Username: `admin`
- Password: `ComplexPassword123!`

### Producer API

- Endpoint: http://localhost:3000
- Health check: Tự động kết nối lại khi mất kết nối

## 🔧 Cấu hình

### Biến môi trường

Project sử dụng file `.env` để cấu hình các biến môi trường. File này được tạo từ file mẫu `.env.example`:

```bash
# Tạo file .env từ file mẫu
cp .env.example .env
```

Nội dung file `.env.example`:

```bash
# RabbitMQ Configuration
RABBIT_USER=admin
RABBIT_PASS=ComplexPassword123!

# Queue Configuration
ALLOWED_QUEUES=ai_tasks,email_tasks
```

**Lưu ý:** Không commit file `.env` vào version control, chỉ giữ lại file `.env.example`.

### Port mapping

- `5672`: AMQP protocol (kết nối ứng dụng)
- `15672`: Management UI
- `15692`: Prometheus metrics
- `3000`: Producer API

## 📡 API Usage

### Gửi message đến queue

```bash
curl -X POST http://localhost:3000/api/ai_tasks \
  -H "Content-Type: application/json" \
  -d '{
    "task": "process_image",
    "data": {
      "image_url": "https://example.com/image.jpg",
      "parameters": {"quality": "high"}
    }
  }'
```

### Response mẫu

```json
{
  "status": "queued",
  "queue": "ai_tasks",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

### Queues được phép

- `ai_tasks`
- `email_tasks`

## 🛠️ Tính năng

### RabbitMQ Server

- **Persistence**: Dữ liệu được lưu trữ tại `/docker/rabbitmq/data`
- **Management UI**: Giao diện quản lý trực quan
- **Prometheus Metrics**: Monitoring sẵn sàng
- **Security**: Tắt guest user từ mạng ngoài
- **Resource Limits**: Giới hạn 2GB RAM, 2 CPU cores

### Producer API

- **Auto-reconnection**: Tự động kết nối lại khi mất kết nối
- **Health checks**: Kiểm tra trạng thái kết nối trước khi gửi message
- **Input validation**: Giới hạn payload 10MB
- **Queue validation**: Chỉ cho phép gửi đến queues được cấu hình
- **Error handling**: Xử lý lỗi và retry logic

## 🔍 Monitoring

### Health Checks

- RabbitMQ: `rabbitmq-diagnostics -q ping` (30s interval)
- Producer API: Tự động kiểm tra trạng thái channel

### Metrics

- Prometheus metrics available tại port 15692
- Resource limits được cấu hình để tránh OOM

## 📁 Cấu trúc project

```
rabbitmq/
├── docker-compose.yml         # Docker Compose configuration
├── .env                        # Environment variables (tạo từ .env.example)
├── .env.example               # Environment variables template
├── config/
│   ├── rabbitmq.conf          # RabbitMQ server configuration
│   └── enabled_plugins        # Enabled RabbitMQ plugins
└── producer-app/
    ├── Dockerfile             # Node.js app container
    ├── package.json           # Node.js dependencies
    └── server.js              # Express API server
```

## 🔒 Security

- RabbitMQ user/password được cấu hình qua environment variables
- Guest user chỉ được phép từ localhost
- Resource limits để prevent DoS
- Input validation trên API endpoints

## 🛠️ Development

### Xem logs

```bash
# RabbitMQ logs
docker compose logs -f rabbitmq

# Producer API logs
docker compose logs -f producer-api
```

### Restart services

```bash
# Restart tất cả
docker compose restart

# Restart specific service
docker compose restart rabbitmq
```

### Scale producer

```bash
docker compose up -d --scale producer-api=3
```

## 📝 Tùy chỉnh nâng cao

### Thêm queue mới

1. Cập nhật `ALLOWED_QUEUES` trong `.env`
2. Restart producer service:

```bash
docker compose restart producer-api
```

### Thay đổi resource limits

Chỉnh sửa `deploy.resources` trong `docker compose.yml`:

```yaml
deploy:
  resources:
    limits:
      cpus: "2.0"
      memory: 2G
```

### Backup dữ liệu RabbitMQ

```bash
# Dừng RabbitMQ
docker compose stop rabbitmq

# Backup data directory
sudo cp -r /docker/rabbitmq/data /backup/rabbitmq-$(date +%Y%m%d)

# Khởi động lại
docker compose start rabbitmq
```

## 🐛 Troubleshooting

### Producer không kết nối được RabbitMQ

```bash
# Kiểm tra RabbitMQ status
docker compose exec rabbitmq rabbitmq-diagnostics status

# Kiểm tra network
docker compose exec producer-api ping rabbitmq
```

### Queue không nhận message

1. Kiểm tra queue tồn tại trong Management UI
2. Xác nhận queue name trong `ALLOWED_QUEUES`
3. Kiểm tra RabbitMQ memory/disk space

### Performance issues

1. Kiểm tra resource usage:

```bash
docker stats
```

2. Xem RabbitMQ metrics trong Management UI
3. Điều chỉnh resource limits nếu cần

## 📚 Tài liệu tham khảo

- [RabbitMQ Documentation](https://www.rabbitmq.com/documentation.html)
- [Docker Compose Reference](https://docs.docker.com/compose/compose-file/)
- [amqplib Node.js](https://www.npmjs.com/package/amqplib)

## 🤝 Contributing

1. Fork project
2. Create feature branch
3. Commit changes
4. Push to branch
5. Create Pull Request

## 📄 License

MIT License
