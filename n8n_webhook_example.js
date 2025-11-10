// ===== n8n Webhook 示例 =====
// 这个示例展示如何通过 Webhook 接收数据并发送邮件

// 当 n8n 接收到 Webhook 请求时，使用此代码处理
const results = [];

for (const item of $input.all()) {
    try {
        // 从 Webhook 数据中提取信息
        const webhookData = item.json;
        
        // 邮件配置
        const emailConfig = {
            senderEmail: webhookData.senderEmail || "u202414049@hust.edu.cn",
            senderPassword: webhookData.senderPassword || "your_password",
            smtpServer: webhookData.smtpServer || "mail.hust.edu.cn",
            smtpPort: webhookData.smtpPort || 25,
            useTls: webhookData.useTls || false,
            useSsl: webhookData.useSsl || false
        };

        // 邮件内容
        const markdownContent = webhookData.markdownContent || webhookData.content || "";
        const targetEmail = webhookData.targetEmail || webhookData.email;
        const subject = webhookData.subject || "Webhook 邮件通知";

        // 简单的 Markdown 转 HTML
        function markdownToHtml(markdown) {
            let html = markdown;
            html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
            html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
            html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
            html = html.replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>');
            html = html.replace(/\*(.*?)\*/gim, '<em>$1</em>');
            html = html.replace(/`([^`]+)`/gim, '<code>$1</code>');
            html = html.replace(/```([^`]+)```/gim, '<pre><code>$1</code></pre>');
            html = html.replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>');
            html = html.replace(/^\* (.*$)/gim, '<li>$1</li>');
            html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
            html = html.replace(/\n\n/gim, '</p><p>');
            html = html.replace(/\n/gim, '<br>');
            return '<p>' + html + '</p>';
        }

        // 创建 HTML 模板
        const htmlContent = markdownToHtml(markdownContent);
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
                blockquote {
                    border-left: 4px solid #3498db;
                    margin: 0;
                    padding-left: 20px;
                    color: #666;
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

        // 使用 nodemailer 发送邮件
        const nodemailer = require('nodemailer');
        
        let transportConfig = {
            host: emailConfig.smtpServer,
            port: emailConfig.smtpPort,
            secure: emailConfig.useSsl,
            auth: {
                user: emailConfig.senderEmail,
                pass: emailConfig.senderPassword
            },
            tls: {
                rejectUnauthorized: false
            }
        };

        if (emailConfig.useTls && !emailConfig.useSsl) {
            transportConfig.secure = false;
            transportConfig.requireTLS = true;
        }

        const transporter = nodemailer.createTransporter(transportConfig);

        const mailOptions = {
            from: emailConfig.senderEmail,
            to: targetEmail,
            subject: subject,
            text: markdownContent,
            html: htmlTemplate
        };

        console.log(`📧 正在发送邮件到: ${targetEmail}`);
        const info = await transporter.sendMail(mailOptions);

        // 返回结果
        item.json.emailResult = {
            success: true,
            messageId: info.messageId,
            response: info.response,
            targetEmail: targetEmail,
            subject: subject,
            timestamp: new Date().toISOString()
        };

        item.json.emailSent = true;
        item.json.emailError = null;

    } catch (error) {
        console.error('❌ 发送邮件失败:', error.message);
        
        item.json.emailResult = {
            success: false,
            error: error.message,
            errorType: error.code || 'UNKNOWN_ERROR',
            timestamp: new Date().toISOString()
        };

        item.json.emailSent = false;
        item.json.emailError = error.message;
    }

    results.push(item);
}

return results;
