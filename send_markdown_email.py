#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
邮件发送工具 - 支持发送Markdown文件内容
"""

import smtplib
import ssl
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders
import markdown
import os
from pathlib import Path


def send_markdown_email(
    sender_email: str,
    sender_password: str,
    smtp_server: str,
    smtp_port: int,
    markdown_file_path: str,
    target_email: str,
    subject: str = "邮件通知",
    use_tls: bool = True,
    use_ssl: bool = False
) -> bool:
    """
    发送Markdown文件内容到指定邮箱
    
    参数:
    - sender_email: 发件人邮箱地址
    - sender_password: 发件人邮箱密码或应用专用密码
    - smtp_server: SMTP服务器地址
    - smtp_port: SMTP端口号
    - markdown_file_path: Markdown文件路径
    - target_email: 目标邮箱地址
    - subject: 邮件主题（可选，默认为"邮件通知"）
    - use_tls: 是否使用TLS加密（可选，默认为True）
    - use_ssl: 是否使用SSL加密（可选，默认为False，与TLS互斥）
    
    返回:
    - bool: 发送成功返回True，失败返回False
    """
    
    try:
        # 检查Markdown文件是否存在
        if not os.path.exists(markdown_file_path):
            print(f"❌ 错误: Markdown文件不存在: {markdown_file_path}")
            return False
        
        # 读取Markdown文件内容
        with open(markdown_file_path, 'r', encoding='utf-8') as file:
            markdown_content = file.read()
        
        # 将Markdown转换为HTML
        html_content = markdown.markdown(
            markdown_content,
            extensions=[
                'markdown.extensions.tables',      # 表格支持
                'markdown.extensions.fenced_code', # 代码块支持
                'markdown.extensions.codehilite',  # 代码高亮
                'markdown.extensions.toc',         # 目录支持
                'markdown.extensions.extra'        # 额外功能
            ]
        )
        
        # 创建HTML邮件模板
        html_template = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <style>
                body {{
                    font-family: 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
                    line-height: 1.6;
                    color: #333;
                    max-width: 800px;
                    margin: 0 auto;
                    padding: 20px;
                }}
                h1, h2, h3, h4, h5, h6 {{
                    color: #2c3e50;
                    margin-top: 30px;
                    margin-bottom: 15px;
                }}
                h1 {{
                    border-bottom: 2px solid #3498db;
                    padding-bottom: 10px;
                }}
                code {{
                    background-color: #f4f4f4;
                    padding: 2px 4px;
                    border-radius: 3px;
                    font-family: 'Courier New', monospace;
                }}
                pre {{
                    background-color: #f8f8f8;
                    border: 1px solid #ddd;
                    border-radius: 5px;
                    padding: 15px;
                    overflow-x: auto;
                }}
                blockquote {{
                    border-left: 4px solid #3498db;
                    margin: 0;
                    padding-left: 20px;
                    color: #666;
                }}
                table {{
                    border-collapse: collapse;
                    width: 100%;
                    margin: 20px 0;
                }}
                th, td {{
                    border: 1px solid #ddd;
                    padding: 12px;
                    text-align: left;
                }}
                th {{
                    background-color: #f2f2f2;
                    font-weight: bold;
                }}
                a {{
                    color: #3498db;
                    text-decoration: none;
                }}
                a:hover {{
                    text-decoration: underline;
                }}
            </style>
        </head>
        <body>
            {html_content}
        </body>
        </html>
        """
        
        # 创建邮件消息
        message = MIMEMultipart("alternative")
        message["From"] = sender_email
        message["To"] = target_email
        message["Subject"] = subject
        
        # 添加纯文本版本（Markdown原始内容）
        text_part = MIMEText(markdown_content, "plain", "utf-8")
        
        # 添加HTML版本
        html_part = MIMEText(html_template, "html", "utf-8")
        
        # 将文本和HTML部分添加到消息中
        message.attach(text_part)
        message.attach(html_part)
        
        # 创建SMTP连接
        print(f"📧 正在连接到SMTP服务器: {smtp_server}:{smtp_port}")
        print(f"🔧 使用SSL: {use_ssl}, 使用TLS: {use_tls}")
        
        if use_ssl:
            # 使用SSL加密（端口通常是465）
            context = ssl.create_default_context()
            # 跳过证书验证（某些企业邮箱可能需要）
            context.check_hostname = False
            context.verify_mode = ssl.CERT_NONE
            server = smtplib.SMTP_SSL(smtp_server, smtp_port, context=context)
        elif use_tls:
            # 使用TLS加密（端口通常是587）
            context = ssl.create_default_context()
            # 跳过证书验证（某些企业邮箱可能需要）
            context.check_hostname = False
            context.verify_mode = ssl.CERT_NONE
            server = smtplib.SMTP(smtp_server, smtp_port)
            server.starttls(context=context)
        else:
            # 不使用加密（不推荐）
            server = smtplib.SMTP(smtp_server, smtp_port)
        
        # 登录邮箱
        print("🔐 正在登录邮箱...")
        server.login(sender_email, sender_password)
        
        # 发送邮件
        print(f"📤 正在发送邮件到: {target_email}")
        text = message.as_string()
        server.sendmail(sender_email, target_email, text)
        
        # 关闭连接
        server.quit()
        
        print("✅ 邮件发送成功！")
        return True
        
    except FileNotFoundError:
        print(f"❌ 错误: 找不到文件 {markdown_file_path}")
        return False
    except smtplib.SMTPAuthenticationError:
        print("❌ 错误: 邮箱认证失败，请检查邮箱地址和密码")
        return False
    except smtplib.SMTPRecipientsRefused:
        print("❌ 错误: 收件人邮箱地址被拒绝")
        return False
    except smtplib.SMTPException as e:
        print(f"❌ SMTP错误: {str(e)}")
        return False
    except Exception as e:
        print(f"❌ 发送邮件时发生错误: {str(e)}")
        return False


def test_hust_email_configs():
    """
    测试华中科技大学邮箱的不同配置
    """
    configs = [
        {"port": 25, "ssl": False, "tls": False, "desc": "端口25，无加密"},
        {"port": 587, "ssl": False, "tls": True, "desc": "端口587，TLS加密"},
        {"port": 465, "ssl": True, "tls": False, "desc": "端口465，SSL加密"},
    ]
    
    sender_email = "u202414049@hust.edu.cn"
    sender_password = "Ghx./@20060831"
    smtp_server = "mail.hust.edu.cn"
    markdown_file_path = "example.md"
    target_email = "titicacine@163.com"
    subject = "测试邮件"
    
    for i, config in enumerate(configs, 1):
        print(f"\n{'='*60}")
        print(f"测试配置 {i}: {config['desc']}")
        print(f"{'='*60}")
        
        success = send_markdown_email(
            sender_email=sender_email,
            sender_password=sender_password,
            smtp_server=smtp_server,
            smtp_port=config['port'],
            markdown_file_path=markdown_file_path,
            target_email=target_email,
            subject=f"{subject} - 配置{i}",
            use_ssl=config['ssl'],
            use_tls=config['tls']
        )
        
        if success:
            print(f"✅ 配置 {i} 成功！")
            return True
        else:
            print(f"❌ 配置 {i} 失败")
    
    print("\n💥 所有配置都失败了，请检查邮箱设置")
    return False


def main():
    """
    主函数 - 示例用法
    """
    print("=" * 60)
    print("邮件发送工具 - Markdown文件发送")
    print("=" * 60)
    
    # 华中科技大学邮箱配置
    sender_email = "u202414049@hust.edu.cn"  # 发件人邮箱
    sender_password = "Ghx./@20060831"        # 邮箱密码
    smtp_server = "mail.hust.edu.cn"          # SMTP服务器
    smtp_port = 25                           # 华中科技大学邮箱SMTP端口（通常为25）
    markdown_file_path = "example.md"       # Markdown文件路径
    target_email = "titicacine@163.com"  # 目标邮箱
    subject = "重要通知"                     # 邮件主题
    use_ssl = False                         # 华中科技大学邮箱可能不需要SSL
    use_tls = False                         # 先尝试不使用加密
    debug_mode = True                       # 开启调试模式
    
    # 询问用户选择
    print("\n请选择操作：")
    print("1. 测试华中科技大学邮箱的不同配置")
    print("2. 使用当前配置发送邮件")
    print("3. 手动输入配置")
    
    choice = input("请输入选择 (1/2/3): ").strip()
    
    if choice == "1":
        # 测试不同配置
        test_hust_email_configs()
        return
    elif choice == "3":
        # 手动输入配置
        print("\n请配置邮箱信息：")
        sender_email = input("发件人邮箱: ").strip()
        sender_password = input("邮箱密码: ").strip()
        smtp_server = input("SMTP服务器: ").strip()
        smtp_port = int(input("SMTP端口: ").strip())
        markdown_file_path = input("Markdown文件路径: ").strip()
        target_email = input("目标邮箱: ").strip()
        subject = input("邮件主题: ").strip()
        use_ssl = input("使用SSL? (y/n): ").strip().lower() == 'y'
        use_tls = input("使用TLS? (y/n): ").strip().lower() == 'y'
    
    # 发送邮件
    success = send_markdown_email(
        sender_email=sender_email,
        sender_password=sender_password,
        smtp_server=smtp_server,
        smtp_port=smtp_port,
        markdown_file_path=markdown_file_path,
        target_email=target_email,
        subject=subject,
        use_ssl=use_ssl
    )
    
    if success:
        print("\n🎉 邮件发送完成！")
    else:
        print("\n💥 邮件发送失败！")


if __name__ == "__main__":
    main()
