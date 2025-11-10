// ===== n8n HTTP 解决方案 =====
// 使用 HTTP Request 节点调用外部邮件服务

// 方案1: 使用 SendGrid API
const sendGridConfig = {
    method: 'POST',
    url: 'https://api.sendgrid.com/v3/mail/send',
    headers: {
        'Authorization': 'Bearer YOUR_SENDGRID_API_KEY',
        'Content-Type': 'application/json'
    },
    body: {
        personalizations: [{
            to: [{ email: '{{ $json.targetEmail }}' }],
            subject: '{{ $json.subject }}'
        }],
        from: { email: '{{ $json.senderEmail }}' },
        content: [
            {
                type: 'text/plain',
                value: '{{ $json.markdownContent }}'
            },
            {
                type: 'text/html',
                value: '{{ $json.htmlContent }}'
            }
        ]
    }
};

// 方案2: 使用 Mailgun API
const mailgunConfig = {
    method: 'POST',
    url: 'https://api.mailgun.net/v3/YOUR_DOMAIN/messages',
    auth: {
        username: 'api',
        password: 'YOUR_MAILGUN_API_KEY'
    },
    form: {
        from: '{{ $json.senderEmail }}',
        to: '{{ $json.targetEmail }}',
        subject: '{{ $json.subject }}',
        text: '{{ $json.markdownContent }}',
        html: '{{ $json.htmlContent }}'
    }
};

// 方案3: 使用本地邮件服务
const localEmailService = {
    method: 'POST',
    url: 'http://localhost:3000/send-email',
    headers: {
        'Content-Type': 'application/json'
    },
    body: {
        senderEmail: '{{ $json.senderEmail }}',
        senderPassword: '{{ $json.senderPassword }}',
        smtpServer: '{{ $json.smtpServer }}',
        smtpPort: '{{ $json.smtpPort }}',
        markdownContent: '{{ $json.markdownContent }}',
        targetEmail: '{{ $json.targetEmail }}',
        subject: '{{ $json.subject }}',
        useTls: '{{ $json.useTls }}',
        useSsl: '{{ $json.useSsl }}'
    }
};

