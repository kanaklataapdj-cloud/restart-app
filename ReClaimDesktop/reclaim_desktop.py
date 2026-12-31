"""
ReStart — Native Windows Focus & Distraction Blocker App
Built by a Student, For Students | 100% Free to Use

Features:
- Real local account creation & sign-in with securely hashed passwords (PBKDF2-SHA256)
- Real native Windows desktop UI (PyQt6) with glowing Focus Ring timer
- Safe Windows App & Game Blocker (monitors only while Focus Session is active)
- Mindful Pause & Breathe (10s urge rescue, +25 XP)
- Growing Focus Tree companion, XP Ranks, and Daily Study Tasks (+50 XP)
- Compulsory ₹50 Early-Exit Rule (no Parent PIN, no monthly subscription)
- System Tray support so ReStart guards your focus in the background
- Exportable Parent Study Report
"""

from __future__ import annotations

import csv
import datetime
import hashlib
import hmac
import io
import json
import os
import random
import secrets
import subprocess
import sys
import time
from pathlib import Path
from typing import Dict, List, Optional

from PyQt6.QtCore import QDate, QRectF, QSize, Qt, QTimer
from PyQt6.QtGui import (
    QAction,
    QColor,
    QFont,
    QIcon,
    QLinearGradient,
    QPainter,
    QPen,
)
from PyQt6.QtWidgets import (
    QApplication,
    QCheckBox,
    QComboBox,
    QDateEdit,
    QDialog,
    QFileDialog,
    QFrame,
    QGridLayout,
    QHBoxLayout,
    QInputDialog,
    QLabel,
    QLineEdit,
    QListWidget,
    QListWidgetItem,
    QMainWindow,
    QMenu,
    QMessageBox,
    QProgressBar,
    QPushButton,
    QRadioButton,
    QScrollArea,
    QSpinBox,
    QStackedWidget,
    QSystemTrayIcon,
    QTabWidget,
    QVBoxLayout,
    QWidget,
)

BUILT_BY = "Built by a Student, For Students"
APP_NAME = "ReStart"
APP_VERSION = "2.2.0"


def hash_password(password: str, salt_hex: Optional[str] = None) -> tuple[str, str]:
    salt = bytes.fromhex(salt_hex) if salt_hex else secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 120_000)
    return salt.hex(), digest.hex()


def verify_password(password: str, salt_hex: str, expected_hash_hex: str) -> bool:
    _, candidate = hash_password(password, salt_hex)
    return hmac.compare_digest(candidate, expected_hash_hex)

DATA_DIR = Path.home() / ".reclaim_desktop"
DATA_FILE = DATA_DIR / "state.json"

# Explicitly protected processes — ReStart will NEVER terminate these.
# Chrome stays open so study channels work (ReStart Chrome Extension blocks Reels/Shorts/Games).
PROTECTED_PROCESSES = {
    "system",
    "system idle process",
    "explorer.exe",
    "chrome.exe",
    "msedge.exe",
    "firefox.exe",
    "brave.exe",
    "svchost.exe",
    "winlogon.exe",
    "csrss.exe",
    "dwm.exe",
    "services.exe",
    "lsass.exe",
    "smss.exe",
    "taskmgr.exe",
    "python.exe",
    "pythonw.exe",
    "cmd.exe",
    "powershell.exe",
    "conhost.exe",
    "windowsterminal.exe",
    "reclaim.exe",
}

DEFAULT_BLOCKED_APPS = [
    {"label": "Instagram Desktop", "exe": "Instagram.exe", "enabled": True},
    {"label": "WhatsApp Desktop", "exe": "WhatsApp.exe", "enabled": True},
    {"label": "Discord", "exe": "Discord.exe", "enabled": True},
    {"label": "Telegram", "exe": "Telegram.exe", "enabled": True},
    {"label": "Steam Games", "exe": "steam.exe", "enabled": True},
    {"label": "Epic Games Launcher", "exe": "EpicGamesLauncher.exe", "enabled": True},
    {"label": "Roblox", "exe": "RobloxPlayerBeta.exe", "enabled": True},
    {"label": "Valorant", "exe": "VALORANT-Win64-Shipping.exe", "enabled": True},
    {"label": "Minecraft (Java)", "exe": "javaw.exe", "enabled": False},
    {"label": "Spotify (Optional)", "exe": "Spotify.exe", "enabled": False},
]

RANKS = [
    (1, 0, "Seed of Discipline", "🌱"),
    (2, 500, "Rising Sprout", "🌿"),
    (3, 1200, "Strong Sapling", "🪴"),
    (4, 2500, "Focus Tree", "🌳"),
    (5, 4500, "Iron Oak", "🌲"),
    (6, 7500, "Legend Grove", "✨"),
]

QUOTES = [
    "ReStart your desk. Own your focus.",
    "One focused hour today saves three panicked hours before exams.",
    "You won't remember the Reels you skipped — you'll remember your victory.",
    "Make your parents proud through quiet, daily discipline.",
]


def resource_path(rel_path: str) -> Path:
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent.parent))
    return base / rel_path


def default_user_data() -> Dict:
    return {
        "blocked_apps": [dict(a) for a in DEFAULT_BLOCKED_APPS],
        "tasks": [
            {"title": "Revise today's key formulas", "subject": "Physics", "done": False},
            {"title": "Solve 10 practice questions", "subject": "Maths", "done": False},
        ],
        "history": [],
        "bonus_xp": 0,
        "urges_resisted": 0,
        "apps_blocked_count": 0,
        "active_session": None,
    }


def load_state() -> Dict:
    default = {
        "user": None,
        "accounts": {},
        **default_user_data(),
    }
    try:
        if DATA_FILE.exists():
            saved = json.loads(DATA_FILE.read_text(encoding="utf-8"))
            if isinstance(saved, dict):
                default.update(saved)
    except Exception:
        pass
    return default


def save_state(state: Dict) -> None:
    try:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        DATA_FILE.write_text(json.dumps(state, indent=2), encoding="utf-8")
    except Exception:
        pass


def get_running_processes() -> set[str]:
    if sys.platform != "win32":
        return set()
    try:
        flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
        out = subprocess.check_output(
            ["tasklist", "/FO", "CSV", "/NH"],
            text=True,
            stderr=subprocess.DEVNULL,
            creationflags=flags,
            timeout=4,
        )
        procs = set()
        for row in csv.reader(io.StringIO(out)):
            if row:
                procs.add(row[0].strip().lower())
        return procs
    except Exception:
        return set()


def close_distraction_app(exe_name: str) -> bool:
    clean = exe_name.strip().lower()
    if not clean or clean in PROTECTED_PROCESSES or not clean.endswith(".exe"):
        return False
    if sys.platform != "win32":
        return False
    try:
        flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
        res = subprocess.run(
            ["taskkill", "/IM", exe_name, "/F"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=flags,
            timeout=4,
        )
        return res.returncode == 0
    except Exception:
        return False


def format_hms(seconds: int) -> str:
    seconds = max(0, int(seconds))
    h = seconds // 3600
    m = (seconds % 3600) // 60
    s = seconds % 60
    return f"{h:02d}:{m:02d}:{s:02d}"


def rank_for_xp(xp: int):
    curr, nxt = RANKS[0], RANKS[1]
    for i, r in enumerate(RANKS):
        if xp >= r[1]:
            curr = r
            nxt = RANKS[i + 1] if i + 1 < len(RANKS) else None
    pct = 100 if nxt is None else int(min(100, max(0, (xp - curr[1]) * 100 / max(1, nxt[1] - curr[1]))))
    return curr, nxt, pct


APP_QSS = """
QWidget {
    background-color: #060914;
    color: #f8fafc;
    font-family: "Segoe UI", "Inter", sans-serif;
    font-size: 13px;
}
QFrame#sidebar {
    background-color: #0b1022;
    border-right: 1px solid #1e2a47;
}
QFrame#card, QFrame#treeCard, QFrame#topBar {
    background-color: #11182d;
    border: 1px solid #223052;
    border-radius: 16px;
}
QFrame#topBar {
    border-radius: 14px;
}
QLabel#brandTitle {
    font-size: 22px;
    font-weight: 800;
    color: #f8fafc;
    background: transparent;
}
QLabel#sectionTitle {
    font-size: 20px;
    font-weight: 800;
    color: #f8fafc;
    background: transparent;
}
QLabel#cardTitle {
    font-size: 15px;
    font-weight: 700;
    color: #f8fafc;
    background: transparent;
}
QLabel#muted {
    color: #94a3b8;
    background: transparent;
}
QLabel#pillGreen {
    background-color: rgba(52, 211, 153, 0.16);
    color: #34d399;
    border: 1px solid rgba(52, 211, 153, 0.4);
    border-radius: 10px;
    padding: 3px 9px;
    font-size: 11px;
    font-weight: 700;
}
QLabel#pillCyan {
    background-color: rgba(34, 211, 238, 0.14);
    color: #22d3ee;
    border: 1px solid rgba(34, 211, 238, 0.35);
    border-radius: 10px;
    padding: 3px 9px;
    font-size: 11px;
    font-weight: 700;
}
QLabel#statValue {
    font-size: 24px;
    font-weight: 800;
    color: #22d3ee;
    background: transparent;
}
QPushButton {
    background-color: #16203b;
    color: #e2e8f0;
    border: 1px solid #2b3c64;
    border-radius: 10px;
    padding: 9px 14px;
    font-weight: 600;
}
QPushButton:hover {
    border-color: #6366f1;
    background-color: #1d2a4e;
}
QPushButton#primaryBtn {
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #6366f1, stop:1 #0ea5e9);
    color: #ffffff;
    border: none;
    font-weight: 700;
    padding: 10px 16px;
}
QPushButton#primaryBtn:hover {
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #818cf8, stop:1 #22d3ee);
}
QPushButton#breatheBtn {
    background-color: rgba(52, 211, 153, 0.16);
    color: #34d399;
    border: 1px solid rgba(52, 211, 153, 0.45);
    font-weight: 700;
}
QPushButton#dangerBtn {
    background-color: rgba(248, 113, 113, 0.15);
    color: #f87171;
    border: 1px solid rgba(248, 113, 113, 0.45);
    font-weight: 700;
}
QPushButton#navBtn {
    text-align: left;
    background: transparent;
    border: 1px solid transparent;
    padding: 10px 14px;
    color: #94a3b8;
    font-weight: 600;
    border-radius: 10px;
}
QPushButton#navBtn:hover {
    background-color: #131c36;
    color: #f8fafc;
}
QPushButton#navBtn[active="true"] {
    background-color: rgba(99, 102, 241, 0.22);
    border: 1px solid rgba(99, 102, 241, 0.55);
    color: #ffffff;
}
QLineEdit, QSpinBox, QComboBox {
    background-color: #0b1022;
    border: 1px solid #2b3c64;
    border-radius: 9px;
    padding: 8px 10px;
    color: #f8fafc;
}
QLineEdit:focus, QSpinBox:focus, QComboBox:focus {
    border-color: #6366f1;
}
QCheckBox, QRadioButton {
    background: transparent;
    spacing: 8px;
}
QProgressBar {
    background-color: #060914;
    border: 1px solid #223052;
    border-radius: 6px;
    height: 10px;
    text-align: center;
}
QProgressBar::chunk {
    background: qlineargradient(x1:0, y1:0, x2:1, y2:0, stop:0 #6366f1, stop:1 #22d3ee);
    border-radius: 5px;
}
QListWidget {
    background-color: #0b1022;
    border: 1px solid #223052;
    border-radius: 12px;
    padding: 6px;
}
QListWidget::item {
    padding: 8px 10px;
    border-radius: 8px;
}
QListWidget::item:selected {
    background-color: rgba(99, 102, 241, 0.22);
}
"""


class FocusRingWidget(QWidget):
    def __init__(self, parent=None):
        super().__init__(parent)
        self.setMinimumSize(250, 250)
        self.progress = 0.0
        self.clock_text = "01:00:00"
        self.status_text = "READY TO FOCUS"
        self.sub_text = "100% Free • Zero Lag"

    def update_ring(self, progress: float, clock: str, status: str, sub: str):
        self.progress = max(0.0, min(1.0, progress))
        self.clock_text = clock
        self.status_text = status
        self.sub_text = sub
        self.update()

    def paintEvent(self, _event):
        painter = QPainter(self)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)

        w, h = self.width(), self.height()
        size = min(w, h) - 24
        x = (w - size) / 2
        y = (h - size) / 2
        rect = QRectF(x, y, size, size)

        # Track ring
        track_pen = QPen(QColor("#1e2a47"), 14)
        track_pen.setCapStyle(Qt.PenCapStyle.RoundCap)
        painter.setPen(track_pen)
        painter.drawEllipse(rect)

        # Progress gradient arc
        grad = QLinearGradient(x, y, x + size, y + size)
        grad.setColorAt(0.0, QColor("#818cf8"))
        grad.setColorAt(0.5, QColor("#22d3ee"))
        grad.setColorAt(1.0, QColor("#34d399"))
        arc_pen = QPen(grad, 14)
        arc_pen.setCapStyle(Qt.PenCapStyle.RoundCap)
        painter.setPen(arc_pen)
        sweep = int(-360 * 16 * max(0.015, self.progress))
        painter.drawArc(rect, 90 * 16, sweep)

        # Status text
        painter.setPen(QColor("#22d3ee"))
        f_small = QFont("Segoe UI", 9, QFont.Weight.Bold)
        painter.setFont(f_small)
        painter.drawText(QRectF(x, y + size * 0.28, size, 22), Qt.AlignmentFlag.AlignCenter, self.status_text)

        # Clock text
        painter.setPen(QColor("#f8fafc"))
        f_clock = QFont("Consolas", 28, QFont.Weight.Bold)
        painter.setFont(f_clock)
        painter.drawText(QRectF(x, y + size * 0.39, size, 48), Qt.AlignmentFlag.AlignCenter, self.clock_text)

        # Sub text
        painter.setPen(QColor("#94a3b8"))
        f_sub = QFont("Segoe UI", 9)
        painter.setFont(f_sub)
        painter.drawText(QRectF(x, y + size * 0.62, size, 22), Qt.AlignmentFlag.AlignCenter, self.sub_text)


class LoginDialog(QDialog):
    def __init__(self, state: Dict, parent=None):
        super().__init__(parent)
        self.state = state
        self.setWindowTitle(f"{APP_NAME} — Sign In, Sign Up (OTP) & Recovery")
        self.setFixedSize(500, 650)
        self.user_data: Optional[Dict] = None
        self._su_otp: Optional[str] = None
        self._su_verified = False
        self._fg_otp: Optional[str] = None
        self._fg_key: Optional[str] = None

        lay = QVBoxLayout(self)
        lay.setContentsMargins(24, 20, 24, 20)
        lay.setSpacing(10)

        badge = QLabel("₹0 MONTHLY FEE • PRIVATE STUDENT ACCOUNT")
        badge.setObjectName("pillGreen")
        badge.setAlignment(Qt.AlignmentFlag.AlignCenter)
        lay.addWidget(badge)

        title = QLabel("ReStart Your Focus.")
        title.setObjectName("sectionTitle")
        title.setAlignment(Qt.AlignmentFlag.AlignCenter)
        lay.addWidget(title)

        self.otp_banner = QLabel("")
        self.otp_banner.setObjectName("pillCyan")
        self.otp_banner.setWordWrap(True)
        self.otp_banner.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.otp_banner.setVisible(False)
        lay.addWidget(self.otp_banner)

        tabs = QTabWidget()

        # Tab 1: Returning User Sign In
        signin_tab = QWidget()
        sl = QVBoxLayout(signin_tab)
        sl.setContentsMargins(12, 16, 12, 12)
        sl.setSpacing(9)
        self.si_id = QLineEdit()
        self.si_id.setPlaceholderText("Username, Email, or 10-digit Phone")
        self.si_pass = QLineEdit()
        self.si_pass.setPlaceholderText("Your Password")
        self.si_pass.setEchoMode(QLineEdit.EchoMode.Password)
        sl.addWidget(QLabel("Username, Email, or Phone"))
        sl.addWidget(self.si_id)
        sl.addWidget(QLabel("Password"))
        sl.addWidget(self.si_pass)
        si_btn = QPushButton("Sign In & Restore My Data →")
        si_btn.setObjectName("primaryBtn")
        si_btn.clicked.connect(self._sign_in)
        sl.addWidget(si_btn)
        sl.addStretch()
        tabs.addTab(signin_tab, "Sign In")

        # Tab 2: New Student 3-Step Sign Up (Details -> Phone OTP -> Password & Username)
        scroll = QScrollArea()
        scroll.setWidgetResizable(True)
        scroll.setStyleSheet("QScrollArea{border:none;background:transparent;}")
        su_wrap = QWidget()
        cl = QVBoxLayout(su_wrap)
        cl.setContentsMargins(8, 10, 8, 12)
        cl.setSpacing(6)

        self.su_name = QLineEdit()
        self.su_name.setPlaceholderText("Full Name")
        self.su_dob = QDateEdit()
        self.su_dob.setCalendarPopup(True)
        self.su_dob.setDate(QDate(2009, 1, 1))
        self.su_dob.setDisplayFormat("dd MMM yyyy")
        self.su_email = QLineEdit()
        self.su_email.setPlaceholderText("Email ID")
        self.su_class = QComboBox()
        self.su_class.addItems(["High School", "Senior Secondary", "Competitive Exam Prep", "University / College", "Self-Learner"])
        self.su_goal = QComboBox()
        self.su_goal.addItems(["Top Exams", "Crack JEE / NEET", "Quit Reels", "Stop Gaming", "Daily Discipline"])
        self.su_phone = QLineEdit()
        self.su_phone.setPlaceholderText("10-digit phone number")
        self.su_phone.setMaxLength(10)
        send_otp_btn = QPushButton("Send OTP")
        send_otp_btn.clicked.connect(self._send_signup_otp)
        self.su_otp = QLineEdit()
        self.su_otp.setPlaceholderText("Enter 6-digit OTP")
        self.su_otp.setMaxLength(6)
        verify_btn = QPushButton("Verify OTP")
        verify_btn.clicked.connect(self._verify_signup_otp)
        self.su_pass = QLineEdit()
        self.su_pass.setPlaceholderText("Create Password (min 6 chars)")
        self.su_pass.setEchoMode(QLineEdit.EchoMode.Password)
        self.su_confirm = QLineEdit()
        self.su_confirm.setPlaceholderText("Confirm Password")
        self.su_confirm.setEchoMode(QLineEdit.EchoMode.Password)
        self.su_username = QLineEdit()
        self.su_username.setPlaceholderText("Choose unique username (after OTP)")

        for lbl, w in [
            ("1. Full Name *", self.su_name),
            ("Date of Birth *", self.su_dob),
            ("Email ID *", self.su_email),
            ("Class / Stream", self.su_class),
            ("Main Goal", self.su_goal),
        ]:
            cl.addWidget(QLabel(lbl))
            cl.addWidget(w)

        cl.addWidget(QLabel("2. Phone Number (OTP Verification) *"))
        ph_row = QHBoxLayout()
        ph_row.addWidget(self.su_phone, 1)
        ph_row.addWidget(send_otp_btn)
        cl.addLayout(ph_row)
        otp_row = QHBoxLayout()
        otp_row.addWidget(self.su_otp, 1)
        otp_row.addWidget(verify_btn)
        cl.addLayout(otp_row)

        for lbl, w in [
            ("3. Create Password *", self.su_pass),
            ("Confirm Password *", self.su_confirm),
            ("Choose Unique Username *", self.su_username),
        ]:
            cl.addWidget(QLabel(lbl))
            cl.addWidget(w)

        su_btn = QPushButton("Finish Sign Up →")
        su_btn.setObjectName("primaryBtn")
        su_btn.clicked.connect(self._create_account)
        cl.addSpacing(4)
        cl.addWidget(su_btn)
        scroll.setWidget(su_wrap)
        tabs.addTab(scroll, "Sign Up (OTP)")

        # Tab 3: Forgot Password (Phone OTP -> New Password)
        fg_tab = QWidget()
        fl = QVBoxLayout(fg_tab)
        fl.setContentsMargins(12, 16, 12, 12)
        fl.setSpacing(8)
        self.fg_phone = QLineEdit()
        self.fg_phone.setPlaceholderText("Registered 10-digit phone")
        self.fg_phone.setMaxLength(10)
        fg_send = QPushButton("Send Reset OTP")
        fg_send.clicked.connect(self._send_forgot_otp)
        self.fg_otp = QLineEdit()
        self.fg_otp.setPlaceholderText("Enter 6-digit OTP")
        self.fg_otp.setMaxLength(6)
        self.fg_pass = QLineEdit()
        self.fg_pass.setPlaceholderText("New Password (min 6 chars)")
        self.fg_pass.setEchoMode(QLineEdit.EchoMode.Password)
        self.fg_pass2 = QLineEdit()
        self.fg_pass2.setPlaceholderText("Confirm New Password")
        self.fg_pass2.setEchoMode(QLineEdit.EchoMode.Password)
        fl.addWidget(QLabel("Registered Phone Number"))
        fr = QHBoxLayout()
        fr.addWidget(self.fg_phone, 1)
        fr.addWidget(fg_send)
        fl.addLayout(fr)
        fl.addWidget(QLabel("6-Digit OTP"))
        fl.addWidget(self.fg_otp)
        fl.addWidget(QLabel("New Password"))
        fl.addWidget(self.fg_pass)
        fl.addWidget(QLabel("Confirm New Password"))
        fl.addWidget(self.fg_pass2)
        fg_btn = QPushButton("Reset Password & Sign In →")
        fg_btn.setObjectName("primaryBtn")
        fg_btn.clicked.connect(self._reset_password)
        fl.addWidget(fg_btn)
        fl.addStretch()
        tabs.addTab(fg_tab, "Forgot Password")

        tabs.setCurrentIndex(0 if self.state.get("accounts") else 1)
        lay.addWidget(tabs, 1)

    def _send_signup_otp(self):
        phone = "".join(ch for ch in self.su_phone.text() if ch.isdigit())
        if len(phone) != 10:
            QMessageBox.warning(self, "Invalid Phone", "Enter a valid 10-digit phone number.")
            return
        if any(a.get("phone") == phone for a in self.state.get("accounts", {}).values()):
            QMessageBox.information(self, "Already Registered", "This phone number already has an account. Use Sign In or Forgot Password.")
            return
        self._su_otp = str(random.randint(100000, 999999))
        self._su_verified = False
        self.otp_banner.setText(f"Verification code for +91 {phone}: {self._su_otp}")
        self.otp_banner.setVisible(True)

    def _verify_signup_otp(self):
        if not self._su_otp:
            QMessageBox.information(self, "Send OTP", "Click Send OTP first.")
            return
        if self.su_otp.text().strip() != self._su_otp:
            QMessageBox.warning(self, "Wrong Code", "Incorrect verification code. Please check and try again.")
            return
        self._su_verified = True
        self.otp_banner.setText("Phone number verified! Now create your password & username.")
        self.otp_banner.setVisible(True)

    def _send_forgot_otp(self):
        phone = "".join(ch for ch in self.fg_phone.text() if ch.isdigit())
        found = next((k for k, a in self.state.get("accounts", {}).items() if a.get("phone") == phone), None)
        if not found:
            QMessageBox.warning(self, "Not Found", "No account registered with that phone number.")
            return
        self._fg_key = found
        self._fg_otp = str(random.randint(100000, 999999))
        self.otp_banner.setText(f"Password reset code for +91 {phone}: {self._fg_otp}")
        self.otp_banner.setVisible(True)

    def _reset_password(self):
        if not self._fg_otp or not self._fg_key:
            QMessageBox.information(self, "Send OTP", "Send the reset OTP first.")
            return
        if self.fg_otp.text().strip() != self._fg_otp:
            QMessageBox.warning(self, "Wrong OTP", "Incorrect OTP.")
            return
        pw, pw2 = self.fg_pass.text(), self.fg_pass2.text()
        if len(pw) < 6 or pw != pw2:
            QMessageBox.warning(self, "Password Error", "New password must be 6+ chars and match confirmation.")
            return
        salt_hex, hash_hex = hash_password(pw)
        acct = self.state["accounts"][self._fg_key]
        acct["salt"] = salt_hex
        acct["password_hash"] = hash_hex
        self.user_data = {
            "key": self._fg_key,
            "name": acct["name"],
            "username": acct.get("username", ""),
            "email": acct.get("email", self._fg_key),
            "phone": acct.get("phone", ""),
            "dob": acct.get("dob", ""),
            "student_class": acct.get("student_class", "Senior Secondary"),
            "goal": acct.get("goal", ""),
        }
        save_state(self.state)
        self.accept()

    def _create_account(self):
        if not self._su_verified:
            QMessageBox.warning(self, "Verify Phone", "Please send and verify your phone OTP first.")
            return
        name = self.su_name.text().strip()
        email = self.su_email.text().strip().lower()
        phone = "".join(ch for ch in self.su_phone.text() if ch.isdigit())
        username = self.su_username.text().strip().lower().replace(" ", "")
        dob = self.su_dob.date().toString("yyyy-MM-dd")
        pw, pw2 = self.su_pass.text(), self.su_confirm.text()

        if len(name) < 2 or "@" not in email or "." not in email:
            QMessageBox.warning(self, "Details", "Enter a valid full name and email ID.")
            return
        if len(pw) < 6 or pw != pw2:
            QMessageBox.warning(self, "Password", "Password must be 6+ chars and match confirmation.")
            return
        if len(username) < 3:
            QMessageBox.warning(self, "Username", "Username must be at least 3 characters.")
            return
        accounts = self.state.setdefault("accounts", {})
        if email in accounts or any(a.get("username") == username for a in accounts.values()):
            QMessageBox.information(self, "Exists", "Email or username already exists. Please Sign In.")
            return

        salt_hex, hash_hex = hash_password(pw)
        accounts[email] = {
            "name": name, "username": username, "email": email, "phone": phone,
            "dob": dob, "student_class": self.su_class.currentText(),
            "goal": self.su_goal.currentText(), "salt": salt_hex,
            "password_hash": hash_hex, "data": default_user_data(),
        }
        self.user_data = {
            "key": email, "name": name, "username": username, "email": email,
            "phone": phone, "dob": dob, "student_class": self.su_class.currentText(),
            "goal": self.su_goal.currentText(),
        }
        save_state(self.state)
        self.accept()

    def _sign_in(self):
        ident = self.si_id.text().strip().lower()
        digits = "".join(ch for ch in ident if ch.isdigit())
        pw = self.si_pass.text()
        accounts = self.state.get("accounts", {})
        found_key = ident if ident in accounts else None
        if not found_key:
            for k, acct in accounts.items():
                if acct.get("username") == ident or (len(digits) == 10 and acct.get("phone") == digits):
                    found_key = k
                    break
        if not found_key:
            QMessageBox.warning(self, "Not Found", "No account matches that username, email, or phone.")
            return
        acct = accounts[found_key]
        if not verify_password(pw, acct["salt"], acct["password_hash"]):
            QMessageBox.warning(self, "Wrong Password", "Incorrect password. Use Forgot Password tab to reset via OTP.")
            return
        self.user_data = {
            "key": found_key, "name": acct["name"], "username": acct.get("username", ""),
            "email": acct.get("email", found_key), "phone": acct.get("phone", ""),
            "dob": acct.get("dob", ""), "student_class": acct.get("student_class", "Senior Secondary"),
            "goal": acct.get("goal", ""),
        }
        self.accept()


class BreatheDialog(QDialog):
    def __init__(self, parent=None):
        super().__init__(parent)
        self.setWindowTitle("Mindful Pause & Breathe — ReStart")
        self.setFixedSize(410, 340)
        self.seconds_left = 10

        lay = QVBoxLayout(self)
        lay.setContentsMargins(24, 22, 24, 22)
        lay.setSpacing(12)

        pill = QLabel("MINDFUL PAUSE • +25 XP")
        pill.setObjectName("pillGreen")
        pill.setAlignment(Qt.AlignmentFlag.AlignCenter)
        lay.addWidget(pill)

        title = QLabel("Take a breath. Beat the urge.")
        title.setObjectName("cardTitle")
        title.setAlignment(Qt.AlignmentFlag.AlignCenter)
        lay.addWidget(title)

        self.cue_label = QLabel("Breathe In...")
        self.cue_label.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.cue_label.setStyleSheet("color:#22d3ee;font-size:15px;font-weight:700;")
        lay.addWidget(self.cue_label)

        self.count_label = QLabel("10")
        self.count_label.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.count_label.setStyleSheet("font-size:46px;font-weight:800;font-family:Consolas;color:#f8fafc;")
        lay.addWidget(self.count_label)

        note = QLabel("Ask yourself: \"Will scrolling help me make my parents proud today?\"")
        note.setObjectName("muted")
        note.setWordWrap(True)
        note.setAlignment(Qt.AlignmentFlag.AlignCenter)
        lay.addWidget(note)

        claim_btn = QPushButton("I Beat the Urge! (+25 XP)")
        claim_btn.setObjectName("primaryBtn")
        claim_btn.clicked.connect(self.accept)
        lay.addWidget(claim_btn)

        self.timer = QTimer(self)
        self.timer.timeout.connect(self._tick)
        self.timer.start(1000)

    def _tick(self):
        self.seconds_left -= 1
        if self.seconds_left <= 0:
            self.timer.stop()
            self.count_label.setText("✓")
            self.cue_label.setText("Calm & Ready!")
            return
        self.count_label.setText(str(self.seconds_left))
        if self.seconds_left > 6:
            self.cue_label.setText("Breathe In...")
        elif self.seconds_left > 3:
            self.cue_label.setText("Hold Gently...")
        else:
            self.cue_label.setText("Breathe Out...")


class EarlyExitDialog(QDialog):
    def __init__(self, time_left_text: str, parent=None):
        super().__init__(parent)
        self.result_mode = None
        self.setWindowTitle("Early Exit — Compulsory ₹50 Fee")
        self.setFixedSize(430, 310)

        lay = QVBoxLayout(self)
        lay.setContentsMargins(24, 22, 24, 22)
        lay.setSpacing(12)

        title = QLabel(f"Wait — {time_left_text} still left.")
        title.setObjectName("cardTitle")
        lay.addWidget(title)

        sub = QLabel(
            "Payable to: ReStart App — Early Exit Fee.\n"
            "No monthly subscription. Finish your timer to pay ₹0 and grow your tree.\n"
            "Exiting early requires the compulsory ₹50 fee and resets your tree to a small plant.\n\n"
            "Connect your merchant UPI / Razorpay endpoint in payment_config.json before live launch."
        )
        sub.setObjectName("muted")
        sub.setWordWrap(True)
        lay.addWidget(sub)

        self.ack_cb = QCheckBox("I understand exiting early requires ₹50 and resets my Focus Tree.")
        lay.addWidget(self.ack_cb)

        quit_btn = QPushButton("Unlock Session Early")
        quit_btn.setObjectName("dangerBtn")
        quit_btn.clicked.connect(self._unlock_early)
        lay.addWidget(quit_btn)

        back_btn = QPushButton("Keep Studying (₹0 Free)")
        back_btn.setObjectName("primaryBtn")
        back_btn.clicked.connect(self.reject)
        lay.addWidget(back_btn)

    def _unlock_early(self):
        if not self.ack_cb.isChecked():
            QMessageBox.information(self, "Confirm", "Please tick the confirmation box first.")
            return
        self.result_mode = "early_exit"
        self.accept()


class ReStartWindow(QMainWindow):
    def __init__(self):
        super().__init__()
        self.state = load_state()
        self.setWindowTitle(f"{APP_NAME} for Windows — 100% Free")
        self.resize(1140, 740)
        self.setMinimumSize(940, 620)

        ico_path = resource_path("icons/reclaim.ico")
        if not ico_path.exists():
            ico_path = resource_path("icons/icon-192.png")
        self.app_icon = QIcon(str(ico_path)) if ico_path.exists() else QIcon()
        if not self.app_icon.isNull():
            self.setWindowIcon(self.app_icon)

        self.last_block_alert = 0.0
        self.nav_buttons: List[QPushButton] = []

        self._build_ui()
        self._build_tray()
        self._refresh_all()

        # 1-second timer for live focus clock
        self.ui_timer = QTimer(self)
        self.ui_timer.timeout.connect(self._tick_session)
        self.ui_timer.start(1000)

        # 2.5-second safe process guard (only active during Focus Session!)
        self.guard_timer = QTimer(self)
        self.guard_timer.timeout.connect(self._scan_distractions)
        self.guard_timer.start(2500)

        if not self.state.get("user"):
            QTimer.singleShot(150, self._prompt_login)

    def _sync_active_user_bucket(self):
        user = self.state.get("user")
        if not user:
            return
        key = user.get("key") or user.get("email")
        if key and key in self.state.get("accounts", {}):
            self.state["accounts"][key]["data"] = {
                "blocked_apps": self.state.get("blocked_apps", [dict(a) for a in DEFAULT_BLOCKED_APPS]),
                "tasks": self.state.get("tasks", []),
                "history": self.state.get("history", []),
                "bonus_xp": int(self.state.get("bonus_xp", 0)),
                "urges_resisted": int(self.state.get("urges_resisted", 0)),
                "apps_blocked_count": int(self.state.get("apps_blocked_count", 0)),
                "active_session": self.state.get("active_session"),
            }

    def _load_user_bucket(self, key: str):
        acct = self.state.get("accounts", {}).get(key)
        bucket = (acct or {}).get("data") or default_user_data()
        for k in ("blocked_apps", "tasks", "history", "bonus_xp", "urges_resisted", "apps_blocked_count", "active_session"):
            self.state[k] = bucket.get(k, default_user_data()[k])

    def _prompt_login(self):
        self._sync_active_user_bucket()
        dlg = LoginDialog(self.state, self)
        if dlg.exec() == QDialog.DialogCode.Accepted and dlg.user_data:
            self.state["user"] = dlg.user_data
            self._load_user_bucket(dlg.user_data["key"])
            save_state(self.state)
            self._refresh_all()
        elif not self.state.get("user"):
            QMessageBox.information(self, APP_NAME, "Sign in or create a free student account anytime from 'About'.")

    def _sign_out(self):
        self._sync_active_user_bucket()
        self.state["user"] = None
        save_state(self.state)
        self._refresh_header()
        self._prompt_login()

    def _total_xp(self) -> int:
        sess_xp = sum(
            (int(s.get("minutes", 0)) * 10 + (50 if s.get("status") == "completed" else 0))
            for s in self.state.get("history", [])
        )
        return sess_xp + int(self.state.get("bonus_xp", 0))

    def _build_ui(self):
        root = QWidget()
        self.setCentralWidget(root)
        main_lay = QHBoxLayout(root)
        main_lay.setContentsMargins(0, 0, 0, 0)
        main_lay.setSpacing(0)

        # Sidebar
        sidebar = QFrame()
        sidebar.setObjectName("sidebar")
        sidebar.setFixedWidth(250)
        sb = QVBoxLayout(sidebar)
        sb.setContentsMargins(18, 22, 18, 18)
        sb.setSpacing(10)

        brand_row = QHBoxLayout()
        if not self.app_icon.isNull():
            logo_lbl = QLabel()
            logo_lbl.setPixmap(self.app_icon.pixmap(QSize(36, 36)))
            brand_row.addWidget(logo_lbl)
        brand_lbl = QLabel("Re<span style='color:#22d3ee'>Claim</span>")
        brand_lbl.setObjectName("brandTitle")
        brand_row.addWidget(brand_lbl)
        brand_row.addStretch()
        sb.addLayout(brand_row)

        free_pill = QLabel("100% FREE WINDOWS APP")
        free_pill.setObjectName("pillGreen")
        free_pill.setAlignment(Qt.AlignmentFlag.AlignCenter)
        sb.addWidget(free_pill)

        sb.addSpacing(8)
        # Focus Tree Companion Card
        tree_card = QFrame()
        tree_card.setObjectName("treeCard")
        tc = QVBoxLayout(tree_card)
        tc.setContentsMargins(12, 12, 12, 12)
        tc.setSpacing(6)
        self.sb_tree_emoji = QLabel("🌱")
        self.sb_tree_emoji.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.sb_tree_emoji.setStyleSheet("font-size:34px;background:transparent;")
        tc.addWidget(self.sb_tree_emoji)
        self.sb_rank_lbl = QLabel("LVL 1 • Seed of Discipline")
        self.sb_rank_lbl.setAlignment(Qt.AlignmentFlag.AlignCenter)
        self.sb_rank_lbl.setStyleSheet("font-weight:700;font-size:12px;background:transparent;")
        tc.addWidget(self.sb_rank_lbl)
        self.sb_xp_bar = QProgressBar()
        self.sb_xp_bar.setTextVisible(False)
        tc.addWidget(self.sb_xp_bar)
        self.sb_xp_txt = QLabel("0 / 500 XP")
        self.sb_xp_txt.setObjectName("muted")
        self.sb_xp_txt.setAlignment(Qt.AlignmentFlag.AlignCenter)
        tc.addWidget(self.sb_xp_txt)
        sb.addWidget(tree_card)

        sb.addSpacing(8)
        nav_items = [
            ("⏱  Focus Timer", 0),
            ("🛡️  App & Game Blocker", 1),
            ("✅  Study Tasks (+50 XP)", 2),
            ("🏆  Ranks & Report", 3),
            ("⭐  Founder & About", 4),
        ]
        for label, idx in nav_items:
            btn = QPushButton(label)
            btn.setObjectName("navBtn")
            btn.clicked.connect(lambda _=False, i=idx: self._switch_page(i))
            sb.addWidget(btn)
            self.nav_buttons.append(btn)

        sb.addStretch()
        founder_sb = QLabel(f"{BUILT_BY}\n100% Free • v{APP_VERSION}")
        founder_sb.setObjectName("muted")
        founder_sb.setAlignment(Qt.AlignmentFlag.AlignCenter)
        sb.addWidget(founder_sb)

        main_lay.addWidget(sidebar)

        # Right content area
        right = QWidget()
        right_lay = QVBoxLayout(right)
        right_lay.setContentsMargins(22, 18, 22, 18)
        right_lay.setSpacing(14)

        # Top Bar
        top_bar = QFrame()
        top_bar.setObjectName("topBar")
        tb = QHBoxLayout(top_bar)
        tb.setContentsMargins(16, 12, 16, 12)
        self.welcome_lbl = QLabel("Welcome to ReStart")
        self.welcome_lbl.setStyleSheet("font-size:15px;font-weight:700;background:transparent;")
        tb.addWidget(self.welcome_lbl)
        tb.addStretch()
        self.guard_status_pill = QLabel("GUARD: STANDBY")
        self.guard_status_pill.setObjectName("pillCyan")
        tb.addWidget(self.guard_status_pill)
        breathe_btn = QPushButton("🧘 Pause & Breathe")
        breathe_btn.setObjectName("breatheBtn")
        breathe_btn.clicked.connect(self._open_breathe)
        tb.addWidget(breathe_btn)
        right_lay.addWidget(top_bar)

        # Stacked Pages
        self.pages = QStackedWidget()
        self.pages.addWidget(self._build_timer_page())
        self.pages.addWidget(self._build_blocker_page())
        self.pages.addWidget(self._build_tasks_page())
        self.pages.addWidget(self._build_ranks_page())
        self.pages.addWidget(self._build_about_page())
        right_lay.addWidget(self.pages, 1)

        main_lay.addWidget(right, 1)
        self._switch_page(0)

    def _switch_page(self, idx: int):
        self.pages.setCurrentIndex(idx)
        for i, btn in enumerate(self.nav_buttons):
            btn.setProperty("active", "true" if i == idx else "false")
            btn.style().unpolish(btn)
            btn.style().polish(btn)
        if idx == 3:
            self._refresh_ranks()

    def _build_timer_page(self) -> QWidget:
        page = QWidget()
        lay = QHBoxLayout(page)
        lay.setContentsMargins(0, 0, 0, 0)
        lay.setSpacing(16)

        # Left: Ring Card
        ring_card = QFrame()
        ring_card.setObjectName("card")
        rc = QVBoxLayout(ring_card)
        rc.setContentsMargins(20, 20, 20, 20)
        rc.setSpacing(12)
        self.ring = FocusRingWidget()
        rc.addWidget(self.ring, 1, Qt.AlignmentFlag.AlignCenter)

        self.quote_lbl = QLabel(QUOTES[0])
        self.quote_lbl.setObjectName("muted")
        self.quote_lbl.setWordWrap(True)
        self.quote_lbl.setAlignment(Qt.AlignmentFlag.AlignCenter)
        rc.addWidget(self.quote_lbl)

        self.stop_btn = QPushButton("Stop Timer Early")
        self.stop_btn.setObjectName("dangerBtn")
        self.stop_btn.clicked.connect(self._attempt_stop)
        self.stop_btn.setVisible(False)
        rc.addWidget(self.stop_btn)
        lay.addWidget(ring_card, 1)

        # Right: Setup Controls Card
        setup_card = QFrame()
        setup_card.setObjectName("card")
        sc = QVBoxLayout(setup_card)
        sc.setContentsMargins(20, 20, 20, 20)
        sc.setSpacing(10)

        lbl = QLabel("Start a Focus Session")
        lbl.setObjectName("cardTitle")
        sc.addWidget(lbl)

        # 1-Click Focus Modes
        modes_grid = QGridLayout()
        modes_grid.setSpacing(8)
        mode_defs = [
            ("1 Hour", "Focus Block 1h", 60, "strict"),
            ("2 Hours", "Focus Block 2h", 120, "strict"),
            ("3 Hours", "Focus Block 3h", 180, "strict"),
            ("4 Hours", "Focus Block 4h", 240, "strict"),
        ]
        for i, (text, title, mins, style) in enumerate(mode_defs):
            b = QPushButton(text)
            b.clicked.connect(lambda _=False, t=title, m=mins, st=style: self._apply_preset(t, m, st))
            modes_grid.addWidget(b, i // 2, i % 2)
        sc.addLayout(modes_grid)

        sc.addWidget(QLabel("Session Name"))
        self.session_title = QLineEdit("Deep Study Session")
        sc.addWidget(self.session_title)

        dur_row = QHBoxLayout()
        self.hours_spin = QSpinBox()
        self.hours_spin.setRange(0, 12)
        self.hours_spin.setValue(1)
        self.hours_spin.setSuffix(" hr")
        self.mins_spin = QSpinBox()
        self.mins_spin.setRange(0, 59)
        self.mins_spin.setValue(0)
        self.mins_spin.setSuffix(" min")
        self.hours_spin.valueChanged.connect(self._update_break_preview)
        self.mins_spin.valueChanged.connect(self._update_break_preview)
        dur_row.addWidget(self.hours_spin)
        dur_row.addWidget(self.mins_spin)
        sc.addWidget(QLabel("Duration"))
        sc.addLayout(dur_row)

        self.break_preview_lbl = QLabel("Reward plan: 1 × 10 min break earned (1 hr + 10 min cycle)")
        self.break_preview_lbl.setObjectName("pillGreen")
        sc.addWidget(self.break_preview_lbl)

        self.mode_strict = QRadioButton("Compulsory ₹50 Early-Exit Rule (₹0 when finished)")
        self.mode_strict.setChecked(True)
        sc.addWidget(self.mode_strict)

        pin_note = QLabel("No monthly fee · 1 break pass per hour · Finish on time = grow your tree & pay ₹0.")
        pin_note.setObjectName("muted")
        sc.addWidget(pin_note)

        sc.addStretch()
        self.start_btn = QPushButton("🔒 Start Focus Session & Activate App Guard")
        self.start_btn.setObjectName("primaryBtn")
        self.start_btn.clicked.connect(self._start_session)
        sc.addWidget(self.start_btn)

        tip = QLabel("While active, checked distraction apps & games auto-close! Chrome stays open for study channels.")
        tip.setObjectName("muted")
        tip.setWordWrap(True)
        sc.addWidget(tip)

        lay.addWidget(setup_card, 1)
        return page

    def _build_blocker_page(self) -> QWidget:
        page = QWidget()
        lay = QVBoxLayout(page)
        lay.setContentsMargins(0, 0, 0, 0)
        lay.setSpacing(12)

        card = QFrame()
        card.setObjectName("card")
        cl = QVBoxLayout(card)
        cl.setContentsMargins(20, 20, 20, 20)
        cl.setSpacing(12)

        title = QLabel("Real Windows App & Game Blocker")
        title.setObjectName("cardTitle")
        cl.addWidget(title)

        desc = QLabel(
            "When a Focus Session is ACTIVE, ReStart automatically closes any checked Windows app or game below "
            "and shows a Mindful Pause alert. Chrome & Windows system apps are safely protected."
        )
        desc.setObjectName("muted")
        desc.setWordWrap(True)
        cl.addWidget(desc)

        self.app_checks_area = QScrollArea()
        self.app_checks_area.setWidgetResizable(True)
        self.app_checks_area.setStyleSheet("QScrollArea{border:1px solid #223052;border-radius:12px;background:#0b1022;}")
        self.app_checks_container = QWidget()
        self.app_checks_layout = QGridLayout(self.app_checks_container)
        self.app_checks_layout.setContentsMargins(14, 14, 14, 14)
        self.app_checks_layout.setSpacing(10)
        self.app_checks_area.setWidget(self.app_checks_container)
        cl.addWidget(self.app_checks_area, 1)

        add_row = QHBoxLayout()
        self.custom_exe_input = QLineEdit()
        self.custom_exe_input.setPlaceholderText("Add custom app/game exe (e.g., TLauncher.exe)")
        add_btn = QPushButton("+ Add App")
        add_btn.setObjectName("primaryBtn")
        add_btn.clicked.connect(self._add_custom_app)
        add_row.addWidget(self.custom_exe_input, 1)
        add_row.addWidget(add_btn)
        cl.addLayout(add_row)

        lay.addWidget(card, 1)
        return page

    def _build_tasks_page(self) -> QWidget:
        page = QWidget()
        lay = QVBoxLayout(page)
        lay.setContentsMargins(0, 0, 0, 0)

        card = QFrame()
        card.setObjectName("card")
        cl = QVBoxLayout(card)
        cl.setContentsMargins(20, 20, 20, 20)
        cl.setSpacing(12)

        t = QLabel("Daily Study Tasks (+50 XP Each)")
        t.setObjectName("cardTitle")
        cl.addWidget(t)

        add_row = QHBoxLayout()
        self.task_input = QLineEdit()
        self.task_input.setPlaceholderText("e.g., Finish Physics Ch. 4 numericals...")
        self.task_subj = QComboBox()
        self.task_subj.addItems(["Physics", "Maths", "Chemistry", "Biology", "English", "Coding", "Other"])
        add_btn = QPushButton("+ Add Task")
        add_btn.setObjectName("primaryBtn")
        add_btn.clicked.connect(self._add_task)
        add_row.addWidget(self.task_input, 1)
        add_row.addWidget(self.task_subj)
        add_row.addWidget(add_btn)
        cl.addLayout(add_row)

        self.task_list = QListWidget()
        self.task_list.itemChanged.connect(self._on_task_toggled)
        cl.addWidget(self.task_list, 1)

        del_btn = QPushButton("Delete Selected Task")
        del_btn.clicked.connect(self._delete_task)
        cl.addWidget(del_btn)

        lay.addWidget(card, 1)
        return page

    def _build_ranks_page(self) -> QWidget:
        page = QWidget()
        lay = QVBoxLayout(page)
        lay.setContentsMargins(0, 0, 0, 0)
        lay.setSpacing(14)

        stats_row = QHBoxLayout()
        stats_row.setSpacing(12)
        self.stat_labels = {}
        for key, label in [
            ("time", "TOTAL STUDY TIME"),
            ("urges", "URGES RESISTED"),
            ("blocked", "APPS BLOCKED"),
            ("xp", "TOTAL XP"),
        ]:
            c = QFrame()
            c.setObjectName("card")
            vl = QVBoxLayout(c)
            vl.setContentsMargins(16, 14, 16, 14)
            lbl = QLabel(label)
            lbl.setObjectName("muted")
            lbl.setStyleSheet("font-size:11px;font-weight:700;background:transparent;")
            val = QLabel("0")
            val.setObjectName("statValue")
            vl.addWidget(lbl)
            vl.addWidget(val)
            stats_row.addWidget(c)
            self.stat_labels[key] = val
        lay.addLayout(stats_row)

        hist_card = QFrame()
        hist_card.setObjectName("card")
        hl = QVBoxLayout(hist_card)
        hl.setContentsMargins(20, 18, 20, 18)
        hl.setSpacing(10)
        head = QHBoxLayout()
        ht = QLabel("Recent Focus History")
        ht.setObjectName("cardTitle")
        head.addWidget(ht)
        head.addStretch()
        export_btn = QPushButton("Export Parent Report (.txt)")
        export_btn.setObjectName("primaryBtn")
        export_btn.clicked.connect(self._export_report)
        head.addWidget(export_btn)
        hl.addLayout(head)

        self.hist_list = QListWidget()
        hl.addWidget(self.hist_list, 1)
        lay.addWidget(hist_card, 1)
        return page

    def _build_about_page(self) -> QWidget:
        page = QWidget()
        lay = QVBoxLayout(page)
        lay.setContentsMargins(0, 0, 0, 0)

        card = QFrame()
        card.setObjectName("card")
        cl = QVBoxLayout(card)
        cl.setContentsMargins(28, 28, 28, 28)
        cl.setSpacing(12)

        pill = QLabel("100% FREE WINDOWS PC APP")
        pill.setObjectName("pillGreen")
        cl.addWidget(pill, 0, Qt.AlignmentFlag.AlignLeft)

        title = QLabel(f"ReStart v{APP_VERSION} — Built for Windows PC")
        title.setObjectName("sectionTitle")
        cl.addWidget(title)

        bio = QLabel(
            "\"Android solved phone distractions — yet Windows PC students were still left behind. "
            "I'm a student too, so I built ReStart from scratch for Windows: calm, original, zero ads, "
            "and 100% free so you can block distractions, focus deeply, and make your parents proud.\""
        )
        bio.setWordWrap(True)
        bio.setStyleSheet("font-size:15px;color:#cbd5e1;line-height:1.6;background:transparent;")
        cl.addWidget(bio)

        info = QLabel(
            "• Layer 1 (Built-in Now): Real Windows App & Game Blocker closes checked .exe apps/games during study sessions.\n"
            "• Layer 2 (Included Chrome Extension): Blocks Instagram, Reels, WhatsApp Web, YouTube Shorts & browser games in Chrome.\n"
            "• Layer 3 (Safe & Free): Zero ads, zero monthly fees, zero lag. Early exit carries the compulsory ₹50 rule."
        )
        info.setObjectName("muted")
        info.setWordWrap(True)
        cl.addWidget(info)

        btn_row = QHBoxLayout()
        edit_btn = QPushButton("Switch / Create Account")
        edit_btn.clicked.connect(self._prompt_login)
        out_btn = QPushButton("Sign Out")
        out_btn.setObjectName("dangerBtn")
        out_btn.clicked.connect(self._sign_out)
        btn_row.addWidget(edit_btn)
        btn_row.addWidget(out_btn)
        btn_row.addStretch()
        cl.addLayout(btn_row)

        cl.addStretch()
        lay.addWidget(card, 1)
        return page

    def _build_tray(self):
        if not QSystemTrayIcon.isSystemTrayAvailable():
            self.tray = None
            return
        self.tray = QSystemTrayIcon(self.app_icon, self)
        self.tray.setToolTip("ReStart — Focus Guard")
        menu = QMenu()
        show_act = QAction("Open ReStart", self)
        show_act.triggered.connect(self.showNormal)
        breathe_act = QAction("Pause & Breathe (+25 XP)", self)
        breathe_act.triggered.connect(self._open_breathe)
        quit_act = QAction("Quit ReStart", self)
        quit_act.triggered.connect(self._quit_app)
        menu.addAction(show_act)
        menu.addAction(breathe_act)
        menu.addSeparator()
        menu.addAction(quit_act)
        self.tray.setContextMenu(menu)
        self.tray.activated.connect(lambda reason: self.showNormal() if reason == QSystemTrayIcon.ActivationReason.DoubleClick else None)
        self.tray.show()

    def _quit_app(self):
        self._force_quit = True
        QApplication.quit()

    def closeEvent(self, event):
        self._sync_active_user_bucket()
        save_state(self.state)
        if getattr(self, "_force_quit", False) or self.tray is None:
            event.accept()
            return
        if self.state.get("active_session"):
            event.ignore()
            self.hide()
            self.tray.showMessage("ReStart is still guarding!", "Minimized to tray while your Focus Session is active.", QSystemTrayIcon.MessageIcon.Information, 2500)
        else:
            event.accept()

    def _refresh_all(self):
        self._refresh_header()
        self._refresh_blocker_list()
        self._refresh_tasks()
        self._refresh_ranks()
        self._tick_session()

    def _refresh_header(self):
        user = self.state.get("user") or {"name": "Student", "student_class": "Senior Secondary"}
        cls = user.get("student_class") or user.get("goal") or ""
        uname = f"@{user['username']}" if user.get("username") else ""
        self.welcome_lbl.setText(f"Welcome, {user['name']}  {uname}  •  {cls}".strip())
        xp = self._total_xp()
        curr, nxt, pct = rank_for_xp(xp)
        self.sb_tree_emoji.setText(curr[3])
        self.sb_rank_lbl.setText(f"LVL {curr[0]} • {curr[2]}")
        self.sb_xp_bar.setValue(pct)
        self.sb_xp_txt.setText(f"{xp} / {nxt[1]} XP" if nxt else f"{xp} XP (MAX)")

    def _refresh_blocker_list(self):
        while self.app_checks_layout.count():
            item = self.app_checks_layout.takeAt(0)
            if item.widget():
                item.widget().deleteLater()
        apps = self.state.get("blocked_apps", [])
        for i, app in enumerate(apps):
            cb = QCheckBox(f"{app['label']}  ({app['exe']})")
            cb.setChecked(bool(app.get("enabled", True)))
            cb.toggled.connect(lambda checked, idx=i: self._toggle_app_block(idx, checked))
            self.app_checks_layout.addWidget(cb, i // 2, i % 2)

    def _toggle_app_block(self, idx: int, checked: bool):
        self.state["blocked_apps"][idx]["enabled"] = checked
        save_state(self.state)

    def _add_custom_app(self):
        exe = self.custom_exe_input.text().strip()
        if not exe:
            return
        if not exe.lower().endswith(".exe"):
            exe += ".exe"
        if exe.lower() in PROTECTED_PROCESSES:
            QMessageBox.warning(self, "Protected", f"{exe} is protected so Windows & Chrome study tabs stay safe.")
            return
        label = exe[:-4]
        self.state["blocked_apps"].append({"label": label, "exe": exe, "enabled": True})
        save_state(self.state)
        self.custom_exe_input.clear()
        self._refresh_blocker_list()

    def _refresh_tasks(self):
        self.task_list.blockSignals(True)
        self.task_list.clear()
        for t in self.state.get("tasks", []):
            it = QListWidgetItem(f"[{t.get('subject', 'Study')}]  {t.get('title', '')}")
            it.setFlags(it.flags() | Qt.ItemFlag.ItemIsUserCheckable)
            it.setCheckState(Qt.CheckState.Checked if t.get("done") else Qt.CheckState.Unchecked)
            self.task_list.addItem(it)
        self.task_list.blockSignals(False)

    def _add_task(self):
        txt = self.task_input.text().strip()
        if not txt:
            return
        self.state["tasks"].insert(0, {"title": txt, "subject": self.task_subj.currentText(), "done": False})
        save_state(self.state)
        self.task_input.clear()
        self._refresh_tasks()

    def _on_task_toggled(self, item: QListWidgetItem):
        row = self.task_list.row(item)
        if row < 0 or row >= len(self.state["tasks"]):
            return
        done = item.checkState() == Qt.CheckState.Checked
        prev = bool(self.state["tasks"][row].get("done"))
        self.state["tasks"][row]["done"] = done
        if done and not prev:
            self.state["bonus_xp"] = int(self.state.get("bonus_xp", 0)) + 50
        elif prev and not done:
            self.state["bonus_xp"] = max(0, int(self.state.get("bonus_xp", 0)) - 50)
        save_state(self.state)
        self._refresh_header()

    def _delete_task(self):
        row = self.task_list.currentRow()
        if 0 <= row < len(self.state["tasks"]):
            self.state["tasks"].pop(row)
            save_state(self.state)
            self._refresh_tasks()

    def _refresh_ranks(self):
        hist = self.state.get("history", [])
        total_mins = sum(int(h.get("minutes", 0)) for h in hist)
        h, m = total_mins // 60, total_mins % 60
        self.stat_labels["time"].setText(f"{h}h {m}m" if h else f"{m}m")
        self.stat_labels["urges"].setText(str(self.state.get("urges_resisted", 0)))
        self.stat_labels["blocked"].setText(str(self.state.get("apps_blocked_count", 0)))
        self.stat_labels["xp"].setText(f"{self._total_xp()} XP")

        self.hist_list.clear()
        if not hist:
            self.hist_list.addItem("No focus sessions yet — start a session to grow your Focus Tree!")
            return
        for s in hist[:20]:
            self.hist_list.addItem(f"{s['date']}  |  {s['title']}  |  {s['minutes']}m  |  {s['mode']}  |  {s['status']}")

    def _update_break_preview(self):
        mins = self.hours_spin.value() * 60 + self.mins_spin.value()
        breaks = mins // 60
        if breaks >= 1:
            txt = f"Reward plan: {breaks} × 10 min break{'s' if breaks > 1 else ''} earned (1 hr + 10 min cycle)"
        elif mins >= 25:
            txt = "Reward plan: 1 × 5 min quick break earned"
        else:
            txt = "Reward plan: Study 1 hr to earn a 10 min reward break"
        if hasattr(self, "break_preview_lbl"):
            self.break_preview_lbl.setText(txt)

    def _apply_preset(self, title: str, mins: int, style: str):
        self.session_title.setText(title)
        self.hours_spin.setValue(mins // 60)
        self.mins_spin.setValue(mins % 60)
        self.mode_strict.setChecked(True)

    def _start_session(self):
        mins = self.hours_spin.value() * 60 + self.mins_spin.value()
        if mins < 1:
            QMessageBox.information(self, "Duration", "Please pick at least 1 minute.")
            return
        now = time.time()
        self.state["active_session"] = {
            "title": self.session_title.text().strip() or "Deep Study Session",
            "mode": "strict",
            "start": now,
            "end": now + mins * 60,
            "duration_minutes": mins,
        }
        save_state(self.state)
        self._tick_session()
        self._scan_distractions()

    def _tick_session(self):
        sess = self.state.get("active_session")
        if not sess:
            mins = self.hours_spin.value() * 60 + self.mins_spin.value()
            self.ring.update_ring(0.02, format_hms(mins * 60), "READY TO FOCUS", "100% Free • Zero Lag")
            self.start_btn.setEnabled(True)
            self.stop_btn.setVisible(False)
            self.guard_status_pill.setText("GUARD: STANDBY")
            self.guard_status_pill.setObjectName("pillCyan")
            self.guard_status_pill.style().unpolish(self.guard_status_pill)
            self.guard_status_pill.style().polish(self.guard_status_pill)
            return

        now = time.time()
        total = max(1.0, sess["end"] - sess["start"])
        rem = sess["end"] - now
        if rem <= 0:
            self._finish_session("completed")
            return

        pct = (total - rem) / total
        mode_lbl = "STRICT LOCK • ACTIVE" if sess["mode"] == "strict" else "FOCUS LOCK • ACTIVE"
        self.ring.update_ring(pct, format_hms(int(rem)), mode_lbl, sess["title"][:28])
        self.start_btn.setEnabled(False)
        self.stop_btn.setVisible(True)
        self.stop_btn.setText("Exit Early (Compulsory ₹50)")
        self.guard_status_pill.setText("GUARD: BLOCKING APPS")
        self.guard_status_pill.setObjectName("pillGreen")
        self.guard_status_pill.style().unpolish(self.guard_status_pill)
        self.guard_status_pill.style().polish(self.guard_status_pill)

    def _attempt_stop(self):
        sess = self.state.get("active_session")
        if not sess or sess.get("mode") != "strict":
            return
        rem = format_hms(int(max(0, sess["end"] - time.time())))
        dlg = EarlyExitDialog(rem, self)
        if dlg.exec() == QDialog.DialogCode.Accepted and dlg.result_mode:
            self._finish_session(dlg.result_mode)

    def _finish_session(self, status: str):
        sess = self.state.get("active_session")
        if not sess:
            return
        mins = sess["duration_minutes"] if status == "completed" else max(1, int((time.time() - sess["start"]) / 60))
        self.state["history"].insert(0, {
            "date": datetime.datetime.now().strftime("%b %d, %I:%M %p"),
            "title": sess["title"],
            "minutes": mins,
            "mode": "Strict" if sess["mode"] == "strict" else "Free",
            "status": status,
        })
        self.state["active_session"] = None
        save_state(self.state)
        self._refresh_all()
        if status == "completed":
            earned = mins // 60
            reward_txt = (
                f"\n\nReward Unlocked: {earned} × 10-minute break{'s' if earned > 1 else ''} earned!"
                if earned >= 1
                else "\n\nKeep going! Finish 1 hour to earn a 10-minute break."
            )
            QMessageBox.information(
                self,
                "Reward Unlocked!",
                f"You completed '{sess['title']}' ({mins} min) and earned +{mins * 10 + 50} XP — ₹0 free!{reward_txt}",
            )

    def _scan_distractions(self):
        if not self.state.get("active_session"):
            return
        enabled = [a for a in self.state.get("blocked_apps", []) if a.get("enabled")]
        if not enabled:
            return
        running = get_running_processes()
        for app in enabled:
            exe = app["exe"]
            if exe.lower() in running and exe.lower() not in PROTECTED_PROCESSES:
                if close_distraction_app(exe):
                    self.state["apps_blocked_count"] = int(self.state.get("apps_blocked_count", 0)) + 1
                    save_state(self.state)
                    self._refresh_ranks()
                    if time.time() - self.last_block_alert > 8:
                        self.last_block_alert = time.time()
                        if self.tray:
                            self.tray.showMessage(
                                "ReStart Blocked a Distraction!",
                                f"{app['label']} was closed so you stay focused.",
                                QSystemTrayIcon.MessageIcon.Information,
                                3000,
                            )

    def _open_breathe(self):
        dlg = BreatheDialog(self)
        if dlg.exec() == QDialog.DialogCode.Accepted:
            self.state["urges_resisted"] = int(self.state.get("urges_resisted", 0)) + 1
            self.state["bonus_xp"] = int(self.state.get("bonus_xp", 0)) + 25
            save_state(self.state)
            self._refresh_header()
            self._refresh_ranks()

    def _export_report(self):
        path, _ = QFileDialog.getSaveFileName(self, "Save Parent Study Report", "ReStart-Study-Report.txt", "Text Files (*.txt)")
        if not path:
            return
        user = self.state.get("user") or {"name": "Student"}
        xp = self._total_xp()
        curr, _nxt, _pct = rank_for_xp(xp)
        total_mins = sum(int(h.get("minutes", 0)) for h in self.state.get("history", []))
        lines = [
            "============================================",
            "   RESTART — STUDENT STUDY REPORT",
            f"   {BUILT_BY} (100% Free)",
            "============================================",
            f"Student: {user['name']}",
            f"Focus Tree Rank: Level {curr[0]} — {curr[2]} ({xp} XP)",
            f"Total Study Time: {total_mins} min",
            f"Urges Resisted: {self.state.get('urges_resisted', 0)}",
            f"Distraction Apps Blocked: {self.state.get('apps_blocked_count', 0)}",
            f"Generated: {datetime.datetime.now().strftime('%Y-%m-%d %I:%M %p')}",
        ]
        Path(path).write_text("\n".join(lines), encoding="utf-8")
        QMessageBox.information(self, "Saved!", f"Parent report saved to:\n{path}")


def main():
    app = QApplication(sys.argv)
    app.setApplicationName(APP_NAME)
    app.setStyleSheet(APP_QSS)
    win = ReStartWindow()
    win.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
