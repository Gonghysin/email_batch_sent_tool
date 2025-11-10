// ===== n8n 邮件发送工具 - 完整工作版本 =====
// 使用已安装的 nodemailer 和 markdown-it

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
            subject: subject,
            htmlContent: htmlTemplate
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
    item.json.htmlContent = result.htmlContent || null;

    results.push(item);
}

return results;
