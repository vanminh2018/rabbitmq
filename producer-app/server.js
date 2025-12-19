const express = require('express');
const amqp = require('amqplib');

const app = express();

// 1. INPUT VALIDATION: Thêm giới hạn payload 10mb để tránh crash server vì cục JSON quá to
app.use(express.json({ limit: '10mb' }));

// Cấu hình
const PORT = process.env.PORT || 3000;
const RABBIT_HOST = process.env.RABBIT_HOST || 'rabbitmq';
const RABBIT_USER = process.env.RABBIT_USER || 'admin';
const RABBIT_PASS = process.env.RABBIT_PASS || 'password';
const RABBIT_PORT = process.env.RABBIT_PORT || 5672;

const RABBITMQ_URL = `amqp://${RABBIT_USER}:${RABBIT_PASS}@${RABBIT_HOST}:${RABBIT_PORT}`;
const ALLOWED_QUEUES = (process.env.ALLOWED_QUEUES || 'ai_tasks,email_tasks').split(',');

let channel;
// 2. CHANNEL STATE TRACKING: Quản lý trạng thái kết nối chặt chẽ hơn
let channelState = 'disconnected';

async function connectRabbit() {
    try {
        console.log(`⌛ Connecting to RabbitMQ at ${RABBIT_HOST}...`);
        const connection = await amqp.connect(RABBITMQ_URL);

        // Handle connection events
        connection.on('error', (err) => {
            console.error('❌ Connection error:', err.message);
            channelState = 'disconnected';
            setTimeout(connectRabbit, 5000);
        });

        connection.on('close', () => {
            console.error('⚠️ Connection closed, retrying...');
            channelState = 'disconnected';
            setTimeout(connectRabbit, 5000);
        });

        channel = await connection.createChannel();

        // Handle channel specific events
        channel.on('error', (err) => {
            console.error('❌ Channel error:', err.message);
            channelState = 'disconnected';
        });

        channel.on('close', () => {
            console.log('⚠️ Channel closed');
            channelState = 'disconnected';
        });

        channelState = 'connected'; // Đánh dấu sẵn sàng
        console.log('✅ Connected to RabbitMQ & Channel Ready');

    } catch (error) {
        console.error('❌ Init Error:', error.message);
        channelState = 'disconnected';
        setTimeout(connectRabbit, 5000);
    }
}

// Hàm helper kiểm tra trạng thái
function isChannelReady() {
    return channel && channelState === 'connected';
}

connectRabbit();

app.post('/api/:queue_name', async (req, res) => {
    const queueName = req.params.queue_name;
    const payload = req.body;

    // 2.1 Kiểm tra channel state trước khi xử lý
    if (!isChannelReady()) {
        return res.status(503).json({
            error: 'Service Unavailable',
            message: 'Connection to Queue is establishing...'
        });
    }

    if (!ALLOWED_QUEUES.includes(queueName)) {
        return res.status(400).json({ error: 'Invalid Queue Name' });
    }

    try {
        // Đảm bảo queue tồn tại (Idempotent)
        await channel.assertQueue(queueName, { durable: true });

        // 3. FIX SEND LOGIC:
        // Loại bỏ check boolean (if sent), chuyển sang logic "Fire & Forget" trả về 202 luôn.
        // Lưu ý: sendToQueue trong amqplib là sync, không cần await, nhưng để await cũng không sao.
        channel.sendToQueue(
            queueName,
            Buffer.from(JSON.stringify(payload)),
            { persistent: true }
        );

        // Trả kết quả ngay lập tức
        return res.status(202).json({
            status: 'queued',
            queue: queueName,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error(`❌ Send Error [${queueName}]:`, error);
        // Trường hợp lỗi socket hoặc channel chết đột ngột khi đang send
        return res.status(500).json({ error: 'Internal Queue Error' });
    }
});

app.listen(PORT, () => console.log(`🚀 Producer running on port ${PORT}`));
