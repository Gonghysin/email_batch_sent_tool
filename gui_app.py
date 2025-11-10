import sys
import threading
from PyQt6 import QtWidgets, QtGui, QtCore
from batch_send_email import read_recipient_list, read_email_template, replace_placeholders
from send_markdown_email import send_markdown_email
import config
import re
import tempfile
import os
import time


class EmailSenderGUI(QtWidgets.QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("批量邮件发送工具 - GUI版")
        self.resize(800, 600)

        self.central_widget = QtWidgets.QWidget()
        self.setCentralWidget(self.central_widget)
        self.layout = QtWidgets.QVBoxLayout(self.central_widget)

        # 配置区
        self.config_group = QtWidgets.QGroupBox("SMTP配置")
        self.config_layout = QtWidgets.QFormLayout(self.config_group)
        self.email_input = QtWidgets.QLineEdit(config.sender_email)
        self.password_input = QtWidgets.QLineEdit(config.sender_password)
        self.password_input.setEchoMode(QtWidgets.QLineEdit.EchoMode.Password)
        self.smtp_server_input = QtWidgets.QLineEdit(config.smtp_server)
        self.smtp_port_input = QtWidgets.QSpinBox()
        self.smtp_port_input.setMaximum(65535)
        self.smtp_port_input.setValue(config.smtp_port)
        self.ssl_checkbox = QtWidgets.QCheckBox("使用SSL")
        self.ssl_checkbox.setChecked(config.use_ssl)
        self.tls_checkbox = QtWidgets.QCheckBox("使用TLS")
        self.tls_checkbox.setChecked(config.use_tls)
        self.subject_input = QtWidgets.QLineEdit(config.subject)
        self.config_layout.addRow("邮箱:", self.email_input)
        self.config_layout.addRow("密码:", self.password_input)
        self.config_layout.addRow("SMTP服务器:", self.smtp_server_input)
        self.config_layout.addRow("端口:", self.smtp_port_input)
        self.config_layout.addRow(self.ssl_checkbox)
        self.config_layout.addRow(self.tls_checkbox)
        self.config_layout.addRow("邮件标题:", self.subject_input)

        # 模板和收件人选择
        self.file_group = QtWidgets.QGroupBox("文件选择")
        self.file_layout = QtWidgets.QFormLayout(self.file_group)
        self.list_path_input = QtWidgets.QLineEdit(config.list_path)
        self.model_path_input = QtWidgets.QLineEdit(config.model_path)
        self.list_browse_btn = QtWidgets.QPushButton("浏览...")
        self.list_browse_btn.clicked.connect(self.browse_list_file)
        self.model_browse_btn = QtWidgets.QPushButton("浏览...")
        self.model_browse_btn.clicked.connect(self.browse_model_file)
        list_layout = QtWidgets.QHBoxLayout()
        list_layout.addWidget(self.list_path_input)
        list_layout.addWidget(self.list_browse_btn)
        model_layout = QtWidgets.QHBoxLayout()
        model_layout.addWidget(self.model_path_input)
        model_layout.addWidget(self.model_browse_btn)
        self.file_layout.addRow("收件人列表:", list_layout)
        self.file_layout.addRow("邮件模板:", model_layout)

        # 收件人表格编辑
        self.recipient_headers = ["name", "number", "email", "phone", "qq"]
        self.recipient_table = QtWidgets.QTableWidget(0, len(self.recipient_headers))
        self.recipient_table.setHorizontalHeaderLabels(self.recipient_headers)
        self.load_btn = QtWidgets.QPushButton("加载收件人列表")
        self.load_btn.clicked.connect(self.load_recipients_to_table)
        self.add_btn = QtWidgets.QPushButton("新增收件人")
        self.add_btn.clicked.connect(self.add_recipient_row)
        self.remove_btn = QtWidgets.QPushButton("删除选中收件人")
        self.remove_btn.clicked.connect(self.remove_selected_recipient)
        self.save_btn = QtWidgets.QPushButton("保存收件人列表")
        self.save_btn.clicked.connect(self.save_recipients_from_table)
        table_button_layout = QtWidgets.QHBoxLayout()
        table_button_layout.addWidget(self.load_btn)
        table_button_layout.addWidget(self.add_btn)
        table_button_layout.addWidget(self.remove_btn)
        table_button_layout.addWidget(self.save_btn)

        # 模板编辑按钮
        self.edit_template_btn = QtWidgets.QPushButton("编辑邮件模板")
        self.edit_template_btn.clicked.connect(self.edit_template)

        # 日志显示
        self.log_box = QtWidgets.QTextEdit()
        self.log_box.setReadOnly(True)

        # 发送按钮
        self.send_button = QtWidgets.QPushButton("开始发送")
        self.send_button.clicked.connect(self.start_sending)

        # 布局添加
        self.layout.addWidget(self.config_group)
        self.layout.addWidget(self.file_group)
        self.layout.addWidget(self.recipient_table)
        self.layout.addLayout(table_button_layout)
        self.layout.addWidget(self.edit_template_btn)
        self.layout.addWidget(self.log_box)
        self.layout.addWidget(self.send_button)

    def browse_list_file(self):
        file_name, _ = QtWidgets.QFileDialog.getOpenFileName(self, "选择收件人CSV文件", "", "CSV文件 (*.csv)")
        if file_name:
            self.list_path_input.setText(file_name)

    def browse_model_file(self):
        file_name, _ = QtWidgets.QFileDialog.getOpenFileName(self, "选择邮件模板文件", "", "Markdown文件 (*.md)")
        if file_name:
            self.model_path_input.setText(file_name)

    def log(self, message):
        self.log_box.append(message)
        self.log_box.ensureCursorVisible()

    def load_recipients_to_table(self):
        self.recipient_table.setRowCount(0)
        recipients = read_recipient_list(self.list_path_input.text())
        for row_idx, recipient in enumerate(recipients):
            self.recipient_table.insertRow(row_idx)
            for col_idx, field in enumerate(self.recipient_headers):
                self.recipient_table.setItem(row_idx, col_idx, QtWidgets.QTableWidgetItem(recipient.get(field, "")))

    def add_recipient_row(self):
        row_position = self.recipient_table.rowCount()
        self.recipient_table.insertRow(row_position)
        for col_idx in range(len(self.recipient_headers)):
            self.recipient_table.setItem(row_position, col_idx, QtWidgets.QTableWidgetItem(""))

    def remove_selected_recipient(self):
        selected_rows = set(index.row() for index in self.recipient_table.selectedIndexes())
        for row in sorted(selected_rows, reverse=True):
            self.recipient_table.removeRow(row)

    def save_recipients_from_table(self):
        data = []
        for row_idx in range(self.recipient_table.rowCount()):
            row_data = {}
            for col_idx, field in enumerate(self.recipient_headers):
                item = self.recipient_table.item(row_idx, col_idx)
                row_data[field] = item.text() if item else ""
            data.append(row_data)
        with open(self.list_path_input.text(), "w", encoding="utf-8-sig") as f:
            f.write(",".join(self.recipient_headers) + "\n")
            for row in data:
                f.write(",".join(row.get(field, "") for field in self.recipient_headers) + "\n")
        self.log("✅ 收件人列表已保存")

    def edit_template(self):
        content = ""
        if os.path.exists(self.model_path_input.text()):
            with open(self.model_path_input.text(), "r", encoding="utf-8") as f:
                content = f.read()
        text, ok = QtWidgets.QInputDialog.getMultiLineText(self, "编辑模板", "邮件模板内容：", content)
        if ok:
            with open(self.model_path_input.text(), "w", encoding="utf-8") as f:
                f.write(text)
            self.log("✅ 模板已更新")

    def send_emails(self):
        sender_email = self.email_input.text()
        sender_password = self.password_input.text()
        smtp_server = self.smtp_server_input.text()
        smtp_port = self.smtp_port_input.value()
        use_ssl = self.ssl_checkbox.isChecked()
        use_tls = self.tls_checkbox.isChecked()
        list_path = self.list_path_input.text()
        model_path = self.model_path_input.text()

        recipients = read_recipient_list(list_path)
        if not recipients:
            self.log("❌ 无法读取收件人列表")
            return

        template = read_email_template(model_path)
        if not template:
            self.log("❌ 无法读取邮件模板")
            return

        placeholders = re.findall(r'<(\w+)>', template)
        self.log(f"📌 模板占位符: {', '.join(placeholders)}")
        self.log(f"准备向 {len(recipients)} 位收件人发送邮件...\n")

        success_count = 0
        failed_count = 0

        for i, recipient in enumerate(recipients, 1):
            email = recipient.get("email", None)
            name = recipient.get("name", "未知")
            if not email:
                self.log(f"❌ 第{i}个收件人缺少邮箱")
                failed_count += 1
                continue

            self.log(f"【{i}/{len(recipients)}】 发送给 {name} ({email})")
            personalized_content = replace_placeholders(template, recipient)

            try:
                with tempfile.NamedTemporaryFile(mode='w', suffix='.md', delete=False, encoding='utf-8') as temp_file:
                    temp_file.write(personalized_content)
                    temp_path = temp_file.name

                success = send_markdown_email(
                    sender_email, sender_password,
                    smtp_server, smtp_port,
                    temp_path, email,
                    subject=self.subject_input.text(),
                    use_ssl=use_ssl, use_tls=use_tls
                )

                os.unlink(temp_path)

                if success:
                    success_count += 1
                    self.log("✅ 发送成功")
                else:
                    failed_count += 1
                    self.log("❌ 发送失败")
            except Exception as e:
                failed_count += 1
                self.log(f"❌ 发送出错: {e}")

            QtCore.QCoreApplication.processEvents()
            time.sleep(1)

        self.log(f"\n✅ 成功发送: {success_count} 封\n❌ 失败: {failed_count} 封")

    def start_sending(self):
        threading.Thread(target=self.send_emails, daemon=True).start()


if __name__ == "__main__":
    app = QtWidgets.QApplication(sys.argv)
    window = EmailSenderGUI()
    window.show()
    sys.exit(app.exec())