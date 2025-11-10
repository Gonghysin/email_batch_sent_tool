// ===== n8n 简化版邮件发送工具 =====
// 不需要安装额外依赖，使用 n8n 内置模块

// 简单的 Markdown 转 HTML 函数
function markdownToHtml(markdown) {
    let html = markdown;

    // 标题
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

    // 粗体
    html = html.replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>');
    html = html.replace(/__(.*?)__/gim, '<strong>$1</strong>');

    // 斜体
    html = html.replace(/\*(.*?)\*/gim, '<em>$1</em>');
    html = html.replace(/_(.*?)_/gim, '<em>$1</em>');

    // 链接
    html = html.replace(/\[([^\]]+)\]\(([^\)]+)\)/gim, '<a href="$2">$1</a>');

    // 图片
    html = html.replace(/!\[([^\]]*)\]\(([^\)]+)\)/gim, '<img src="$2" alt="$1" style="max-width: 100%;" />');

    // 行内代码
    html = html.replace(/`([^`]+)`/gim, '<code>$1</code>');

    // 代码块
    html = html.replace(/```([^`]+)```/gim, '<pre><code>$1</code></pre>');

    // 引用
    html = html.replace(/^\> (.*$)/gim, '<blockquote>$1</blockquote>');

    // 无序列表
    html = html.replace(/^\* (.*$)/gim, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

    // 有序列表
    html = html.replace(/^\d+\. (.*$)/gim, '<li>$1</li>');

    // 段落和换行
    html = html.replace(/\n\n/gim, '</p><p>');
    html = html.replace(/\n/gim, '<br>');

    return '<p>' + html + '</p>';
}

// 创建 HTML 邮件模板
function createEmailTemplate(htmlContent) {
    return `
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
}

// ===== n8n 工作流主代码 =====
// 将此代码复制到 n8n 的 Code 节点中

const results = [];

for (const item of $input.all()) {
    try {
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

        // 将 Markdown 转换为 HTML
        const htmlContent = markdownToHtml(config.markdownContent);
        const htmlTemplate = createEmailTemplate(htmlContent);

        // 使用 n8n 的 HTTP 请求发送邮件（通过第三方邮件服务）
        // 这里提供一个示例，实际使用时需要根据你的邮件服务商调整
        
        // 方案1: 使用 SendGrid API
        if (config.emailService === 'sendgrid') {
            const sendGridResponse = await $http.request({
                method: 'POST',
                url: 'https://api.sendgrid.com/v3/mail/send',
                headers: {
                    'Authorization': `Bearer ${config.sendGridApiKey}`,
                    'Content-Type': 'application/json'
                },
                body: {
                    personalizations: [{
                        to: [{ email: config.targetEmail }],
                        subject: config.subject
                    }],
                    from: { email: config.senderEmail },
                    content: [
                        {
                            type: 'text/plain',
                            value: config.markdownContent
                        },
                        {
                            type: 'text/html',
                            value: htmlTemplate
                        }
                    ]
                }
            });

            item.json.emailResult = {
                success: sendGridResponse.statusCode === 202,
                service: 'sendgrid',
                statusCode: sendGridResponse.statusCode,
                response: sendGridResponse.body
            };
        }
        // 方案2: 使用 Mailgun API
        else if (config.emailService === 'mailgun') {
            const mailgunResponse = await $http.request({
                method: 'POST',
                url: `https://api.mailgun.net/v3/${config.mailgunDomain}/messages`,
                auth: {
                    username: 'api',
                    password: config.mailgunApiKey
                },
                form: {
                    from: config.senderEmail,
                    to: config.targetEmail,
                    subject: config.subject,
                    text: config.markdownContent,
                    html: htmlTemplate
                }
            });

            item.json.emailResult = {
                success: mailgunResponse.statusCode === 200,
                service: 'mailgun',
                statusCode: mailgunResponse.statusCode,
                response: mailgunResponse.body
            };
        }
        // 方案3: 使用 SMTP（需要 nodemailer）
        else {
            // 这里需要 nodemailer，如果没有安装会报错
            const nodemailer = require('nodemailer');
            
            let transportConfig = {
                host: config.smtpServer,
                port: config.smtpPort,
                secure: config.useSsl,
                auth: {
                    user: config.senderEmail,
                    pass: config.senderPassword
                },
                tls: {
                    rejectUnauthorized: false
                }
            };

            if (config.useTls && !config.useSsl) {
                transportConfig.secure = false;
                transportConfig.requireTLS = true;
            }

            const transporter = nodemailer.createTransporter(transportConfig);

            const mailOptions = {
                from: config.senderEmail,
                to: config.targetEmail,
                subject: config.subject,
                text: config.markdownContent,
                html: htmlTemplate
            };

            const info = await transporter.sendMail(mailOptions);

            item.json.emailResult = {
                success: true,
                service: 'smtp',
                messageId: info.messageId,
                response: info.response
            };
        }

        item.json.emailSent = item.json.emailResult.success;
        item.json.emailError = item.json.emailResult.success ? null : item.json.emailResult.response;
        item.json.htmlContent = htmlTemplate;

    } catch (error) {
        item.json.emailResult = {
            success: false,
            error: error.message,
            errorType: error.code || 'UNKNOWN_ERROR'
        };
        item.json.emailSent = false;
        item.json.emailError = error.message;
    }

    results.push(item);
}

return results;
