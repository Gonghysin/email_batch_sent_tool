#!/usr/bin/env node
/**
 * ===== 邮件发送工具 - n8n 版本 =====
 * 支持发送 Markdown 文件内容
 * 
 * 使用方法：
 * 1. 在 n8n 中创建一个 "Code" 节点
 * 2. 将下面的代码复制到节点中
 * 3. 确保输入数据包含必要的字段
 */

// ===== 方案1: 使用 nodemailer (推荐) =====
// 需要在 n8n 中安装 nodemailer 和 markdown-it

const nodemailer = require('nodemailer');
const MarkdownIt = require('markdown-it');

async function sendMarkdownEmailWithNodemailer(config) {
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
        const md = new MarkdownIt({
            html: true,
            linkify: true,
            typographer: true
        });

        const htmlContent = md.render(markdownContent);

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

        const transporter = nodemailer.createTransport(transportConfig);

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


// ===== 方案2: 简化版 Markdown 转 HTML (不需要外部库) =====

function simpleMarkdownToHtml(markdown) {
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
    html = html.replace(/!\[([^\]]*)\]\(([^\)]+)\)/gim, '<img src="$2" alt="$1" />');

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

async function sendMarkdownEmailSimple(config) {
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

    const https = require('https');
    const http = require('http');

    return new Promise((resolve, reject) => {
        try {
            // 简单的 Markdown 转 HTML
            const htmlContent = simpleMarkdownToHtml(markdownContent);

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

            // 使用原生模块发送邮件需要更复杂的实现
            // 建议使用 nodemailer
            console.log('⚠️  简化版建议使用 nodemailer 方案');

            resolve({
                success: false,
                error: '简化版需要使用 nodemailer，请使用方案1',
                htmlContent: htmlTemplate
            });

        } catch (error) {
            reject({
                success: false,
                error: error.message
            });
        }
    });
}


// ===== n8n 工作流主代码 =====
// 将此部分复制到 n8n 的 Code 节点中

const results = [];

for (const item of $input.all()) {
    // 从输入项中获取配置
    const config = {
        senderEmail: item.json.senderEmail || "u202414049@hust.edu.cn",
        senderPassword: item.json.senderPassword || "mailGhx./@20060831",
        smtpServer: item.json.smtpServer || "mail.hust.edu.cn",
        smtpPort: item.json.smtpPort || 25,
        markdownContent: item.json.markdownContent || item.json.content || "",
        targetEmail: item.json.targetEmail || item.json.email,
        subject: item.json.subject || "邮件通知",
        useTls: item.json.useTls !== undefined ? item.json.useTls : false,
        useSsl: item.json.useSsl !== undefined ? item.json.useSsl : false
    };

    // 发送邮件
    const result = await sendMarkdownEmailWithNodemailer(config);

    // 将结果添加到原有数据中
    item.json.emailResult = result;
    item.json.emailSent = result.success;
    item.json.emailError = result.error || null;
    item.json.emailMessageId = result.messageId || null;

    results.push(item);
}

return results;

