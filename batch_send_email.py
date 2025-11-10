#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
批量发送邮件工具
从CSV列表中读取收件人信息，使用Markdown模板生成个性化邮件内容并发送
"""

import csv
import os
import tempfile
import re
from typing import Dict, List
import config
from send_markdown_email import send_markdown_email


def read_recipient_list(csv_path: str) -> List[Dict[str, str]]:
    """
    读取收件人列表CSV文件
    
    参数:
    - csv_path: CSV文件路径
    
    返回:
    - List[Dict]: 收件人信息列表
    """
    recipients = []
    
    try:
        # 使用utf-8-sig编码自动处理BOM标记
        with open(csv_path, 'r', encoding='utf-8-sig') as file:
            reader = csv.DictReader(file)
            for row in reader:
                recipients.append(row)
        
        print(f"✅ 成功读取 {len(recipients)} 位收件人信息")
        return recipients
        
    except FileNotFoundError:
        print(f"❌ 错误: 找不到文件 {csv_path}")
        return []
    except Exception as e:
        print(f"❌ 读取收件人列表时出错: {str(e)}")
        return []


def read_email_template(template_path: str) -> str:
    """
    读取邮件模板文件
    
    参数:
    - template_path: 模板文件路径
    
    返回:
    - str: 模板内容
    """
    try:
        with open(template_path, 'r', encoding='utf-8') as file:
            template = file.read()
        
        print(f"✅ 成功读取邮件模板: {template_path}")
        return template
        
    except FileNotFoundError:
        print(f"❌ 错误: 找不到模板文件 {template_path}")
        return ""
    except Exception as e:
        print(f"❌ 读取模板文件时出错: {str(e)}")
        return ""


def replace_placeholders(template: str, recipient_info: Dict[str, str]) -> str:
    """
    替换模板中的占位符
    
    参数:
    - template: 模板内容
    - recipient_info: 收件人信息字典
    
    返回:
    - str: 替换后的内容
    """
    content = template
    
    # 查找所有占位符 <field_name>
    placeholders = re.findall(r'<(\w+)>', template)
    
    for placeholder in placeholders:
        if placeholder in recipient_info:
            # 替换占位符
            content = content.replace(f'<{placeholder}>', recipient_info[placeholder])
        else:
            print(f"⚠️  警告: 占位符 <{placeholder}> 在收件人信息中未找到")
    
    return content


def send_batch_emails():
    """
    批量发送邮件主函数
    """
    print("=" * 70)
    print("批量邮件发送工具")
    print("=" * 70)
    
    # 读取配置
    sender_email = config.sender_email
    sender_password = config.sender_password
    smtp_server = config.smtp_server
    smtp_port = config.smtp_port
    subject = config.subject
    use_ssl = config.use_ssl
    use_tls = config.use_tls
    list_path = config.list_path
    model_path = config.model_path
    
    # 显示配置信息
    print(f"\n📧 发件邮箱: {sender_email}")
    print(f"🖥️  SMTP服务器: {smtp_server}:{smtp_port}")
    print(f"⚠️⚠️⚠️⚠️⚠️⚠️⚠️一定要检查📝 邮件主题: {subject} 是否正确！！！⚠️⚠️⚠️⚠️⚠️⚠️⚠️")
    print(f"📋 收件人列表: {list_path}")
    print(f"📄 邮件模板: {model_path}")
    print(f"🔒 SSL: {use_ssl}, TLS: {use_tls}")
    print()
    
    # 读取收件人列表
    recipients = read_recipient_list(list_path)
    if not recipients:
        print("❌ 无法读取收件人列表，程序退出")
        return
    
    # 读取邮件模板
    template = read_email_template(model_path)
    if not template:
        print("❌ 无法读取邮件模板，程序退出")
        return
    
    # 显示模板中的占位符
    placeholders = re.findall(r'<(\w+)>', template)
    print(f"📌 模板中的占位符: {', '.join(placeholders)}")
    print()
    
    # 确认是否继续
    print(f"准备向 {len(recipients)} 位收件人发送邮件")
    confirm = input("是否继续？(y/n): ").strip().lower()
    
    if confirm != 'y':
        print("❌ 用户取消操作")
        return
    
    # 发送统计
    success_count = 0
    failed_count = 0
    failed_list = []
    
    # 批量发送邮件
    print("\n" + "=" * 70)
    print("开始发送邮件...")
    print("=" * 70)
    
    for i, recipient in enumerate(recipients, 1):
        print(f"\n【{i}/{len(recipients)}】")
        
        # 获取收件人邮箱
        if 'email' not in recipient:
            print(f"❌ 错误: 收件人信息中缺少 'email' 字段")
            failed_count += 1
            failed_list.append(recipient.get('name', '未知'))
            continue
        
        recipient_email = recipient['email']
        recipient_name = recipient.get('name', '未知')
        
        print(f"收件人: {recipient_name} ({recipient_email})")
        
        # 替换占位符生成个性化内容
        personalized_content = replace_placeholders(template, recipient)
        
        # 创建临时Markdown文件
        try:
            with tempfile.NamedTemporaryFile(mode='w', suffix='.md', delete=False, encoding='utf-8') as temp_file:
                temp_file.write(personalized_content)
                temp_file_path = temp_file.name
            
            # 发送邮件
            success = send_markdown_email(
                sender_email=sender_email,
                sender_password=sender_password,
                smtp_server=smtp_server,
                smtp_port=smtp_port,
                markdown_file_path=temp_file_path,
                target_email=recipient_email,
                subject=subject,
                use_ssl=use_ssl,
                use_tls=use_tls
            )
            
            # 删除临时文件
            os.unlink(temp_file_path)
            
            if success:
                success_count += 1
                print(f"✅ 发送成功")
            else:
                failed_count += 1
                failed_list.append(recipient_name)
                print(f"❌ 发送失败")
                
        except Exception as e:
            failed_count += 1
            failed_list.append(recipient_name)
            print(f"❌ 发送失败: {str(e)}")
            
            # 清理临时文件
            if 'temp_file_path' in locals() and os.path.exists(temp_file_path):
                os.unlink(temp_file_path)
        
        # 添加延迟，避免发送过快
        if i < len(recipients):
            import time
            time.sleep(1)  # 每封邮件之间延迟1秒
    
    # 显示发送统计
    print("\n" + "=" * 70)
    print("发送完成！")
    print("=" * 70)
    print(f"✅ 成功: {success_count}")
    print(f"❌ 失败: {failed_count}")
    
    if failed_list:
        print(f"\n失败列表:")
        for name in failed_list:
            print(f"  - {name}")
    
    print()


def preview_emails():
    """
    预览将要发送的邮件内容
    """
    print("=" * 70)
    print("邮件内容预览")
    print("=" * 70)
    
    # 读取配置
    list_path = config.list_path
    model_path = config.model_path
    
    # 读取收件人列表
    recipients = read_recipient_list(list_path)
    if not recipients:
        return
    
    # 读取邮件模板
    template = read_email_template(model_path)
    if not template:
        return
    
    # 预览每个收件人的邮件内容
    for i, recipient in enumerate(recipients, 1):
        print(f"\n{'='*70}")
        print(f"收件人 {i}: {recipient.get('name', '未知')} ({recipient.get('email', '未知')})")
        print('='*70)
        
        personalized_content = replace_placeholders(template, recipient)
        print(personalized_content)
        print()
        
        if i < len(recipients):
            continue_preview = input("按 Enter 继续预览下一封，输入 'q' 退出: ").strip().lower()
            if continue_preview == 'q':
                break


def main():
    """
    主函数
    """
    print("=" * 70)
    print("批量邮件发送系统")
    print("=" * 70)
    
    while True:
        print("\n请选择操作：")
        print("1. 预览邮件内容")
        print("2. 批量发送邮件")
        print("3. 退出")
        
        choice = input("\n请输入选择 (1/2/3): ").strip()
        
        if choice == '1':
            preview_emails()
        elif choice == '2':
            send_batch_emails()
            break
        elif choice == '3':
            print("👋 再见！")
            break
        else:
            print("❌ 无效选择，请重新输入")


if __name__ == "__main__":
    main()
