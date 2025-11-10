#!/usr/bin/env node
/**
 * 本地邮件服务 - 供 n8n 调用
 * 运行: node local_email_service.js
 */

const express = require('express');
const nodemailer = require('nodemailer');
const MarkdownIt = require('markdown-it');

const app = express();
const port = 3000;

// 中间件
app.use(express.json());

// 初始化 Markdown 解析器
const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true
});

// 发送邮件函数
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

        console.log(`📧 正在发送邮件到: ${targetEmail}`);
        const info = await transporter.sendMail(mailOptions);

        return {
            success: true,
            messageId: info.messageId,
            response: info.response,
            targetEmail: targetEmail,
            subject: subject
        };

    } catch (error) {
        console.error('❌ 发送邮件失败:', error.message);
        return {
            success: false,
            error: error.message,
            errorType: error.code || 'UNKNOWN_ERROR',
            targetEmail: targetEmail
        };
    }
}

// API 端点
app.post('/send-email', async (req, res) => {
    try {
        const result = await sendMarkdownEmail(req.body);
        res.json(result);
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 健康检查端点
app.get('/health', (req, res) => {
    res.json({ status: 'OK', message: '邮件服务运行正常' });
});

// 启动服务
app.listen(port, () => {
    console.log(`🚀 邮件服务已启动: http://localhost:${port}`);
    console.log(`📧 发送邮件端点: POST http://localhost:${port}/send-email`);
    console.log(`❤️  健康检查端点: GET http://localhost:${port}/health`);
});

module.exports = app;

