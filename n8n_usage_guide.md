# n8n 邮件发送工具使用指南

## 概述
这个工具允许你在 n8n 工作流中发送 Markdown 格式的邮件，支持 HTML 渲染和多种 SMTP 配置。

## 安装依赖

在 n8n 中，你需要安装以下 npm 包：

```bash
npm install nodemailer markdown-it
```

## 使用方法

### 1. 创建 n8n 工作流

1. 在 n8n 中创建一个新的工作流
2. 添加一个 "Code" 节点
3. 将下面的代码复制到 Code 节点中

### 2. 输入数据格式

你的输入数据应该包含以下字段：

```json
{
  "senderEmail": "your-email@example.com",
  "senderPassword": "your-password",
  "smtpServer": "smtp.example.com",
  "smtpPort": 587,
  "markdownContent": "# 标题\n\n这是 **粗体** 文本",
  "targetEmail": "recipient@example.com",
  "subject": "邮件主题",
  "useTls": true,
  "useSsl": false
}
```

### 3. 完整代码

```javascript
// ===== n8n 邮件发送工具 =====
const nodemailer = require('nodemailer');
const MarkdownIt = require('markdown-it');

// 初始化 Markdown 解析器
const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true
});

// 发送 Markdown 邮件函数
async function sendMarkdownEmail(config) {
    const {
        senderEmail,
        senderPassword,
        smtpServer,
        smtpPort,
        markdownContent,
        targetEmail,
        subject = '邮件通知',
        useTls = true,
        useSsl = false
    } = config;

    try {
        // 将 Markdown 转换为 HTML
        const htmlContent = md.render(markdownContent);

        // 创建 HTML 邮件模板
        const htmlTemplate = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <style>
                body {
                    font-family: 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
                    line-height: 1.6;
                    color: #333;
                    max-width: 800px;
                    margin: 0 auto;
                    padding: 20px;
                }
                h1, h2, h3, h4, h5, h6 {
                    color: #2c3e50;
                    margin-top: 30px;
                    margin-bottom: 15px;
                }
                h1 {
                    border-bottom: 2px solid #3498db;
                    padding-bottom: 10px;
                }
                code {
                    background-color: #f4f4f4;
                    padding: 2px 4px;
                    border-radius: 3px;
                    font-family: 'Courier New', monospace;
                }
                pre {
                    background-color: #f8f8f8;
                    border: 1px solid #ddd;
                    border-radius: 5px;
                    padding: 15px;
                    overflow-x: auto;
                }
                pre code {
                    background-color: transparent;
                    padding: 0;
                }
                blockquote {
                    border-left: 4px solid #3498db;
                    margin: 0;
                    padding-left: 20px;
                    color: #666;
                }
                table {
                    border-collapse: collapse;
                    width: 100%;
                    margin: 20px 0;
                }
                th, td {
                    border: 1px solid #ddd;
                    padding: 12px;
                    text-align: left;
                }
                th {
                    background-color: #f2f2f2;
                    font-weight: bold;
                }
                a {
                    color: #3498db;
                    text-decoration: none;
                }
                a:hover {
                    text-decoration: underline;
                }
            </style>
        </head>
        <body>
            ${htmlContent}
        </body>
        </html>
        `;

        // 配置 SMTP 传输器
        let transportConfig = {
            host: smtpServer,
            port: smtpPort,
            secure: useSsl, // true 表示使用 SSL (端口 465)
            auth: {
                user: senderEmail,
                pass: senderPassword
            },
            // 忽略证书验证（某些企业邮箱可能需要）
            tls: {
                rejectUnauthorized: false
            }
        };

        // 如果使用 TLS 但不使用 SSL
        if (useTls && !useSsl) {
            transportConfig.secure = false;
            transportConfig.requireTLS = true;
        }

        // 创建传输器
        const transporter = nodemailer.createTransporter(transportConfig);

        // 配置邮件选项
        const mailOptions = {
            from: senderEmail,
            to: targetEmail,
            subject: subject,
            text: markdownContent,  // 纯文本版本
            html: htmlTemplate      // HTML 版本
        };

        // 发送邮件
        console.log(`📧 正在连接到SMTP服务器: ${smtpServer}:${smtpPort}`);
        console.log(`🔧 使用SSL: ${useSsl}, 使用TLS: ${useTls}`);
        console.log(`📤 正在发送邮件到: ${targetEmail}`);

        const info = await transporter.sendMail(mailOptions);

        console.log('✅ 邮件发送成功！');
        console.log('MessageID:', info.messageId);

        return {
            success: true,
            messageId: info.messageId,
            response: info.response,
            targetEmail: targetEmail,
            subject: subject
        };

    } catch (error) {
        console.error('❌ 发送邮件时发生错误:', error.message);
        return {
            success: false,
            error: error.message,
            errorType: error.code || 'UNKNOWN_ERROR',
            targetEmail: targetEmail
        };
    }
}

// ===== n8n 工作流主代码 =====
const results = [];

for (const item of $input.all()) {
    // 从输入项中获取配置
    const config = {
        senderEmail: item.json.senderEmail || "u202414049@hust.edu.cn",
        senderPassword: item.json.senderPassword || "your_password_here",
        smtpServer: item.json.smtpServer || "mail.hust.edu.cn",
        smtpPort: item.json.smtpPort || 25,
        markdownContent: item.json.markdownContent || item.json.content || "",
        targetEmail: item.json.targetEmail || item.json.email,
        subject: item.json.subject || "邮件通知",
        useTls: item.json.useTls !== undefined ? item.json.useTls : false,
        useSsl: item.json.useSsl !== undefined ? item.json.useSsl : false
    };

    // 发送邮件
    const result = await sendMarkdownEmail(config);

    // 将结果添加到原有数据中
    item.json.emailResult = result;
    item.json.emailSent = result.success;
    item.json.emailError = result.error || null;
    item.json.emailMessageId = result.messageId || null;

    results.push(item);
}

return results;
```

## 常见邮箱配置

### 华中科技大学邮箱
```json
{
  "smtpServer": "mail.hust.edu.cn",
  "smtpPort": 25,
  "useTls": false,
  "useSsl": false
}
```

### Gmail
```json
{
  "smtpServer": "smtp.gmail.com",
  "smtpPort": 587,
  "useTls": true,
  "useSsl": false
}
```

### 163邮箱
```json
{
  "smtpServer": "smtp.163.com",
  "smtpPort": 465,
  "useTls": false,
  "useSsl": true
}
```

## 测试示例

### 输入数据示例
```json
{
  "senderEmail": "u202414049@hust.edu.cn",
  "senderPassword": "your_password",
  "smtpServer": "mail.hust.edu.cn",
  "smtpPort": 25,
  "markdownContent": "# 重要通知\n\n这是一封**重要**的邮件通知。\n\n## 主要内容\n\n- 项目更新\n- 会议安排\n- 截止日期\n\n请及时查看！",
  "targetEmail": "recipient@example.com",
  "subject": "重要通知",
  "useTls": false,
  "useSsl": false
}
```

### 输出结果示例
```json
{
  "emailResult": {
    "success": true,
    "messageId": "<message-id>",
    "response": "250 Message accepted",
    "targetEmail": "recipient@example.com",
    "subject": "重要通知"
  },
  "emailSent": true,
  "emailError": null,
  "emailMessageId": "<message-id>"
}
```

## 故障排除

1. **认证失败**: 检查邮箱地址和密码是否正确
2. **连接失败**: 检查 SMTP 服务器地址和端口
3. **SSL/TLS 错误**: 尝试不同的加密设置
4. **依赖包缺失**: 确保安装了 nodemailer 和 markdown-it

## 注意事项

- 某些邮箱服务商需要应用专用密码而不是登录密码
- 企业邮箱可能有特殊的 SMTP 配置要求
- 建议在生产环境中使用环境变量存储敏感信息
