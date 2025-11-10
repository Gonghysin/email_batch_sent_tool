# 批量邮件发送工具

一个功能强大的批量邮件发送工具，支持从CSV文件读取收件人列表，使用Markdown模板生成个性化邮件内容并批量发送。

## 功能特性

- 📧 **批量发送邮件**：支持从CSV文件读取收件人列表，批量发送个性化邮件
- 📝 **Markdown模板**：使用Markdown格式编写邮件模板，支持占位符替换
- 🎨 **GUI界面**：提供图形化界面，方便配置和操作
- 🔄 **占位符替换**：支持在模板中使用 `<字段名>` 格式的占位符，自动替换为收件人信息
- 👀 **邮件预览**：发送前可以预览每封邮件的内容
- 📊 **发送统计**：显示发送成功和失败的统计信息

## 安装要求

### Python版本
- Python 3.9+

### 依赖库

```bash
pip install markdown PyQt6
```

## 使用方法

### 1. 配置设置

编辑 `config.py` 文件，配置以下信息：

```python
# 邮件主题
subject = "你的邮件主题"

# 发送邮箱信息
sender_email = "your_email@example.com"
sender_password = "your_password"

# 收件人列表和邮件模板路径
list_path = "list.csv"
model_path = "model.md"

# SMTP服务器配置
smtp_server = "smtp.example.com"
smtp_port = 25
use_ssl = False
use_tls = False
```

### 2. 准备收件人列表

创建CSV文件（如 `list.csv`），包含收件人信息。CSV文件的第一行应为字段名，例如：

```csv
name,email,phone,qq
张三,zhangsan@example.com,13800138000,123456789
李四,lisi@example.com,13900139000,987654321
```

### 3. 准备邮件模板

创建Markdown文件（如 `model.md`）作为邮件模板，使用 `<字段名>` 作为占位符：

```markdown
# 尊敬的 <name> 您好！

这是一封测试邮件。

您的邮箱是：<email>
您的电话是：<phone>

祝好！
```

### 4. 运行程序

#### 命令行版本

```bash
python batch_send_email.py
```

程序会提供以下选项：
1. 预览邮件内容
2. 批量发送邮件
3. 退出

#### GUI版本

```bash
python gui_app.py
```

GUI版本提供图形化界面，可以：
- 配置SMTP设置
- 选择收件人列表和邮件模板文件
- 编辑收件人列表
- 编辑邮件模板
- 查看发送日志
- 一键发送邮件

## 文件说明

- `batch_send_email.py` - 命令行版本的批量邮件发送工具
- `gui_app.py` - GUI版本的批量邮件发送工具
- `send_markdown_email.py` - 邮件发送核心模块，支持发送Markdown格式邮件
- `config.py` - 配置文件（需要根据实际情况修改）
- `list.csv` - 收件人列表CSV文件（示例）
- `model.md` - 邮件模板Markdown文件（示例）

## 注意事项

1. **安全提示**：
   - `config.py` 文件包含敏感信息（邮箱密码），请勿提交到版本控制系统
   - 建议使用应用专用密码而非邮箱登录密码
   - 收件人列表可能包含隐私信息，请妥善保管

2. **SMTP配置**：
   - 不同邮箱服务商的SMTP设置不同，请根据实际情况配置
   - 常见邮箱SMTP设置：
     - Gmail: smtp.gmail.com, 端口587 (TLS) 或 465 (SSL)
     - QQ邮箱: smtp.qq.com, 端口587 (TLS) 或 465 (SSL)
     - 163邮箱: smtp.163.com, 端口25或465 (SSL)
     - 企业邮箱: 请咨询管理员

3. **发送频率**：
   - 程序在每封邮件之间会自动延迟1秒，避免发送过快
   - 建议根据邮箱服务商的限制调整发送频率

4. **占位符使用**：
   - 占位符格式：`<字段名>`
   - 字段名必须与CSV文件中的列名完全匹配（不区分大小写）
   - 如果模板中的占位符在收件人信息中找不到，程序会显示警告但不会中断发送

## 许可证

本项目采用 MIT 许可证。

## 贡献

欢迎提交 Issue 和 Pull Request！

## 作者

Gonghysin
