#!/usr/bin/env node
/**
 * n8n 邮件发送脚本 - 独立运行版本
 * 通过 Execute Command 节点调用
 */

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
            secure: useSsl,
            auth: {
                user: senderEmail,
                pass: senderPassword
            },
            tls: {
                rejectUnauthorized: false
            }
        };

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
            text: markdownContent,
            html: htmlTemplate
        };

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

// 主函数
async function main() {
    // 从命令行参数或环境变量获取配置
    const config = {
        senderEmail: process.env.SENDER_EMAIL || "u202414049@hust.edu.cn",
        senderPassword: process.env.SENDER_PASSWORD || "your_password",
        smtpServer: process.env.SMTP_SERVER || "mail.hust.edu.cn",
        smtpPort: parseInt(process.env.SMTP_PORT) || 25,
        markdownContent: process.env.MARKDOWN_CONTENT || "# 测试邮件\n\n这是一封测试邮件。",
        targetEmail: process.env.TARGET_EMAIL || "test@example.com",
        subject: process.env.SUBJECT || "测试邮件",
        useTls: process.env.USE_TLS === 'true' || false,
        useSsl: process.env.USE_SSL === 'true' || false
    };

    console.log('🚀 开始发送邮件...');
    const result = await sendMarkdownEmail(config);
    
    // 输出结果（n8n 会捕获这个输出）
    console.log('📊 发送结果:', JSON.stringify(result, null, 2));
    
    return result;
}

// 如果直接运行此脚本
if (require.main === module) {
    main().catch(console.error);
}

module.exports = { sendMarkdownEmail };
